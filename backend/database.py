"""
database.py – SQLite database persistence for Brand Truth-to-Profit Agent.
Stores:
- Brand Profiles (claims, promises, audience, products)
- Consumer Feedbacks (submitted text or uploaded CSV/TXT)
- Truth Gap Reports (AI analysis, mismatches, impact, severity)
- Action Emails (department-specific generated emails, approval, status)
- Settings (Gmail config, demo mode, etc.)
"""

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

DATA_DIR = Path(__file__).parent / "data"
DB_FILE = DATA_DIR / "brand_truth.db"


def _raw_connection() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_FILE))
    conn.row_factory = sqlite3.Row
    return conn

_initialized = False

def _get_connection() -> sqlite3.Connection:
    global _initialized
    if not _initialized:
        init_db()
        _initialized = True
    return _raw_connection()


def init_db() -> None:
    """Initialize database tables and seed default Sunrise Bakery profile."""
    conn = _raw_connection()
    cursor = conn.cursor()

    # Brand Profiles
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS brand_profiles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        promise TEXT NOT NULL,
        description TEXT,
        product_or_service TEXT,
        target_audience TEXT,
        industry TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
    )
    """)

    # Consumer Feedbacks
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS consumer_feedbacks (
        id TEXT PRIMARY KEY,
        brand_profile_id TEXT NOT NULL,
        source_type TEXT NOT NULL, -- 'pasted', 'csv_upload', 'txt_upload'
        raw_content TEXT NOT NULL,
        review_count INTEGER DEFAULT 0,
        created_at TEXT NOT NULL,
        FOREIGN KEY (brand_profile_id) REFERENCES brand_profiles (id)
    )
    """)

    # Truth Gap Reports
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS truth_gap_reports (
        id TEXT PRIMARY KEY,
        brand_profile_id TEXT NOT NULL,
        feedback_id TEXT,
        brand_name TEXT NOT NULL,
        brand_promise TEXT NOT NULL,
        analysis_data TEXT NOT NULL, -- JSON string of complete analysis
        severity TEXT NOT NULL DEFAULT 'Medium', -- 'Low', 'Medium', 'High', 'Critical'
        overall_summary TEXT,
        potential_impact TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (brand_profile_id) REFERENCES brand_profiles (id)
    )
    """)

    # Action Emails
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS action_emails (
        id TEXT PRIMARY KEY,
        report_id TEXT NOT NULL,
        department TEXT NOT NULL,
        recipient_email TEXT DEFAULT '',
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        problem_summary TEXT,
        supporting_evidence TEXT,
        recommended_action TEXT,
        expected_outcome TEXT,
        status TEXT NOT NULL DEFAULT 'Generated', -- 'Generated', 'Edited', 'Approved', 'Sending', 'Sent', 'Failed'
        sent_at TEXT,
        error_message TEXT,
        created_at TEXT NOT NULL,
        FOREIGN KEY (report_id) REFERENCES truth_gap_reports (id)
    )
    """)

    # Application Settings
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    )
    """)

    conn.commit()

    # Seed default Sunrise Bakery profile if table is empty
    cursor.execute("SELECT COUNT(*) FROM brand_profiles")
    if cursor.fetchone()[0] == 0:
        seed_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        cursor.execute("""
        INSERT INTO brand_profiles (id, name, promise, description, product_or_service, target_audience, industry, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            seed_id,
            "Sunrise Bakery",
            "Fresh bread baked every morning.",
            "Artisanal neighborhood bakery specializing in organic sourdough, baguettes, and fresh pastries.",
            "Fresh Sourdough Bread, Croissants, and Baguettes",
            "Neighborhood families, morning commuters, and artisan bread lovers",
            "Food & Beverage / Bakery",
            now,
            now
        ))
        conn.commit()

    conn.close()


# ---------------------------------------------------------------------------
# Brand Profile CRUD
# ---------------------------------------------------------------------------

