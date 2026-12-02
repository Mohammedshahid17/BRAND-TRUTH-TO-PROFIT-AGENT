"""
email_generator.py – AI Action Email Generator.
Analyzes Truth Gap Reports and drafts targeted, department-specific action emails
for relevant business units (R&D, Quality Control, Marketing, Customer Support, Operations, Product Management, Management).
"""

import json
import os
import re
from typing import Any, Dict, List

from gemini_client import _extract_json, _get_api_key, is_gemini_available

try:
    from google import genai
    GENAI_NEW_AVAILABLE = True
except ImportError:
    GENAI_NEW_AVAILABLE = False


EMAIL_GENERATION_PROMPT = """
You are a senior business operations and executive communications advisor.

Analyze this Truth Gap Report and generate professional, department-specific action emails for ONLY the departments directly relevant to resolving the findings.

Departments to select from (choose 2 to 4 most relevant):
- Quality Control
- Operations
- Marketing
- Customer Support
- Product Management
- Research and Development
- Management

REPORT DATA:
Brand Name: {brand_name}
Brand Promise: {brand_promise}
Overall Summary: {overall_summary}
Severity: {severity}
Potential Impact: {potential_impact}
Detected Issues & Evidence:
{issues_and_evidence}
Recommended Actions:
{recommended_actions}

RULES:
- Only generate emails for departments that can actually solve or address this issue.
- Tailor the tone and actionable details to each department's responsibilities.
- The email body must be concise, professional, and directly reference real evidence excerpts.
- Output valid JSON only. An array of email objects. No markdown.

OUTPUT FORMAT:
[
  {{
    "department": "Quality Control",
    "recipient_email": "quality@example.com",
    "subject": "Action Required: Freshness Discrepancy & Evening Quality Audits",
    "problem_summary": "Summary of the exact issue for this department",
    "supporting_evidence": "Review quotes and signals showing the problem",
    "recommended_action": "Specific task this department should execute",
    "expected_outcome": "Measurable business or customer experience result",
    "body": "Full professional email text with greeting, context, evidence, action items, and sign-off."
  }}
]
"""


