/**
 * PEIS Founding Beta Application Form Handler
 * Validates business application fields, structures data safely, presents confirmation modal,
 * and enables applicant record backup/download without exposing sensitive server endpoints.
 */

document.addEventListener('DOMContentLoaded', () => {
  const betaForm = document.getElementById('founding-beta-form');
  const modalBackdrop = document.getElementById('beta-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalRefNumber = document.getElementById('modal-ref-number');
  const modalTitle = document.getElementById('modal-title');
  const previewOnly = !!document.querySelector('meta[name="peis-owner-preview"][content="true"]');
  const submitButton = betaForm?.querySelector('button[type="submit"]');
  const validation = document.getElementById('beta-validation');
  // Explicit opt-in is a future qualified deployment setting, not a default.
  const autoDelivery = !!document.querySelector('meta[name="peis-beta-auto-delivery"][content="true"]');
  const modalSummaryText = document.getElementById('modal-summary-text');
  const copyRecordBtn = document.getElementById('copy-record-btn');
  const downloadRecordBtn = document.getElementById('download-record-btn');

  if (!betaForm) return;
  if (submitButton) submitButton.disabled = false;

  // Track current submitted record
  let currentSubmissionRecord = null;
  let submitting = false;

  betaForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;

    // Reset error states
    const inputs = betaForm.querySelectorAll('.form-control');
    inputs.forEach(input => { input.classList.remove('error'); input.removeAttribute('aria-invalid'); });
    if (validation) validation.hidden = true;
    document.getElementById('capabilities-group')?.classList.remove('has-error');

    let isValid = true;
    const formData = new FormData(betaForm);

    // Validate required text/select fields
    const requiredFields = [
      'applicant_name',
      'organization_name',
      'job_title',
      'business_email',
      'industry',
      'project_type',
      'project_size',
      'record_count',
      'evaluation_problem',
      'project_status',
      'ground_truth',
      'structured_feedback',
      'future_paid_interest'
    ];

    requiredFields.forEach(fieldName => {
      const field = betaForm.querySelector(`[name="${fieldName}"]`);
      if (!field || !field.value.trim()) {
        field?.classList.add('error'); field?.setAttribute('aria-invalid','true');
        isValid = false;
      }
    });

    // Email validation
    const emailField = betaForm.querySelector('[name="business_email"]');
    if (emailField && emailField.value.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailField.value.trim())) {
        emailField.classList.add('error'); emailField.setAttribute('aria-invalid','true');
        isValid = false;
      }
    }

    // Capabilities multi-select validation
    const selectedCapabilities = [];
    const capabilityCheckboxes = betaForm.querySelectorAll('input[name="capabilities"]:checked');
    capabilityCheckboxes.forEach(cb => selectedCapabilities.push(cb.value));

    if (selectedCapabilities.length === 0) {
      const capContainer = document.getElementById('capabilities-group');
      if (capContainer) {
        capContainer.classList.add('has-error');
      }
      isValid = false;
    }

    if (!isValid) {
      if (validation) validation.hidden = false;
      // Focus first error element
      const firstError = betaForm.querySelector('.form-control.error, .has-error');
      firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstError?.focus();
      return;
    }

    // Generate unique application reference ID (timestamp + random hex)
    const timestamp = new Date().toISOString();
    const refId = 'PEIS-BETA-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();

    // Construct structured application object
    currentSubmissionRecord = {
      reference_id: refId,
      submitted_at: timestamp,
      status: 'LOCAL_EXPORT_ONLY',
      applicant: {
        name: formData.get('applicant_name')?.toString().trim(),
        organization: formData.get('organization_name')?.toString().trim(),
        title: formData.get('job_title')?.toString().trim(),
        email: formData.get('business_email')?.toString().trim(),
        industry: formData.get('industry')?.toString().trim()
      },
      project_profile: {
        type: formData.get('project_type')?.toString().trim(),
        approx_size: formData.get('project_size')?.toString().trim(),
        approx_records: formData.get('record_count')?.toString().trim(),
        status: formData.get('project_status')?.toString().trim(),
        ground_truth_known: formData.get('ground_truth')?.toString().trim()
      },
      evaluation_scope: {
        primary_problem: formData.get('evaluation_problem')?.toString().trim(),
        capabilities_of_interest: selectedCapabilities
      },
      collaboration_terms: {
        feedback_commitment: formData.get('structured_feedback')?.toString().trim(),
        future_paid_interest: formData.get('future_paid_interest')?.toString().trim(),
        comments: formData.get('comments')?.toString().trim() || 'None provided'
      },
      data_governance_notice: {
        confidential_records_submitted: false,
        classified_or_phi_submitted: false,
        requires_manual_qualification: true
      }
    };

    // A transport failure, rejected response, or HTML fallback must never appear
    // as successful submission. An endpoint acknowledgment does not prove durable
    // delivery or committee review. The owner-only preview never posts anything.
    submitting = true;
    if (submitButton) submitButton.disabled = true;
    let acknowledged = false;
    try {
      if (!previewOnly && autoDelivery && formData.get('turnstile_token')) {
        const requestRecord = {...currentSubmissionRecord, turnstile_token: formData.get('turnstile_token')};
        const response = await fetch('/api/beta-apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestRecord)
        });
        if (response.ok) {
          const receipt = await response.json();
          if (receipt?.success === true && receipt.storage === 'CONFIRMED' && typeof receipt.reference_id === 'string'
              && /^PEIS-BETA-[A-Z0-9-]+$/.test(receipt.reference_id)) {
            currentSubmissionRecord.reference_id = receipt.reference_id;
            currentSubmissionRecord.status = 'SERVER_ACKNOWLEDGED';
            acknowledged = true;
          }
        }
      } else if (previewOnly) {
        currentSubmissionRecord.status = 'OWNER_PREVIEW_ONLY';
      }
    } catch (err) {
      // Export is still available; do not claim the recipient received the application.
    } finally {
      submitting = false;
      if (submitButton) submitButton.disabled = false;
    }

    if (modalRefNumber) modalRefNumber.textContent = currentSubmissionRecord.reference_id;
    if (modalTitle) modalTitle.textContent = previewOnly ? 'Preview record prepared'
      : acknowledged ? 'Endpoint acknowledged — review pending' : 'Application prepared locally';
    if (modalSummaryText) {
      modalSummaryText.textContent = previewOnly
        ? 'This is an owner-only preview. No application was sent. You can download a synthetic record to review the workflow.'
        : acknowledged
          ? 'The endpoint confirmed record storage. Notification, committee review and acceptance are not confirmed. Keep the exported record and contact PEIS if needed.'
          : 'No online delivery is confirmed. Download or copy your application record and email it to contact@peisintel.com when you are ready. No receipt or review is confirmed.';
    }

    // Open confirmation modal
    if (modalBackdrop) {
      modalBackdrop.classList.add('active');
      modalCloseBtn?.focus();
    }

    // Local/preview records are not proof of receipt. Preserve editable answers.
    if (acknowledged) betaForm.reset();
  });

  // Modal actions
  if (modalCloseBtn && modalBackdrop) {
    modalCloseBtn.addEventListener('click', () => {
      modalBackdrop.classList.remove('active');
      submitButton?.focus();
    });
    modalBackdrop.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); modalCloseBtn.click(); }
      if (e.key === 'Tab') {
        const buttons = [copyRecordBtn, downloadRecordBtn, modalCloseBtn].filter(Boolean);
        if (e.shiftKey && document.activeElement === buttons[0]) { e.preventDefault(); buttons.at(-1)?.focus(); }
        else if (!e.shiftKey && document.activeElement === buttons.at(-1)) { e.preventDefault(); buttons[0]?.focus(); }
      }
    });
  }

  // Copy structured JSON record to clipboard
  if (copyRecordBtn) {
    copyRecordBtn.addEventListener('click', async () => {
      if (currentSubmissionRecord) {
        try {
          await navigator.clipboard.writeText(JSON.stringify(currentSubmissionRecord, null, 2));
          const originalText = copyRecordBtn.textContent;
          copyRecordBtn.textContent = '✓ Record Copied';
          setTimeout(() => {
            copyRecordBtn.textContent = originalText;
          }, 2500);
        } catch (err) {
          alert('Record summary:\n' + JSON.stringify(currentSubmissionRecord, null, 2));
        }
      }
    });
  }

  // Download application receipt (.json)
  if (downloadRecordBtn) {
    downloadRecordBtn.addEventListener('click', () => {
      if (currentSubmissionRecord) {
        const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(currentSubmissionRecord, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute('href', dataStr);
        downloadAnchor.setAttribute('download', `${currentSubmissionRecord.reference_id}_Application_Record.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
      }
    });
  }
});
