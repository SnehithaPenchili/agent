// ─── Config ───────────────────────────────────────────────────────────────
const API_BASE = "http://localhost:8000";

const SAMPLE_REQUEST = `Subject: Refund request for failed payment

Hello Team,
I am Priya Sharma from Acme Corp. We made a payment of INR 42,000 on 10-May-2026 for invoice INV-9081, but the transaction failed and the amount was still deducted from our bank account.

Please process the refund as soon as possible.

Customer ID: CUST-7781
Payment Reference: PAY-44291
Contact Email: priya@acmecorp.com

Regards,
Priya`;

// ─── DOM refs ─────────────────────────────────────────────────────────────
const requestText    = document.getElementById("requestText");
const charCount      = document.getElementById("charCount");
const submitBtn      = document.getElementById("submitBtn");
const btnText        = document.getElementById("btnText");
const btnSpinner     = document.getElementById("btnSpinner");
const sampleBtn      = document.getElementById("sampleBtn");
const errorBox       = document.getElementById("errorBox");
const resultsSection = document.getElementById("resultsSection");

// ─── Char counter ─────────────────────────────────────────────────────────
requestText.addEventListener("input", () => {
  const n = requestText.value.length;
  charCount.textContent = `${n} character${n !== 1 ? "s" : ""}`;
});

// ─── Sample loader ────────────────────────────────────────────────────────
sampleBtn.addEventListener("click", () => {
  requestText.value = SAMPLE_REQUEST;
  requestText.dispatchEvent(new Event("input"));
});

