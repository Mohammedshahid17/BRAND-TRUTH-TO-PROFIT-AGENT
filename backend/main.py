"""
main.py – FastAPI application entry point.
Upgraded for Brand Truth-to-Profit AI Agent (TRUSTHACKERS).
Features:
- Brand Profile Management
- Consumer Feedback Ingestion (text paste, CSV/TXT file upload)
- AI Truth Gap Analysis & Reports
- AI Action Email Generator & Gmail/Demo Sending
- Dashboard Statistics & Settings
- Full backward compatibility with existing endpoints
"""

from __future__ import annotations

import csv
import io
import json
import os
import re
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

from analysis import (
    ThemeResult,
    analyse_reviews_keyword,
    calculate_comparison,
    calculate_sales_stats,
    compute_confidence,
    find_primary_theme,
)
from database import (
    delete_action_email,
    delete_brand_profile,
    delete_truth_gap_report,
    get_action_email_by_id,
    get_action_emails_by_report,
    get_all_brand_profiles,
    get_all_settings,
    get_all_truth_gap_reports,
    get_brand_profile_by_id,
    get_setting,
    get_truth_gap_report_by_id,
    init_db,
    save_action_emails,
    save_brand_profile,
    save_consumer_feedback,
    save_truth_gap_report,
    set_setting,
    update_action_email,
    update_brand_profile,
)
from email_generator import generate_action_emails_for_report
from email_sender import get_gmail_config, send_single_email
from gemini_client import call_gemini, is_gemini_available
from privacy import PRIVACY_NOTICE, redact_reviews
from sample_data import (
    SAMPLE_BASELINE_PERIOD,
    SAMPLE_BASELINE_REVIEWS,
    SAMPLE_BASELINE_SALES,
    SAMPLE_BUSINESS_NAME,
    SAMPLE_EXPERIMENT,
    SAMPLE_PROMISE,
    SAMPLE_TRIAL_PERIOD,
    SAMPLE_TRIAL_REVIEWS,
    SAMPLE_TRIAL_SALES,
)
from storage import (
    delete_history_record,
    get_all_history,
    get_history_by_id,
    save_history_record,
    update_history_record,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize SQLite database and tables
    init_db()
    yield


app = FastAPI(
    title="Brand Truth-to-Profit API",
    version="2.0.0",
    lifespan=lifespan,
)

FRONTEND_ORIGIN = os.environ.get("FRONTEND_ORIGIN", "http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request Models
# ---------------------------------------------------------------------------

class BrandProfileCreate(BaseModel):
    name: str
    promise: str
    description: Optional[str] = ""
    product_or_service: Optional[str] = ""
    target_audience: Optional[str] = ""
    industry: Optional[str] = ""


class BrandProfileUpdate(BaseModel):
    name: Optional[str] = None
    promise: Optional[str] = None
    description: Optional[str] = None
    product_or_service: Optional[str] = None
    target_audience: Optional[str] = None
    industry: Optional[str] = None


class AnalyseFeedbackRequest(BaseModel):
    brand_profile_id: str
    feedback_text: Optional[str] = None
    feedback_records: Optional[List[Dict[str, Optional[str]]]] = None
    use_ai: bool = True


class EmailUpdateRequest(BaseModel):
    recipient_email: Optional[str] = None
    subject: Optional[str] = None
    body: Optional[str] = None
    status: Optional[str] = None


class GmailConfigRequest(BaseModel):
    address: str
    app_password: str
    demo_mode: bool = False


# Legacy models for backwards compatibility
class ReviewItem(BaseModel):
    text: str
    date: Optional[str] = None


class SalesData(BaseModel):
    daily_sales: list[float] = Field(default_factory=list)
    label: str = "BUSINESS-PROVIDED RECORDS"
    period: Optional[str] = None


class AnalyseRequest(BaseModel):
    business_name: str
    brand_promise: str
    baseline_reviews: list[ReviewItem]
    trial_reviews: list[ReviewItem] = Field(default_factory=list)
    baseline_sales: Optional[SalesData] = None
    trial_sales: Optional[SalesData] = None
    baseline_period: Optional[str] = None
    trial_period: Optional[str] = None
    use_ai: bool = True
    is_sample_data: bool = False


class SaveHistoryRequest(BaseModel):
    business_name: str
    brand_promise: str
    analysis_result: dict
    experiment: Optional[dict] = None
    learning_notes: Optional[str] = None
    experiment_status: str = "Proposed"


class UpdateHistoryRequest(BaseModel):
    learning_notes: Optional[str] = None
    experiment_status: Optional[str] = None
    experiment: Optional[dict] = None


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _parse_feedback_text_to_reviews(raw_text: str) -> List[Dict[str, Optional[str]]]:
    """Parses multiline feedback with optional 'YYYY-MM-DD | text' format."""
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
    reviews = []
    for line in lines:
        match = re.match(r"^(\d{4}-\d{2}-\d{2})\s*\|\s*(.+)$", line)
        if match:
            reviews.append({"date": match.group(1), "text": match.group(2).strip()})
        else:
            reviews.append({"date": None, "text": line})
    return reviews


def _parse_uploaded_file(filename: str, content_bytes: bytes) -> List[Dict[str, Optional[str]]]:
    """Parses uploaded CSV or TXT file into list of review items."""
    try:
        text = content_bytes.decode("utf-8")
    except UnicodeDecodeError:
        text = content_bytes.decode("latin-1")

    reviews = []
    if filename.lower().endswith(".csv"):
        reader = csv.reader(io.StringIO(text))
        header = None
        for i, row in enumerate(reader):
            if not row or not any(row):
                continue
            if i == 0 and any(col.lower() in ("review", "text", "feedback", "comment", "date") for col in row):
                header = [c.lower().strip() for c in row]
                continue

            review_text = ""
            review_date = None

            if header:
                row_dict = {header[idx]: (row[idx] if idx < len(row) else "") for idx in range(len(header))}
                for key in ("review", "text", "feedback", "comment", "content", "body"):
                    if key in row_dict and row_dict[key].strip():
                        review_text = row_dict[key].strip()
                        break
                for d_key in ("date", "time", "created_at", "timestamp"):
                    if d_key in row_dict and row_dict[d_key].strip():
                        review_date = row_dict[d_key].strip()
                        break

            if not review_text:
                review_text = row[0].strip() if len(row) > 0 else ""
                if len(row) > 1 and re.match(r"^\d{4}-\d{2}-\d{2}", row[1].strip()):
                    review_date = row[1].strip()

            if review_text:
                reviews.append({"date": review_date, "text": review_text})
    else:
        # Standard TXT file
        reviews = _parse_feedback_text_to_reviews(text)

    return reviews


def _calculate_severity(negative_count: int, total_reviews: int) -> str:
    if total_reviews == 0:
        return "Low"
    rate = negative_count / total_reviews
    if rate >= 0.25 or negative_count >= 10:
        return "Critical"
    elif rate >= 0.15 or negative_count >= 5:
        return "High"
    elif rate >= 0.08 or negative_count >= 2:
        return "Medium"
    return "Low"


# ---------------------------------------------------------------------------
# General Routes
# ---------------------------------------------------------------------------

@app.get("/")
def root():
    return {
        "status": "ok",
        "app": "Brand Truth-to-Profit Agent",
        "team": "TRUSTHACKERS",
        "version": "2.0.0",
    }


@app.get("/api/status")
def api_status():
    gmail_cfg = get_gmail_config()
    return {
        "ai_available": is_gemini_available(),
        "mode": "ai" if is_gemini_available() else "keyword_fallback",
        "privacy_notice": PRIVACY_NOTICE,
        "gmail": {
            "configured": gmail_cfg["configured"],
            "demo_mode": gmail_cfg["demo_mode"],
            "address": gmail_cfg["address"],
        },
    }


@app.get("/api/sample")
def get_sample_data():
    return {
        "business_name": SAMPLE_BUSINESS_NAME,
        "brand_promise": SAMPLE_PROMISE,
        "baseline_reviews": SAMPLE_BASELINE_REVIEWS,
        "trial_reviews": SAMPLE_TRIAL_REVIEWS,
        "baseline_sales": {
            "daily_sales": SAMPLE_BASELINE_SALES,
            "label": "ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS",
            "period": SAMPLE_BASELINE_PERIOD,
        },
        "trial_sales": {
            "daily_sales": SAMPLE_TRIAL_SALES,
            "label": "ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS",
            "period": SAMPLE_TRIAL_PERIOD,
        },
        "baseline_period": SAMPLE_BASELINE_PERIOD,
        "trial_period": SAMPLE_TRIAL_PERIOD,
        "sample_experiment": SAMPLE_EXPERIMENT,
        "data_notice": "ILLUSTRATIVE SAMPLE DATA — This is not real customer feedback.",
    }


# ---------------------------------------------------------------------------
# Brand Profile Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/brand-profiles")
def list_brand_profiles():
    return {"profiles": get_all_brand_profiles()}


@app.post("/api/brand-profiles")
def create_brand_profile(profile: BrandProfileCreate):
    if not profile.name.strip():
        raise HTTPException(status_code=422, detail="Brand Name is required.")
    if not profile.promise.strip():
        raise HTTPException(status_code=422, detail="Brand Promise is required.")

    created = save_brand_profile(profile.model_dump())
    return {"created": True, "profile": created}


@app.get("/api/brand-profiles/{profile_id}")
def get_brand_profile(profile_id: str):
    p = get_brand_profile_by_id(profile_id)
    if not p:
        raise HTTPException(status_code=404, detail="Brand Profile not found.")
    return p


@app.put("/api/brand-profiles/{profile_id}")
def update_profile(profile_id: str, updates: BrandProfileUpdate):
    updated = update_brand_profile(profile_id, updates.model_dump(exclude_unset=True))
    if not updated:
        raise HTTPException(status_code=404, detail="Brand Profile not found.")
    return {"updated": True, "profile": updated}


@app.delete("/api/brand-profiles/{profile_id}")
def delete_profile(profile_id: str):
    if not delete_brand_profile(profile_id):
        raise HTTPException(status_code=404, detail="Brand Profile not found.")
    return {"deleted": True}


# ---------------------------------------------------------------------------
# Consumer Feedback Upload / Parse Endpoints
# ---------------------------------------------------------------------------

@app.post("/api/feedback/upload")
async def upload_feedback_file(file: UploadFile = File(...)):
    """Parses uploaded CSV or TXT file and returns extracted reviews."""
    content_bytes = await file.read()
    reviews = _parse_uploaded_file(file.filename or "reviews.txt", content_bytes)
    return {
        "filename": file.filename,
        "review_count": len(reviews),
        "reviews": reviews,
    }


# ---------------------------------------------------------------------------
# Truth Gap Analysis & Reports
# ---------------------------------------------------------------------------

@app.post("/api/analyse-feedback")
def analyse_feedback(req: AnalyseFeedbackRequest):
    """
    Core AI Truth Gap Analysis workflow:
    1. Fetches saved Brand Profile from database.
    2. Takes submitted consumer reviews (text or records).
    3. Redacts personal info.
    4. Runs Gemini AI (or keyword fallback) to identify promise-vs-experience gaps.
    5. Saves full Truth Gap Report in SQLite.
    6. Returns complete report object with ID.
    """
    profile = get_brand_profile_by_id(req.brand_profile_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Selected Brand Profile not found.")

    # Collect reviews
    reviews_raw: List[Dict[str, Optional[str]]] = []
    if req.feedback_records:
        reviews_raw = req.feedback_records
    elif req.feedback_text:
        reviews_raw = _parse_feedback_text_to_reviews(req.feedback_text)

    if not reviews_raw:
        raise HTTPException(status_code=422, detail="Please provide at least one consumer review to analyze.")

    # Redact personal information
    clean_reviews = redact_reviews(reviews_raw)

    # 1. Keyword Theme Detection (determines verifiable numbers)
    theme_results = analyse_reviews_keyword(clean_reviews)
    primary_theme_key = find_primary_theme(theme_results)
    primary_neg_count = theme_results[primary_theme_key].negative if primary_theme_key else 0
    primary_dates = [
        m.date for m in (theme_results[primary_theme_key].negative_excerpts if primary_theme_key else [])
    ]

    confidence = compute_confidence(
        negative_count=primary_neg_count,
        total_reviews=len(clean_reviews),
        dates=primary_dates,
    )

    severity = _calculate_severity(primary_neg_count, len(clean_reviews))

    # 2. AI Analysis (Gemini) or Keyword Engine Fallback
    ai_result = None
    if req.use_ai and is_gemini_available():
        ai_result = call_gemini(
            business_name=profile["name"],
            brand_promise=profile["promise"],
            baseline_reviews=clean_reviews,
            trial_reviews=[],
            primary_theme=primary_theme_key or "general",
            negative_count=primary_neg_count,
        )

    if not ai_result:
        # Structured keyword fallback
        excerpts = [m.text for m in (theme_results[primary_theme_key].negative_excerpts[:4] if primary_theme_key else [])]
        theme_label = theme_results[primary_theme_key].label if primary_theme_key else "General Experience"
        ai_result = {
            "possible_gap": f"Customer experiences with {theme_label.lower()} conflict with the brand promise: '{profile['promise']}'.",
            "primary_theme": primary_theme_key,
            "evidence_summary": f"{primary_neg_count} of {len(clean_reviews)} reviews report concerns regarding {theme_label.lower()}.",
            "supporting_excerpts": excerpts,
            "evidence_strength": "moderate" if primary_neg_count >= 4 else "weak",
            "experiment_title": f"Process & Quality Audit for {theme_label}",
            "experiment_action": f"Audit {theme_label.lower()} operations and institute consistent standards across shifts.",
            "experiment_reason": f"Closing the gap in {theme_label.lower()} restores customer confidence in '{profile['promise']}'.",
            "experiment_duration": "One week",
            "experiment_measurements": [f"{theme_label} negative review rate", "Overall review rating", "Repeat customer retention"],
            "experiment_limitations": ["Small review sample — may not capture all customer cohorts."],
            "ai_disclaimer": "Keyword engine active. This analysis identifies recurring patterns without proving direct causality.",
            "ai_powered": False,
        }

    # Potential impact calculation
    potential_impact = (
        f"Unresolved {primary_theme_key or 'quality'} discrepancies put customer trust at risk. "
        f"With a {round((primary_neg_count / max(1, len(clean_reviews))) * 100, 1)}% negative mention rate, "
        "repeat purchases and word-of-mouth referrals may decline."
    )

    # Relevant departments
    dep_map = {
        "freshness": ["Quality Control", "Operations", "Management"],
        "quality": ["Quality Control", "Research and Development", "Management"],
        "delivery": ["Operations", "Customer Support", "Management"],
        "packaging": ["Operations", "Quality Control", "Product Management"],
        "price": ["Marketing", "Management", "Product Management"],
        "service": ["Customer Support", "Operations", "Management"],
        "cleanliness": ["Operations", "Quality Control"],
        "availability": ["Operations", "Product Management", "Management"],
    }
    relevant_departments = dep_map.get(primary_theme_key, ["Operations", "Management", "Quality Control"])

    # Full analysis data bundle
    full_analysis_data = {
        "brand_name": profile["name"],
        "brand_promise": profile["promise"],
        "brand_description": profile.get("description", ""),
        "product_or_service": profile.get("product_or_service", ""),
        "target_audience": profile.get("target_audience", ""),
        "industry": profile.get("industry", ""),
        "review_counts": {
            "total": len(clean_reviews),
            "negative": primary_neg_count,
            "negative_rate_pct": round((primary_neg_count / max(1, len(clean_reviews))) * 100, 1),
        },
        "themes": {
            k: {
                "theme": v.theme,
                "label": v.label,
                "negative": v.negative,
                "positive": v.positive,
                "total": v.total,
                "negative_excerpts": [{"text": m.text, "date": m.date} for m in v.negative_excerpts[:4]],
            }
            for k, v in theme_results.items()
        },
        "primary_theme": primary_theme_key,
        "confidence": confidence,
        "severity": severity,
        "potential_impact": potential_impact,
        "relevant_departments": relevant_departments,
        "consumer_expectations": f"Customers expect '{profile['promise']}' consistently at all times.",
        "actual_consumer_experiences": ai_result.get("evidence_summary", ""),
        "promise_vs_experience_mismatches": ai_result.get("possible_gap", ""),
        "supporting_excerpts": ai_result.get("supporting_excerpts", []),
        "experiment_action": ai_result.get("experiment_action", ""),
        "ai_powered": ai_result.get("ai_powered", False),
        "ai_model": ai_result.get("ai_model", "Keyword Engine"),
        "privacy_notice": PRIVACY_NOTICE,
    }

    # Save to consumer_feedbacks
    feedback_record = save_consumer_feedback(
        brand_profile_id=profile["id"],
        source_type="direct_analysis",
        raw_content=json.dumps(clean_reviews, ensure_ascii=False),
        review_count=len(clean_reviews),
    )

    # Save to truth_gap_reports
    report = save_truth_gap_report(
        brand_profile_id=profile["id"],
        brand_name=profile["name"],
        brand_promise=profile["promise"],
        analysis_data=full_analysis_data,
        severity=severity,
        overall_summary=ai_result.get("possible_gap", "Truth gap detected between promise and feedback."),
        potential_impact=potential_impact,
        feedback_id=feedback_record["id"],
    )

    return report


@app.get("/api/reports")
def list_reports():
    return {"reports": get_all_truth_gap_reports()}


@app.get("/api/reports/{report_id}")
def get_report(report_id: str):
    r = get_truth_gap_report_by_id(report_id)
    if not r:
        raise HTTPException(status_code=404, detail="Report not found.")
    return r


@app.delete("/api/reports/{report_id}")
def delete_report(report_id: str):
    if not delete_truth_gap_report(report_id):
        raise HTTPException(status_code=404, detail="Report not found.")
    return {"deleted": True}


# ---------------------------------------------------------------------------
# AI Action Emails Endpoints
# ---------------------------------------------------------------------------

@app.post("/api/reports/{report_id}/generate-emails")
def generate_emails_for_report(report_id: str):
    report = get_truth_gap_report_by_id(report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")

    # Generate department-specific emails
    generated = generate_action_emails_for_report(report)

    # Save to database
    saved_emails = save_action_emails(generated)
    return {"generated": True, "count": len(saved_emails), "emails": saved_emails}


@app.get("/api/action-emails")
def list_action_emails(report_id: Optional[str] = None):
    emails = get_action_emails_by_report(report_id)
    return {"emails": emails}


@app.get("/api/action-emails/{email_id}")
def get_action_email(email_id: str):
    em = get_action_email_by_id(email_id)
    if not em:
        raise HTTPException(status_code=404, detail="Action Email not found.")
    return em


@app.patch("/api/action-emails/{email_id}")
def update_email(email_id: str, updates: EmailUpdateRequest):
    up = updates.model_dump(exclude_unset=True)
    updated = update_action_email(email_id, up)
    if not updated:
        raise HTTPException(status_code=404, detail="Action Email not found.")
    return {"updated": True, "email": updated}


@app.post("/api/action-emails/approve-all")
def approve_all_emails(report_id: Optional[str] = None):
    emails = get_action_emails_by_report(report_id)
    count = 0
    for e in emails:
        if e["status"] in ("Generated", "Edited"):
            update_action_email(e["id"], {"status": "Approved"})
            count += 1
    return {"approved_count": count}


@app.post("/api/action-emails/{email_id}/send")
def send_email_endpoint(email_id: str):
    em = get_action_email_by_id(email_id)
    if not em:
        raise HTTPException(status_code=404, detail="Email not found.")
    if em["status"] != "Approved":
        raise HTTPException(status_code=400, detail="Only approved emails can be sent. Please approve this email first.")

    update_action_email(email_id, {"status": "Sending"})

    result = send_single_email(
        to_email=em["recipient_email"],
        subject=em["subject"],
        body=em["body"],
        department=em["department"],
    )

    if result["success"]:
        from datetime import datetime, timezone
        now = datetime.now(timezone.utc).isoformat()
        update_action_email(email_id, {"status": "Sent", "sent_at": now, "error_message": None})
    else:
        update_action_email(email_id, {"status": "Failed", "error_message": result.get("error")})

    return {
        "success": result["success"],
        "demo_mode": result["demo_mode"],
        "message": result["message"],
        "email": get_action_email_by_id(email_id),
    }


@app.post("/api/action-emails/send-approved")
def send_all_approved_emails(report_id: Optional[str] = None):
    emails = get_action_emails_by_report(report_id)
    approved = [e for e in emails if e["status"] == "Approved"]
    if not approved:
        raise HTTPException(status_code=400, detail="No approved emails found ready for dispatch.")

    results = []
    from datetime import datetime, timezone

    for e in approved:
        res = send_single_email(
            to_email=e["recipient_email"],
            subject=e["subject"],
            body=e["body"],
            department=e["department"],
        )
        now = datetime.now(timezone.utc).isoformat()
        if res["success"]:
            update_action_email(e["id"], {"status": "Sent", "sent_at": now, "error_message": None})
        else:
            update_action_email(e["id"], {"status": "Failed", "error_message": res.get("error")})
        results.append({"email_id": e["id"], "department": e["department"], "result": res})

    return {"dispatched": len(results), "details": results}


@app.delete("/api/action-emails/{email_id}")
def delete_email(email_id: str):
    if not delete_action_email(email_id):
        raise HTTPException(status_code=404, detail="Email not found.")
    return {"deleted": True}


# ---------------------------------------------------------------------------
# Settings & Gmail Configuration Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/settings")
def get_settings_endpoint():
    cfg = get_gmail_config()
    return {
        "gmail": {
            "address": cfg["address"],
            "configured": cfg["configured"],
            "demo_mode": cfg["demo_mode"],
        },
        "gemini": {
            "available": is_gemini_available(),
            "has_key": bool(os.getenv("GEMINI_API_KEY")),
        },
    }


@app.post("/api/settings/gmail")
def configure_gmail(req: GmailConfigRequest):
    set_setting("gmail_address", req.address.strip())
    set_setting("gmail_app_password", req.app_password.strip())
    set_setting("gmail_demo_mode", str(req.demo_mode))
    return {
        "saved": True,
        "configured": bool(req.address and req.app_password),
        "demo_mode": req.demo_mode,
    }


@app.post("/api/settings/disconnect-gmail")
def disconnect_gmail():
    set_setting("gmail_address", "")
    set_setting("gmail_app_password", "")
    set_setting("gmail_demo_mode", "True")
    return {"disconnected": True, "demo_mode": True}


@app.post("/api/settings/toggle-demo")
def toggle_demo_mode():
    current = get_setting("gmail_demo_mode", "False")
    new_val = "False" if current.lower() == "true" else "True"
    set_setting("gmail_demo_mode", new_val)
    return {"demo_mode": new_val.lower() == "true"}


# ---------------------------------------------------------------------------
# Dashboard Statistics Endpoint
# ---------------------------------------------------------------------------

@app.get("/api/dashboard-stats")
def get_dashboard_stats():
    profiles = get_all_brand_profiles()
    reports = get_all_truth_gap_reports()
    emails = get_action_emails_by_report()

    sent_count = sum(1 for e in emails if e["status"] == "Sent")
    approved_count = sum(1 for e in emails if e["status"] == "Approved")
    critical_reports = sum(1 for r in reports if r.get("severity") in ("Critical", "High"))

    return {
        "total_brand_profiles": len(profiles),
        "total_reports": len(reports),
        "total_action_emails": len(emails),
        "emails_sent": sent_count,
        "emails_pending_approval": len(emails) - sent_count - approved_count,
        "critical_truth_gaps": critical_reports,
        "recent_profiles": profiles[:4],
        "recent_reports": reports[:5],
        "recent_emails": emails[:5],
        "gmail_config": get_gmail_config(),
    }


# ---------------------------------------------------------------------------
# Legacy Routes (Preserved for compatibility)
# ---------------------------------------------------------------------------

@app.post("/api/analyse")
def legacy_analyse_promise(req: AnalyseRequest):
    """Legacy endpoint preserved for backwards compatibility."""
    if not req.baseline_reviews:
        raise HTTPException(status_code=422, detail="At least one baseline review is required.")

    baseline_dicts = redact_reviews([r.model_dump() for r in req.baseline_reviews])
    trial_dicts = redact_reviews([r.model_dump() for r in req.trial_reviews])

    baseline_themes = analyse_reviews_keyword(baseline_dicts)
    trial_themes = analyse_reviews_keyword(trial_dicts)
    primary_theme_key = find_primary_theme(baseline_themes)

    primary_negative = baseline_themes[primary_theme_key].negative if primary_theme_key else 0
    primary_dates = [m.date for m in (baseline_themes[primary_theme_key].negative_excerpts if primary_theme_key else [])]

    confidence = compute_confidence(
        negative_count=primary_negative,
        total_reviews=len(baseline_dicts),
        dates=primary_dates,
    )

    baseline_sales_stats = calculate_sales_stats(req.baseline_sales.daily_sales) if req.baseline_sales else None
    trial_sales_stats = calculate_sales_stats(req.trial_sales.daily_sales) if req.trial_sales else None

    comparison = None
    if trial_dicts and primary_theme_key:
        trial_negative = trial_themes[primary_theme_key].negative
        comparison = calculate_comparison(
            baseline_negative=primary_negative,
            baseline_total=len(baseline_dicts),
            trial_negative=trial_negative,
            trial_total=len(trial_dicts),
        )

    ai_result = None
    if req.use_ai and is_gemini_available():
        ai_result = call_gemini(
            business_name=req.business_name,
            brand_promise=req.brand_promise,
            baseline_reviews=baseline_dicts,
            trial_reviews=trial_dicts,
            primary_theme=primary_theme_key or "unknown",
            negative_count=primary_negative,
        )

    if not ai_result:
        excerpts = [m.text for m in (baseline_themes[primary_theme_key].negative_excerpts[:5] if primary_theme_key else [])]
        ai_result = {
            "possible_gap": f"Some reviews suggest a possible issue with {primary_theme_key or 'quality'}.",
            "primary_theme": primary_theme_key,
            "evidence_summary": f"{primary_negative} reviews contain negative signals.",
            "supporting_excerpts": excerpts,
            "evidence_strength": "moderate" if primary_negative >= 5 else "weak",
            "experiment_title": f"Process Review for {primary_theme_key or 'Quality'}",
            "experiment_action": "Audit operations for 7 days.",
            "experiment_reason": "Align customer experience with brand promise.",
            "experiment_duration": "One week",
            "experiment_measurements": ["Negative review rate", "Rating", "Sales"],
            "experiment_limitations": ["Small review sample."],
            "ai_disclaimer": "Keyword fallback active.",
            "ai_powered": False,
        }

    return {
        "business_name": req.business_name,
        "brand_promise": req.brand_promise,
        "baseline_period": req.baseline_period,
        "trial_period": req.trial_period,
        "is_sample_data": req.is_sample_data,
        "review_counts": {
            "baseline_total": len(baseline_dicts),
            "trial_total": len(trial_dicts),
        },
        "themes": {
            k: {
                "theme": v.theme,
                "label": v.label,
                "negative": v.negative,
                "positive": v.positive,
                "neutral": v.neutral,
                "total": v.total,
                "negative_excerpts": [{"text": m.text, "date": m.date} for m in v.negative_excerpts[:5]],
            }
            for k, v in baseline_themes.items()
        },
        "primary_theme": primary_theme_key,
        "primary_negative_count": primary_negative,
        "confidence": confidence,
        "comparison": comparison,
        "baseline_sales": baseline_sales_stats,
        "trial_sales": trial_sales_stats,
        "analysis": ai_result,
        "privacy_notice": PRIVACY_NOTICE,
    }


@app.get("/api/history")
def list_history():
    return {"records": get_all_history()}


@app.get("/api/history/{record_id}")
def get_history(record_id: str):
    r = get_history_by_id(record_id)
    if not r:
        raise HTTPException(status_code=404, detail="Record not found.")
    return r


@app.post("/api/history")
def create_history(req: SaveHistoryRequest):
    record = save_history_record(req.model_dump())
    return {"saved": True, "record": record}


@app.patch("/api/history/{record_id}")
def update_history_ep(record_id: str, req: UpdateHistoryRequest):
    updates = {k: v for k, v in req.model_dump().items() if v is not None}
    record = update_history_record(record_id, updates)
    if not record:
        raise HTTPException(status_code=404, detail="Record not found.")
    return {"updated": True, "record": record}


@app.delete("/api/history/{record_id}")
def delete_history_ep(record_id: str):
    if not delete_history_record(record_id):
        raise HTTPException(status_code=404, detail="Record not found.")
    return {"deleted": True}
