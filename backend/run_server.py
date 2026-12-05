"""
backend/run_server.py
==============================================================================
Entrypoint script for launching the LabelLens Backend API server.
Usage:
    python backend/run_server.py
==============================================================================
"""

import os
import sys
from pathlib import Path

# Add backend directory and repository root to sys.path
BACKEND_DIR = Path(__file__).resolve().parent
REPO_ROOT = BACKEND_DIR.parent

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

# Safe Windows Protobuf & Torch settings
os.environ["PROTOCOL_BUFFERS_PYTHON_IMPLEMENTATION"] = "python"
import torch
import uvicorn

if __name__ == "__main__":
    print("\n" + "=" * 80)
    print("      LABELLENS: BACKEND REST API SERVER")
    print("      Address : http://127.0.0.1:8000")
    print("      Health  : http://127.0.0.1:8000/api/health")
    print("=" * 80 + "\n")
    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=False)