// ─── Submit ───────────────────────────────────────────────────────────────
submitBtn.addEventListener("click", async () => {
  const text = requestText.value.trim();
  if (!text) { showError("Please enter a request before submitting."); return; }

  setLoading(true);
  hideError();

  try {
    const res = await fetch(`${API_BASE}/api/process`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Server error: ${res.status}`);
    }

    const data = await res.json();
    renderResults(data);
  } catch (e) {
    if (e.message.includes("Failed to fetch") || e.message.includes("NetworkError")) {
      showError("Cannot reach the backend. Make sure the FastAPI server is running on port 8000.");
    } else {
      showError(e.message);
    }
  } finally {
    setLoading(false);
  }
});

// ─── Render ───────────────────────────────────────────────────────────────
function renderResults(data) {
  renderMeta(data.meta);
  renderClassification(data.classification);
  renderExtraction(data.extracted_info);
  renderValidation(data.validation);
  renderRisk(data.risk_assessment);
  renderAction(data.recommended_action);
  renderTrace(data.workflow_trace);

  resultsSection.classList.remove("hidden");
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderMeta(meta) {
  const bar = document.getElementById("metaBar");
  const d = new Date(meta.processed_at);
  bar.innerHTML = `
    <div class="meta-item">Processed at <strong>${d.toLocaleTimeString()}</strong></div>
    <div class="meta-item">Duration <strong>${meta.duration_ms}ms</strong></div>
    <div class="meta-item">LLM steps <strong>${meta.llm_steps.join(", ")}</strong></div>
    <div class="meta-item">Rule-based steps <strong>${meta.rule_based_steps.join(", ")}</strong></div>
  `;
}

function renderClassification(cls) {
  const body = document.getElementById("classificationBody");
  const pct = Math.round(cls.confidence * 100);
  body.innerHTML = `
    <div class="category-pill">${cls.category.replace(/_/g, " ")}</div>
    <div class="confidence-bar-wrap">
      <div class="confidence-label">
        <span>Confidence</span><span>${pct}%</span>
      </div>
      <div class="confidence-bar">
        <div class="confidence-fill" style="width: ${pct}%"></div>
      </div>
    </div>
    <div class="summary-text">${cls.summary}</div>
  `;
}

function renderExtraction(info) {
  const body = document.getElementById("extractionBody");
  const entries = Object.entries(info).filter(([k]) => k !== "urgency_mentioned");
  const urgency = info.urgency_mentioned;

  const rows = entries.map(([k, v]) => {
    const isNull = v === null || v === undefined || v === "";
    return `
      <div class="field-item">
        <span class="field-key">${k.replace(/_/g, " ")}</span>
        <span class="field-val ${isNull ? "null" : ""}">${isNull ? "—" : v}</span>
      </div>`;
  }).join("");

  body.innerHTML = `
    <div class="fields-list">${rows}</div>
    ${urgency !== undefined ? `<div style="margin-top:12px;font-size:12px;font-family:var(--font-mono);color:var(--text-muted)">Urgency flagged: <span style="color:${urgency ? "var(--warn)" : "var(--accent)"}">${urgency ? "YES" : "No"}</span></div>` : ""}
  `;
}

function renderValidation(v) {
  const body = document.getElementById("validationBody");
  const pct = Math.round(v.completeness_score * 100);

  const missingTags = v.missing_fields.map(f => `<span class="missing-tag">${f.replace(/_/g, " ")}</span>`).join("");
  const presentTags = v.present_fields.map(f => `<span class="present-tag">${f.replace(/_/g, " ")}</span>`).join("");

  body.innerHTML = `
    <div class="validation-status">
      <div class="status-dot ${v.is_complete ? "ok" : "bad"}"></div>
      <span class="status-label">${v.is_complete ? "Complete" : "Incomplete"}</span>
    </div>
    <div class="score-row">
      <div class="score-number">${pct}%</div>
      <div class="score-bar-wrap">
        <div class="score-bar"><div class="score-fill" style="width:${pct}%"></div></div>
      </div>
    </div>
    ${v.present_fields.length ? `<div class="sub-label">Present</div><div class="tag-row">${presentTags}</div>` : ""}
    ${v.missing_fields.length ? `<div class="sub-label" style="margin-top:10px">Missing</div><div class="tag-row">${missingTags}</div>` : ""}
  `;
}

function renderRisk(risk) {
  const body = document.getElementById("riskBody");
  const flags = risk.risk_flags.map(f => `<div class="risk-flag">${f}</div>`).join("");

  body.innerHTML = `
    <div class="priority-badge priority-${risk.priority}">${risk.priority} PRIORITY</div>
    <div class="sla-row">SLA target: <span>${risk.sla_hours}h</span> &nbsp;|&nbsp; Risk level: <span>${risk.risk_level}</span></div>
    ${flags || '<div style="font-size:12px;color:var(--text-muted)">No risk flags detected.</div>'}
  `;
}

function renderAction(action) {
  const body = document.getElementById("actionBody");
  body.innerHTML = `
    <div class="action-main">
      <div class="action-code">${action.action.replace(/_/g, " ")}</div>
      <div class="action-desc">${action.description}</div>
      <span class="auto-badge ${action.auto_processable ? "auto-yes" : "auto-no"}">
        ${action.auto_processable ? "✓ Auto-processable" : "✗ Manual review required"}
      </span>
    </div>
    <div class="action-meta">
      <div class="action-meta-item">Assignee<br><span>${action.assignee}</span></div>
    </div>
  `;
}

function renderTrace(trace) {
  const body = document.getElementById("traceBody");
  const items = trace.map(t => {
    const time = new Date(t.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    return `
      <div class="trace-item">
        <div class="trace-dot done"></div>
        <div class="trace-content">
          <div class="trace-step-name">${t.step}</div>
          <div class="trace-detail">${t.detail}</div>
        </div>
        <div class="trace-time">${time}</div>
      </div>`;
  }).join("");

  body.innerHTML = `<div class="trace-list">${items}</div>`;
}

// ─── Helpers ──────────────────────────────────────────────────────────────
function setLoading(on) {
  submitBtn.disabled = on;
  btnText.textContent = on ? "Processing…" : "Run Workflow";
  btnSpinner.classList.toggle("hidden", !on);
}

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove("hidden");
}

function hideError() {
  errorBox.classList.add("hidden");
}