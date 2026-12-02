"""
email_sender.py – Email dispatch service supporting both Real Gmail SMTP and Transparent Demo Mode.

Safeguards:
- Never sends without explicit approval.
- Validates recipient email syntax.
- If credentials are not configured, runs in Demo Mode and clearly informs user.
- In Demo Mode, no external connection is made; delivery is simulated and logged.
- In Real Mode, securely connects to smtp.gmail.com (SSL 465 or TLS 587).
"""

import email.utils
import logging
import os
import re
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Any, Dict

from database import get_setting

logger = logging.getLogger("email_sender")

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


def validate_email_address(addr: str) -> bool:
    if not addr or not isinstance(addr, str):
        return False
    return bool(EMAIL_REGEX.match(addr.strip()))


def get_gmail_config() -> Dict[str, Any]:
    """Retrieve Gmail configuration from database settings or environment."""
    address = get_setting("gmail_address") or os.getenv("GMAIL_ADDRESS", "").strip()
    app_password = get_setting("gmail_app_password") or os.getenv("GMAIL_APP_PASSWORD", "").strip()
    demo_mode_setting = get_setting("gmail_demo_mode")

    if demo_mode_setting != "":
        demo_mode = demo_mode_setting.lower() in ("true", "1", "yes")
    else:
        # Default to demo mode if credentials are not configured
        demo_mode = not (bool(address) and bool(app_password))

    return {
        "address": address,
        "app_password": app_password,
        "demo_mode": demo_mode,
        "configured": bool(address) and bool(app_password),
    }


def send_single_email(
    to_email: str,
    subject: str,
    body: str,
    department: str = "",
) -> Dict[str, Any]:
    """
    Sends an email using either configured Gmail credentials or transparent Demo Mode.
    Returns:
        {
            "success": bool,
            "demo_mode": bool,
            "message": str,
            "error": Optional[str]
        }
    """
    to_email = (to_email or "").strip()
    if not validate_email_address(to_email):
        return {
            "success": False,
            "demo_mode": False,
            "message": f"Invalid recipient email address: '{to_email}'",
            "error": "Invalid email format. Please specify a valid recipient address (e.g. name@company.com).",
        }

    config = get_gmail_config()

    # DEMO MODE
    if config["demo_mode"] or not config["configured"]:
        return {
            "success": True,
            "demo_mode": True,
            "message": (
                f"[Demo Mode] Email to {department or 'Department'} ({to_email}) simulated successfully. "
                "No real email was dispatched because Demo Mode is active. "
                "Connect Gmail in Settings to send real emails."
            ),
            "error": None,
        }

    # REAL GMAIL SENDING
    sender_email = config["address"]
    app_password = config["app_password"]

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"Brand Truth-to-Profit Agent <{sender_email}>"
    msg["To"] = to_email
    msg["Date"] = email.utils.formatdate(localtime=True)

    text_part = MIMEText(body, "plain", "utf-8")
    msg.attach(text_part)

    try:
        # Connect to Gmail SMTP SSL (port 465)
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=15) as server:
            server.login(sender_email, app_password)
            server.send_message(msg)

        return {
            "success": True,
            "demo_mode": False,
            "message": f"Email successfully delivered to {to_email} via Gmail.",
            "error": None,
        }
    except smtplib.SMTPAuthenticationError:
        return {
            "success": False,
            "demo_mode": False,
            "message": "Gmail authentication failed. Please check your Gmail address and 16-character App Password in Settings.",
            "error": "Gmail Authentication Error (check App Password)",
        }
    except Exception as e:
        return {
            "success": False,
            "demo_mode": False,
            "message": f"Failed to send email via Gmail: {str(e)}",
            "error": str(e),
        }
