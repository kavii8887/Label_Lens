/**
 * frontend/src/lib/api.js
 * ==============================================================================
 * Communication client for LabelLens Python API Backend.
 * Connects frontend React components to core audit, RAG, and export endpoints.
 * ==============================================================================
 */

const API_BASE = import.meta.env.VITE_API_URL || '';

/**
 * Health check & subsystem metrics
 */
export async function checkApiHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  return await res.json();
}

/**
 * Fetch 32 preset benchmark packaging samples
 */
export async function getBenchmarkSamples() {
  const res = await fetch(`${API_BASE}/api/samples`);
  return await res.json();
}

/**
 * Run complete 6-stage food label audit pipeline
 * Supports single or multiple packaging panel images (front, back, side panels)
 */
export async function runAuditScan({ file = null, files = null, sampleName = null }) {
  const allFiles = files && Array.isArray(files) 
    ? files 
    : file 
    ? (Array.isArray(file) ? file : [file]) 
    : [];

  if (allFiles.length === 0 && !sampleName) {
    throw new Error('Please select or capture at least one food package image (front, back, or nutrition panel).');
  }

  let response;

  if (allFiles.length > 0) {
    const formData = new FormData();
    allFiles.forEach((f) => {
      formData.append('files', f);
    });
    // For backwards compatibility
    formData.append('file', allFiles[0]);
    if (sampleName) formData.append('sample_name', sampleName);

    response = await fetch(`${API_BASE}/api/audit/scan`, {
      method: 'POST',
      body: formData
    });
  } else {
    response = await fetch(`${API_BASE}/api/audit/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sample_name: sampleName })
    });
  }

  const result = await response.json();
  if (!response.ok || !result.success) {
    throw new Error(result.error || 'Failed to complete food label audit');
  }
  return result.data;
}

/**
 * Request ReportLab PDF report generation
 */
export async function downloadAuditPdf(auditData, auditMetadata = null) {
  const payload = {
    ...auditData,
    audit_metadata: auditMetadata || auditData.audit_metadata || auditData.inspection_details || {}
  };

  const res = await fetch(`${API_BASE}/api/audit/pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    throw new Error('Failed to generate PDF audit report');
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const pName = auditData.parsed_label?.product_information?.product_name || 'food_label';
  a.download = `audit_report_${pName.toLowerCase().replace(/[^a-z0-9]/g, '_')}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

/**
 * Upload physical product evidence photograph(s) - Supports single or multiple files
 */
export async function uploadEvidenceImage(files) {
  const formData = new FormData();
  const fileList = Array.isArray(files) ? files : [files];
  
  fileList.forEach((f) => {
    formData.append('files', f);
    formData.append('file', f); // Backward compatibility
  });

  const res = await fetch(`${API_BASE}/api/audit/upload-evidence`, {
    method: 'POST',
    body: formData
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to upload evidence image');
  }
  return data;
}

/**
 * Formulate statutory complaint dossier with ground inspection metadata
 */
export async function generateComplaint(auditData, options = {}) {
  const userRemarks = typeof options === 'string' ? options : (options.userRemarks || options.descriptiveSummary || '');
  const inspectionDetails = typeof options === 'object' ? options : {};

  const effectiveAudit = auditData || {};

  const payload = {
    parsed_label: effectiveAudit.parsed_label || {},
    compliance_result: effectiveAudit.compliance_result || {},
    health_report: effectiveAudit.health_report || {},
    retrieved_regulations: effectiveAudit.retrieved_regulations || [],
    user_remarks: userRemarks,
    product_name: inspectionDetails.productName || inspectionDetails.product_name || '',
    company_name: inspectionDetails.companyName || inspectionDetails.company_name || '',
    shop_name: inspectionDetails.shopName || inspectionDetails.shop_name || '',
    fssai_license: inspectionDetails.fssaiLicense || inspectionDetails.fssai_license || '',
    map_link: inspectionDetails.mapLink || inspectionDetails.map_link || '',
    organization_name: inspectionDetails.organizationName || inspectionDetails.orgName || 'FSSAI National Consumer Helpline',
    inspection_date: inspectionDetails.inspectionDate || inspectionDetails.date || '',
    inspection_location: inspectionDetails.inspectionLocation || inspectionDetails.location || '',
    inspector_name: inspectionDetails.inspectorName || 'Consumer Complainant',
    descriptive_summary: inspectionDetails.descriptiveSummary || userRemarks,
    product_image: inspectionDetails.productImage || '',
    product_images: inspectionDetails.productImages || (inspectionDetails.productImage ? [inspectionDetails.productImage] : []),
    action_recommended: inspectionDetails.actionRecommended || '',
    batch_number: inspectionDetails.batchNumber || ''
  };

  const res = await fetch(`${API_BASE}/api/complaints/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to formulate complaint');
  }
  return data.complaint;
}
   

/**
 * Export dossier in 4 standard formats (PDF, JSON, CSV, TXT)
 */
export async function exportComplaintDossier(complaintObj) {
  const res = await fetch(`${API_BASE}/api/complaints/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ complaint: complaintObj })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to export dossier');
  }
  return data.exports;
}

/**
 * Preview or transmit SMTP email
 */
export async function previewOrSendEmail({ complaint, recipient, sendNow = false, provider = 'gmail', smtpUser = '', smtpPassword = '' }) {
  const res = await fetch(`${API_BASE}/api/complaints/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      complaint,
      recipient,
      send_now: sendNow,
      provider,
      smtp_user: smtpUser,
      smtp_password: smtpPassword
    })
  });

  const data = await res.json();
  if (!res.ok || (sendNow && !data.success)) {
    throw new Error(data.error || data.message || 'Email operation failed');
  }
  return data;
}

/**
 * Generate formatted WhatsApp message & Click-to-Chat deep links
 */
export async function generateWhatsAppAlert({ complaint, phoneNumber = '', customNote = '' }) {
  const res = await fetch(`${API_BASE}/api/complaints/whatsapp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      complaint,
      phone_number: phoneNumber,
      custom_note: customNote
    })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to generate WhatsApp alert');
  }
  return data.payload;
}

/**
 * Fetch local audit history records from SQLite
 */
export async function fetchLocalHistory() {
  const res = await fetch(`${API_BASE}/api/history`);
  const data = await res.json();
  return data;
}

/**
 * Update complaint investigation status and officer notes
 */
export async function updateComplaintStatus(complaintId, status, officerNotes = null) {
  const payload = { complaint_id: complaintId };
  if (status) payload.status = status;
  if (officerNotes !== null) payload.officer_notes = officerNotes;
  const res = await fetch(`${API_BASE}/api/complaints/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return await res.json();
}

/**
 * Direct semantic query against 2,241 ChromaDB FSSAI regulations
 */
export async function searchKnowledge({ query, topK = 5, filterSource = null, filterChunkType = null }) {
  const res = await fetch(`${API_BASE}/api/knowledge/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      top_k: topK,
      filter_source: filterSource,
      filter_chunk_type: filterChunkType
    })
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Failed to search knowledge base');
  }
  return data.data;
}
