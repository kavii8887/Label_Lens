"""
src/history_manager.py
==============================================================================
Module: Persistent Complaint History Manager via SQLite
Project: LabelLens – AI Powered Food Label Auditor (Part 9: Complaint & Communication)
Description:
    Manages statutory complaint records and audit archives using SQLite.
    Persists tracking identifiers, filing timestamps, product details,
    export file references, email delivery statuses, and full complaint payloads.
    Database location: database/complaints.db
==============================================================================
"""

import os
import json
import sqlite3
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional, Union

logger = logging.getLogger("HistoryManager")

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = PROJECT_ROOT / "database" / "complaints.db"


class HistoryManager:
    """
    SQLite-backed repository for managing complaint lifecycles,
    transmission statuses, and audit dossiers.
    """

    def __init__(self, db_path: Union[str, Path] = DEFAULT_DB_PATH):
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _get_connection(self) -> sqlite3.Connection:
        """Returns SQLite connection with dict-like row access."""
        conn = sqlite3.connect(str(self.db_path))
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self):
        """Creates the complaints table and indexes if they do not exist."""
        conn = self._get_connection()
        try:
            with conn:
                cursor = conn.cursor()
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS complaints (
                        complaint_id TEXT PRIMARY KEY,
                        timestamp TEXT NOT NULL,
                        product_name TEXT NOT NULL,
                        brand TEXT,
                        fssai_license TEXT,
                        severity_level TEXT,
                        status TEXT NOT NULL,
                        violations_count INTEGER DEFAULT 0,
                        export_location TEXT,
                        email_status TEXT DEFAULT 'Not Sent',
                        email_recipient TEXT,
                        whatsapp_status TEXT DEFAULT 'Draft Prepared',
                        officer_notes TEXT,
                        payload_json TEXT NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    )
                """)
                cursor.execute("CREATE INDEX IF NOT EXISTS idx_comp_timestamp ON complaints(timestamp)")
                cursor.execute("CREATE INDEX IF NOT EXISTS idx_comp_product ON complaints(product_name)")
                cursor.execute("CREATE INDEX IF NOT EXISTS idx_comp_status ON complaints(status)")
                try:
                    cursor.execute("ALTER TABLE complaints ADD COLUMN officer_notes TEXT")
                except sqlite3.OperationalError:
                    pass
                conn.commit()
            logger.info(f"Initialized complaints history database at: {self.db_path.resolve()}")
        finally:
            conn.close()

    def add_complaint(
        self,
        complaint_obj: Dict[str, Any],
        export_location: Optional[str] = None,
        email_status: str = "Draft Prepared",
        whatsapp_status: str = "Draft Prepared"
    ) -> str:
        """
        Inserts a new complaint record into the history database.
        """
        c_id = complaint_obj.get("complaint_id")
        if not c_id:
            raise ValueError("Complaint object missing required 'complaint_id'")

        prod_details = complaint_obj.get("product_details", {})
        prod_name = prod_details.get("product_name") or complaint_obj.get("product_name", "Unknown Product")
        brand = prod_details.get("brand", "Unknown")
        fssai_lic = prod_details.get("fssai_license", "Not Declared")
        severity = complaint_obj.get("severity_level", "Medium Priority")
        status = complaint_obj.get("status", "Pending Review")
        timestamp = complaint_obj.get("timestamp", datetime.now(timezone.utc).isoformat())

        violations = complaint_obj.get("detailed_violations", [])
        violations_count = len(violations) if isinstance(violations, list) else 0

        payload_str = json.dumps(complaint_obj, ensure_ascii=False)

        conn = self._get_connection()
        try:
            with conn:
                cursor = conn.cursor()
                cursor.execute("""
                    INSERT OR REPLACE INTO complaints (
                        complaint_id, timestamp, product_name, brand, fssai_license,
                        severity_level, status, violations_count, export_location,
                        email_status, email_recipient, whatsapp_status, payload_json
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    c_id,
                    timestamp,
                    prod_name,
                    brand,
                    fssai_lic,
                    severity,
                    status,
                    violations_count,
                    export_location or "",
                    email_status,
                    "",
                    whatsapp_status,
                    payload_str
                ))
                conn.commit()
            logger.info(f"Archived complaint record {c_id} in SQLite history.")
            return c_id
        finally:
            conn.close()

    def update_status(
        self,
        complaint_id: str,
        status: Optional[str] = None,
        officer_notes: Optional[str] = None,
        email_status: Optional[str] = None,
        email_recipient: Optional[str] = None,
        whatsapp_status: Optional[str] = None,
        export_location: Optional[str] = None
    ) -> bool:
        """Updates transmission, filing state, or inspector notes for an existing complaint."""
        updates = []
        params = []

        if status is not None:
            updates.append("status = ?")
            params.append(status)
        if officer_notes is not None:
            updates.append("officer_notes = ?")
            params.append(officer_notes)
        if email_status is not None:
            updates.append("email_status = ?")
            params.append(email_status)
        if email_recipient is not None:
            updates.append("email_recipient = ?")
            params.append(email_recipient)
        if whatsapp_status is not None:
            updates.append("whatsapp_status = ?")
            params.append(whatsapp_status)
        if export_location is not None:
            updates.append("export_location = ?")
            params.append(export_location)

        if not updates:
            return False

        params.append(complaint_id)
        query = f"UPDATE complaints SET {', '.join(updates)} WHERE complaint_id = ?"

        conn = self._get_connection()
        try:
            with conn:
                cursor = conn.cursor()
                cursor.execute(query, params)
                conn.commit()
                return cursor.rowcount > 0
        finally:
            conn.close()

    def get_complaint(self, complaint_id: str) -> Optional[Dict[str, Any]]:
        """Retrieves a single complaint record and parses its payload JSON."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM complaints WHERE complaint_id = ?", (complaint_id,))
            row = cursor.fetchone()
            if not row:
                return None
            res = dict(row)
            try:
                res["payload"] = json.loads(res["payload_json"])
            except Exception:
                res["payload"] = {}
            return res
        finally:
            conn.close()

    def list_complaints(self, limit: int = 100) -> List[Dict[str, Any]]:
        """Lists recent complaint records in descending order of filing."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT complaint_id, timestamp, product_name, brand, fssai_license,
                       severity_level, status, violations_count, export_location,
                       email_status, email_recipient, whatsapp_status, officer_notes,
                       payload_json, created_at
                FROM complaints
                ORDER BY timestamp DESC
                LIMIT ?
            """, (limit,))
            rows = cursor.fetchall()
            results = []
            for r in rows:
                item = dict(r)
                if item.get("payload_json"):
                    try:
                        item["payload"] = json.loads(item["payload_json"])
                    except Exception:
                        item["payload"] = {}
                results.append(item)
            return results
        finally:
            conn.close()

    def delete_complaint(self, complaint_id: str) -> bool:
        """Deletes a complaint record by ID."""
        conn = self._get_connection()
        try:
            with conn:
                cursor = conn.cursor()
                cursor.execute("DELETE FROM complaints WHERE complaint_id = ?", (complaint_id,))
                conn.commit()
                return cursor.rowcount > 0
        finally:
            conn.close()

    def get_history_stats(self) -> Dict[str, Any]:
        """Calculates aggregated metrics across all archived complaints."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM complaints")
            total = cursor.fetchone()[0]

            cursor.execute("SELECT COUNT(*) FROM complaints WHERE severity_level LIKE '%Critical%' OR severity_level LIKE '%High%'")
            high_sev = cursor.fetchone()[0]

            cursor.execute("SELECT COUNT(*) FROM complaints WHERE email_status LIKE '%Sent%'")
            email_sent = cursor.fetchone()[0]

            cursor.execute("SELECT COUNT(*) FROM complaints WHERE whatsapp_status LIKE '%Share%'")
            wa_shared = cursor.fetchone()[0]

            cursor.execute("SELECT status, COUNT(*) FROM complaints GROUP BY status")
            breakdown = {row[0]: row[1] for row in cursor.fetchall()}

            return {
                "total_complaints": total,
                "high_severity_complaints": high_sev,
                "emails_transmitted": email_sent,
                "whatsapp_dispatched": wa_shared,
                "status_breakdown": breakdown
            }
        finally:
            conn.close()


# Singleton instance
_DEFAULT_HISTORY_MGR: Optional[HistoryManager] = None


def get_history_manager(db_path: Union[str, Path] = DEFAULT_DB_PATH) -> HistoryManager:
    """Returns singleton instance of HistoryManager."""
    global _DEFAULT_HISTORY_MGR
    if _DEFAULT_HISTORY_MGR is None:
        _DEFAULT_HISTORY_MGR = HistoryManager(db_path=db_path)
    return _DEFAULT_HISTORY_MGR
