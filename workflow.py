import os
import json
import google.generativeai as genai
from dotenv import load_dotenv
from datetime import datetime

load_dotenv()

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

model = genai.GenerativeModel("gemini-1.5-flash")


# ─────────────────────────────────────────────
# Gemini Helper
# ─────────────────────────────────────────────

def call_gemini(prompt):

    response = model.generate_content(prompt)

    return response.text.strip()


# ─────────────────────────────────────────────
# Step 1 — Classification
# ─────────────────────────────────────────────

async def classify_request(text):

    prompt = f"""
Classify the following business request.

Categories:
- Refund Request
- Support Issue
- Invoice Query
- Contract Review
- Complaint
- Technical Issue
- General Inquiry

Return ONLY valid JSON:

{{
    "category": "",
    "confidence": ""
}}

Request:
{text}
"""

    response = call_gemini(prompt)

    response = response.replace("```json", "").replace("```", "")

    return json.loads(response)


# ─────────────────────────────────────────────
# Step 2 — Information Extraction
# ─────────────────────────────────────────────

async def extract_information(text):

    prompt = f"""
Extract the important information.

Return ONLY valid JSON:

{{
    "customer_name": "",
    "customer_id": "",
    "invoice_number": "",
    "amount": "",
    "payment_reference": "",
    "email": "",
    "date": ""
}}

Request:
{text}
"""

    response = call_gemini(prompt)

    response = response.replace("```json", "").replace("```", "")

    return json.loads(response)


# ─────────────────────────────────────────────
# Step 3 — Validation
# ─────────────────────────────────────────────

def validate_request(extracted):

    missing = []

    required_fields = [
        "customer_id",
        "invoice_number",
        "amount",
        "email"
    ]

    for field in required_fields:
        if not extracted.get(field):
            missing.append(field)

    return {
        "is_complete": len(missing) == 0,
        "missing_fields": missing
    }


# ─────────────────────────────────────────────
# Step 4 — Risk Assessment
# ─────────────────────────────────────────────

def assess_risk(extracted):

    priority = "Medium"

    amount = extracted.get("amount", "")

    if amount:

        numbers = "".join(filter(str.isdigit, amount))

        if numbers:

            value = int(numbers)

            if value > 100000:
                priority = "High"

    return {
        "priority": priority
    }


# ─────────────────────────────────────────────
# Step 5 — Recommendation
# ─────────────────────────────────────────────

def recommend_action(category):

    actions = {
        "Refund Request": "Send to Finance Team",
        "Support Issue": "Create Support Ticket",
        "Invoice Query": "Send to Accounts Team",
        "Contract Review": "Send to Legal Team",
        "Complaint": "Escalate to Manager"
    }

    return actions.get(category, "Manual Review")


# ─────────────────────────────────────────────
# Main Workflow
# ─────────────────────────────────────────────

async def run_workflow(text):

    workflow_trace = []

    workflow_trace.append("Request received")

    classification = await classify_request(text)

    workflow_trace.append("Classification completed")

    extracted = await extract_information(text)

    workflow_trace.append("Information extraction completed")

    validation = validate_request(extracted)

    workflow_trace.append("Validation completed")

    risk = assess_risk(extracted)

    workflow_trace.append("Risk assessment completed")

    recommendation = recommend_action(
        classification["category"]
    )

    workflow_trace.append("Recommendation completed")

    return {

        "request_type": classification,

        "extracted_information": extracted,

        "validation_result": validation,

        "risk_priority": risk,

        "recommended_action": recommendation,

        "workflow_trace": workflow_trace,

        "processed_at": str(datetime.now())
    }