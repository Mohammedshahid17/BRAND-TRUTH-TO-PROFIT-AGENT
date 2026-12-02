"""
test_upgrades.py – Unit tests for upgraded database, email generator, and email sender.
"""

import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

import database
from email_generator import generate_action_emails_for_report
from email_sender import get_gmail_config, send_single_email, validate_email_address


class TestDatabase:
    def setup_method(self):
        # Use temporary SQLite database
        self.temp_dir = tempfile.TemporaryDirectory()
        database.DATA_DIR = Path(self.temp_dir.name)
        database.DB_FILE = database.DATA_DIR / "test_brand_truth.db"
        database._initialized = False
        database.init_db()

    def teardown_method(self):
        self.temp_dir.cleanup()
        database._initialized = False

    def test_default_profile_seeded(self):
        profiles = database.get_all_brand_profiles()
        assert len(profiles) >= 1
        assert profiles[0]["name"] == "Sunrise Bakery"
        assert "Fresh bread" in profiles[0]["promise"]

    def test_create_and_update_brand_profile(self):
        p = database.save_brand_profile({
            "name": "EcoClean",
            "promise": "100% biodegradable packaging",
            "description": "Zero waste cleaning supplies",
            "product_or_service": "Detergents",
            "target_audience": "Eco-conscious homeowners",
            "industry": "Consumer Goods",
        })
        assert p["name"] == "EcoClean"

        updated = database.update_brand_profile(p["id"], {"promise": "Zero plastic waste guaranteed"})
        assert updated["promise"] == "Zero plastic waste guaranteed"

        fetched = database.get_brand_profile_by_id(p["id"])
        assert fetched["promise"] == "Zero plastic waste guaranteed"

    def test_save_and_retrieve_report(self):
        profiles = database.get_all_brand_profiles()
        pid = profiles[0]["id"]
        report = database.save_truth_gap_report(
            brand_profile_id=pid,
            brand_name=profiles[0]["name"],
            brand_promise=profiles[0]["promise"],
            analysis_data={"possible_gap": "Evening bread is dry", "supporting_excerpts": ["stale bread"]},
            severity="High",
            overall_summary="Evening freshness gap",
            potential_impact="Loss of evening customers",
        )
        assert report["id"] is not None
        assert report["severity"] == "High"

        all_reports = database.get_all_truth_gap_reports()
        assert len(all_reports) == 1
        assert all_reports[0]["brand_name"] == "Sunrise Bakery"


class TestEmailSender:
    def setup_method(self):
        database.init_db()

    def test_email_validation(self):
        assert validate_email_address("test@company.com") is True
        assert validate_email_address("invalid-email") is False
        assert validate_email_address("") is False

    def test_demo_mode_simulation(self):
        # By default without credentials, runs in Demo Mode
        res = send_single_email("quality@sunrisebakery.com", "Test Subject", "Test Body", "Quality Control")
        assert res["success"] is True
        assert res["demo_mode"] is True
        assert "Demo Mode" in res["message"]


class TestEmailGenerator:
    def test_fallback_generates_relevant_departments(self):
        sample_report = {
            "id": "rep-123",
            "brand_name": "Sunrise Bakery",
            "brand_promise": "Fresh bread baked every morning.",
            "overall_summary": "Bread is dry by 5pm.",
            "severity": "High",
            "potential_impact": "Customer churn in evening hours",
            "analysis_data": {
                "possible_gap": "Bread stale in evening hours",
                "supporting_excerpts": ["bread was dry at 5pm", "stale by evening"],
                "experiment_action": "Bake smaller afternoon batches",
            },
        }

        emails = generate_action_emails_for_report(sample_report)
        assert len(emails) >= 2
        departments = [e["department"] for e in emails]
        assert "Quality Control" in departments or "Operations" in departments
        for em in emails:
            assert "subject" in em
            assert "body" in em
            assert "report_id" in em
            assert em["report_id"] == "rep-123"