def _fallback_generate_emails(report: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Deterministic fallback email generator when AI is offline."""
    brand_name = report.get("brand_name", "Our Business")
    promise = report.get("brand_promise", "Quality products")
    analysis = report.get("analysis_data", {})
    gap = analysis.get("possible_gap") or report.get("overall_summary") or "Customer feedback reveals a discrepancy with our brand promise."
    evidence_list = analysis.get("supporting_excerpts", [])
    evidence_text = "\n".join([f'- "{e}"' for e in evidence_list[:3]]) if evidence_list else '- Multiple customers reported inconsistency with promise.'
    action = analysis.get("experiment_action") or "Implement a 7-day operational audit and adjust process scheduling."
    impact = report.get("potential_impact") or "Risk of customer churn and brand trust leakage if left unaddressed."

    emails = [
        {
            "department": "Quality Control",
            "recipient_email": "quality@company.com",
            "subject": f"URGENT: Quality Assurance Review – Aligning with '{promise}'",
            "problem_summary": f"Recent consumer reviews indicate a gap in our brand promise: {gap}",
            "supporting_evidence": evidence_text,
            "recommended_action": f"Conduct a quality inspection and test batch freshness across all daily time shifts. {action}",
            "expected_outcome": "Elimination of sub-standard batches and reduction in negative quality mentions.",
            "body": (
                f"Hello Quality Assurance Team,\n\n"
                f"Our Brand Truth-to-Profit analysis has detected a recurring customer trust gap regarding our promise: '{promise}'.\n\n"
                f"Problem Summary:\n{gap}\n\n"
                f"Consumer Evidence:\n{evidence_text}\n\n"
                f"Immediate Action Required:\n{action}\n\n"
                f"Expected Outcome:\nElimination of sub-standard batches and alignment with our stated brand promise.\n\n"
                f"Please review and reply with your immediate mitigation schedule.\n\n"
                f"Regards,\nExecutive Operations & Brand Assurance"
            ),
        },
        {
            "department": "Operations",
            "recipient_email": "operations@company.com",
            "subject": f"Operational Adjustment Required: Batch Scheduling & Inventory Integrity",
            "problem_summary": f"Operational timing may be causing product quality degradation before customer handoff.",
            "supporting_evidence": evidence_text,
            "recommended_action": "Re-evaluate shift schedules and consider staggered production to preserve evening freshness.",
            "expected_outcome": "Smoother product availability and consistent customer experience regardless of purchase time.",
            "body": (
                f"Hello Operations Team,\n\n"
                f"Customer experience data for {brand_name} highlights an operational bottleneck affecting our core promise: '{promise}'.\n\n"
                f"Key Finding:\n{gap}\n\n"
                f"Customer Evidence:\n{evidence_text}\n\n"
                f"Recommended Next Steps:\n"
                f"1. Audit shift handover times and production schedules.\n"
                f"2. {action}\n\n"
                f"Expected Impact:\n{impact}\n\n"
                f"Let's coordinate on implementing this trial over the coming week.\n\n"
                f"Best regards,\nBrand Truth-to-Profit Agent"
            ),
        },
        {
            "department": "Management",
            "recipient_email": "management@company.com",
            "subject": f"Executive Summary: Brand Truth Gap Detected for {brand_name}",
            "problem_summary": f"Verified gap between brand communication ('{promise}') and customer feedback.",
            "supporting_evidence": evidence_text,
            "recommended_action": "Authorize low-cost department trial and monitor weekly customer sentiment.",
            "expected_outcome": "Protected customer lifetime value and prevention of brand erosion.",
            "body": (
                f"Dear Management,\n\n"
                f"This is an automated briefing from the Brand Truth-to-Profit Agent regarding {brand_name}.\n\n"
                f"Brand Promise:\n\"{promise}\"\n\n"
                f"Detected Truth Gap:\n{gap}\n\n"
                f"Consumer Feedback Highlights:\n{evidence_text}\n\n"
                f"Potential Business Impact:\n{impact}\n\n"
                f"Recommended Action:\n{action}\n\n"
                f"Action emails have been drafted for Quality Control and Operations to initiate an immediate trial.\n\n"
                f"Sincerely,\nBrand Truth-to-Profit AI Agent"
            ),
        },
    ]

    # Assign report_id
    report_id = report.get("id", "")
    for e in emails:
        e["report_id"] = report_id
        e["status"] = "Generated"

    return emails


def generate_action_emails_for_report(report: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Generates department-specific emails using Gemini AI or structured fallback."""
    report_id = report.get("id", "")
    brand_name = report.get("brand_name", "Brand")
    brand_promise = report.get("brand_promise", "Quality")
    overall_summary = report.get("overall_summary", "")
    severity = report.get("severity", "Medium")
    potential_impact = report.get("potential_impact", "")
    analysis = report.get("analysis_data", {})

    issues = analysis.get("possible_gap", "Discrepancy detected.")
    excerpts = analysis.get("supporting_excerpts", [])
    evidence_str = "\n".join([f"- {e}" for e in excerpts[:4]]) if excerpts else "- Customer review signals"
    action_str = analysis.get("experiment_action") or "Implement operational review."

    if is_gemini_available() and GENAI_NEW_AVAILABLE:
        api_key = _get_api_key()
        try:
            client = genai.Client(api_key=api_key)
            prompt = EMAIL_GENERATION_PROMPT.format(
                brand_name=brand_name,
                brand_promise=brand_promise,
                overall_summary=overall_summary,
                severity=severity,
                potential_impact=potential_impact,
                issues_and_evidence=f"Issues: {issues}\nEvidence:\n{evidence_str}",
                recommended_actions=action_str,
            )
            response = client.models.generate_content(
                model="gemini-3.1-flash-lite",
                contents=prompt,
            )
            raw = response.text or ""
            data = _extract_json(raw)
            if isinstance(data, list) and len(data) > 0:
                validated = []
                for item in data:
                    if isinstance(item, dict) and "department" in item and "subject" in item:
                        item["report_id"] = report_id
                        item["status"] = "Generated"
                        if not item.get("recipient_email"):
                            dep_slug = item["department"].lower().replace(" ", "")
                            item["recipient_email"] = f"{dep_slug}@company.com"
                        validated.append(item)
                if validated:
                    return validated
        except Exception as e:
            print(f"Gemini email generation error: {e}")

    # Fallback to structured generator
    return _fallback_generate_emails(report)