def get_all_brand_profiles() -> List[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM brand_profiles ORDER BY updated_at DESC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_brand_profile_by_id(profile_id: str) -> Optional[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM brand_profiles WHERE id = ?", (profile_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def save_brand_profile(data: Dict[str, Any]) -> Dict[str, Any]:
    conn = _get_connection()
    cursor = conn.cursor()
    new_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    cursor.execute("""
    INSERT INTO brand_profiles (id, name, promise, description, product_or_service, target_audience, industry, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        new_id,
        data.get("name", "").strip(),
        data.get("promise", "").strip(),
        data.get("description", "").strip(),
        data.get("product_or_service", "").strip(),
        data.get("target_audience", "").strip(),
        data.get("industry", "").strip(),
        now,
        now,
    ))
    conn.commit()
    conn.close()
    return get_brand_profile_by_id(new_id)  # type: ignore


def update_brand_profile(profile_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    existing = get_brand_profile_by_id(profile_id)
    if not existing:
        conn.close()
        return None

    now = datetime.now(timezone.utc).isoformat()
    cursor.execute("""
    UPDATE brand_profiles
    SET name = ?, promise = ?, description = ?, product_or_service = ?, target_audience = ?, industry = ?, updated_at = ?
    WHERE id = ?
    """, (
        updates.get("name", existing["name"]).strip(),
        updates.get("promise", existing["promise"]).strip(),
        updates.get("description", existing["description"]).strip(),
        updates.get("product_or_service", existing["product_or_service"]).strip(),
        updates.get("target_audience", existing["target_audience"]).strip(),
        updates.get("industry", existing["industry"]).strip(),
        now,
        profile_id,
    ))
    conn.commit()
    conn.close()
    return get_brand_profile_by_id(profile_id)


def delete_brand_profile(profile_id: str) -> bool:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM brand_profiles WHERE id = ?", (profile_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


# ---------------------------------------------------------------------------
# Consumer Feedback CRUD
# ---------------------------------------------------------------------------

def save_consumer_feedback(brand_profile_id: str, source_type: str, raw_content: str, review_count: int) -> Dict[str, Any]:
    conn = _get_connection()
    cursor = conn.cursor()
    new_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    cursor.execute("""
    INSERT INTO consumer_feedbacks (id, brand_profile_id, source_type, raw_content, review_count, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
    """, (new_id, brand_profile_id, source_type, raw_content, review_count, now))
    conn.commit()
    conn.close()
    return {
        "id": new_id,
        "brand_profile_id": brand_profile_id,
        "source_type": source_type,
        "review_count": review_count,
        "created_at": now,
    }


# ---------------------------------------------------------------------------
# Truth Gap Reports CRUD
# ---------------------------------------------------------------------------

def save_truth_gap_report(
    brand_profile_id: str,
    brand_name: str,
    brand_promise: str,
    analysis_data: Dict[str, Any],
    severity: str = "Medium",
    overall_summary: str = "",
    potential_impact: str = "",
    feedback_id: Optional[str] = None,
) -> Dict[str, Any]:
    conn = _get_connection()
    cursor = conn.cursor()
    new_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    cursor.execute("""
    INSERT INTO truth_gap_reports (id, brand_profile_id, feedback_id, brand_name, brand_promise, analysis_data, severity, overall_summary, potential_impact, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        new_id,
        brand_profile_id,
        feedback_id,
        brand_name,
        brand_promise,
        json.dumps(analysis_data, ensure_ascii=False),
        severity,
        overall_summary,
        potential_impact,
        now,
    ))
    conn.commit()
    conn.close()
    return get_truth_gap_report_by_id(new_id)  # type: ignore


def get_all_truth_gap_reports() -> List[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM truth_gap_reports ORDER BY created_at DESC")
    rows = cursor.fetchall()
    conn.close()
    results = []
    for r in rows:
        d = dict(r)
        try:
            d["analysis_data"] = json.loads(d["analysis_data"])
        except Exception:
            pass
        results.append(d)
    return results


def get_truth_gap_report_by_id(report_id: str) -> Optional[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM truth_gap_reports WHERE id = ?", (report_id,))
    row = cursor.fetchone()
    conn.close()
    if not row:
        return None
    d = dict(row)
    try:
        d["analysis_data"] = json.loads(d["analysis_data"])
    except Exception:
        pass
    return d


def delete_truth_gap_report(report_id: str) -> bool:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM action_emails WHERE report_id = ?", (report_id,))
    cursor.execute("DELETE FROM truth_gap_reports WHERE id = ?", (report_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


# ---------------------------------------------------------------------------
# Action Emails CRUD
# ---------------------------------------------------------------------------

def save_action_emails(emails: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    now = datetime.now(timezone.utc).isoformat()
    saved = []
    for em in emails:
        new_id = em.get("id") or str(uuid.uuid4())
        cursor.execute("""
        INSERT INTO action_emails (id, report_id, department, recipient_email, subject, body, problem_summary, supporting_evidence, recommended_action, expected_outcome, status, sent_at, error_message, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            new_id,
            em.get("report_id", ""),
            em.get("department", "Management"),
            em.get("recipient_email", ""),
            em.get("subject", ""),
            em.get("body", ""),
            em.get("problem_summary", ""),
            em.get("supporting_evidence", ""),
            em.get("recommended_action", ""),
            em.get("expected_outcome", ""),
            em.get("status", "Generated"),
            em.get("sent_at"),
            em.get("error_message"),
            now,
        ))
        saved.append(new_id)
    conn.commit()
    conn.close()
    return [get_action_email_by_id(sid) for sid in saved if sid]  # type: ignore


def get_action_emails_by_report(report_id: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    if report_id:
        cursor.execute("SELECT * FROM action_emails WHERE report_id = ? ORDER BY created_at DESC", (report_id,))
    else:
        cursor.execute("SELECT * FROM action_emails ORDER BY created_at DESC")
    rows = cursor.fetchall()
    conn.close()
    return [dict(r) for r in rows]


def get_action_email_by_id(email_id: str) -> Optional[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM action_emails WHERE id = ?", (email_id,))
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def update_action_email(email_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    conn = _get_connection()
    cursor = conn.cursor()
    existing = get_action_email_by_id(email_id)
    if not existing:
        conn.close()
        return None

    cursor.execute("""
    UPDATE action_emails
    SET recipient_email = ?, subject = ?, body = ?, status = ?, sent_at = ?, error_message = ?
    WHERE id = ?
    """, (
        updates.get("recipient_email", existing["recipient_email"]),
        updates.get("subject", existing["subject"]),
        updates.get("body", existing["body"]),
        updates.get("status", existing["status"]),
        updates.get("sent_at", existing["sent_at"]),
        updates.get("error_message", existing["error_message"]),
        email_id,
    ))
    conn.commit()
    conn.close()
    return get_action_email_by_id(email_id)


def delete_action_email(email_id: str) -> bool:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM action_emails WHERE id = ?", (email_id,))
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    return deleted


# ---------------------------------------------------------------------------
# Settings CRUD
# ---------------------------------------------------------------------------

def get_setting(key: str, default: str = "") -> str:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT value FROM settings WHERE key = ?", (key,))
    row = cursor.fetchone()
    conn.close()
    return row[0] if row else default


def set_setting(key: str, value: str) -> None:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("""
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
    """, (key, value))
    conn.commit()
    conn.close()


def get_all_settings() -> Dict[str, str]:
    conn = _get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT key, value FROM settings")
    rows = cursor.fetchall()
    conn.close()
    return {r["key"]: r["value"] for r in rows}
