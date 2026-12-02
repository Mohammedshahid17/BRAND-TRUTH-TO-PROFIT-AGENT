"""
tests/test_analysis.py – Backend unit tests.
"""

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from analysis import (
    analyse_reviews_keyword,
    calculate_comparison,
    calculate_sales_stats,
    compute_confidence,
    find_primary_theme,
)
from privacy import redact_text, redact_reviews
from storage import save_history_record, get_history_by_id, delete_history_record, _load_history


# ---------------------------------------------------------------------------
# Theme detection
# ---------------------------------------------------------------------------

class TestThemeDetection:
    def test_negative_freshness_detected(self):
        reviews = [{"text": "The bread was stale when I bought it in the evening.", "date": "2026-10-01"}]
        results = analyse_reviews_keyword(reviews)
        assert results["freshness"].negative == 1

    def test_positive_freshness_not_counted_as_negative(self):
        reviews = [{"text": "The bread was fresh and delicious.", "date": "2026-10-01"}]
        results = analyse_reviews_keyword(reviews)
        assert results["freshness"].negative == 0
        assert results["freshness"].positive == 1

    def test_negated_negative_treated_as_positive(self):
        """'bread was not stale' should NOT be counted as negative."""
        reviews = [{"text": "The bread was not stale at all, it was perfect.", "date": "2026-10-01"}]
        results = analyse_reviews_keyword(reviews)
        assert results["freshness"].negative == 0

    def test_explicit_negative_freshness(self):
        reviews = [{"text": "Bread wasn't fresh. Very disappointing.", "date": "2026-10-02"}]
        results = analyse_reviews_keyword(reviews)
        assert results["freshness"].negative >= 1

    def test_negative_service(self):
        reviews = [{"text": "The staff were rude and completely unhelpful.", "date": "2026-10-01"}]
        results = analyse_reviews_keyword(reviews)
        assert results["service"].negative == 1

    def test_negative_price(self):
        reviews = [{"text": "Way too expensive for what you get. Overpriced.", "date": "2026-10-01"}]
        results = analyse_reviews_keyword(reviews)
        assert results["price"].negative == 1

    def test_positive_review_no_negative_counts(self):
        reviews = [{"text": "Amazing bakery! Fresh bread, friendly staff, great value.", "date": "2026-10-01"}]
        results = analyse_reviews_keyword(reviews)
        total_negative = sum(r.negative for r in results.values())
        assert total_negative == 0

    def test_multiple_reviews_counts(self):
        reviews = [
            {"text": "Stale bread.", "date": "2026-10-01"},
            {"text": "Stale bread again.", "date": "2026-10-02"},
            {"text": "Fresh bread today!", "date": "2026-10-03"},
        ]
        results = analyse_reviews_keyword(reviews)
        assert results["freshness"].negative == 2
        assert results["freshness"].positive == 1

    def test_no_reviews_returns_zeros(self):
        results = analyse_reviews_keyword([])
        for theme in results.values():
            assert theme.negative == 0
            assert theme.positive == 0


# ---------------------------------------------------------------------------
# Confidence scoring
# ---------------------------------------------------------------------------

class TestConfidence:
    def test_low_confidence_few_mentions(self):
        result = compute_confidence(2, 15, [])
        assert result["level"] == "LOW"

    def test_low_confidence_few_reviews(self):
        result = compute_confidence(5, 8, [])
        assert result["level"] == "LOW"

    def test_medium_confidence(self):
        result = compute_confidence(4, 20, ["2026-10-01", "2026-10-05"])
        assert result["level"] == "MEDIUM"

    def test_higher_confidence(self):
        dates = [
            "2026-10-01", "2026-10-05", "2026-10-09",
            "2026-10-13", "2026-10-17", "2026-10-21",
            "2026-10-25", "2026-10-28",
        ]
        result = compute_confidence(8, 42, dates)
        assert result["level"] == "HIGHER"

    def test_zero_reviews_low(self):
        result = compute_confidence(0, 0, [])
        assert result["level"] == "LOW"

    def test_higher_requires_adequate_volume(self):
        # 8 mentions but only 10 reviews — not enough for HIGHER
        result = compute_confidence(8, 10, ["2026-10-01", "2026-10-14"])
        # Should be MEDIUM or LOW, not HIGHER (10 < 20 required)
        assert result["level"] in ("LOW", "MEDIUM")


# ---------------------------------------------------------------------------
# Comparison calculations
# ---------------------------------------------------------------------------

class TestComparison:
    def test_sample_bakery_rates(self):
        result = calculate_comparison(8, 42, 1, 13)
        assert result["baseline_rate_pct"] == pytest.approx(19.0, abs=0.2)
        assert result["trial_rate_pct"] == pytest.approx(7.7, abs=0.2)
        assert result["direction"] == "improved"

    def test_zero_baseline_total(self):
        result = calculate_comparison(0, 0, 0, 5)
        assert result["baseline_rate"] == 0.0

    def test_zero_trial_total(self):
        result = calculate_comparison(3, 10, 0, 0)
        assert result["trial_rate"] == 0.0

    def test_worsened_direction(self):
        result = calculate_comparison(2, 20, 5, 20)
        assert result["direction"] == "worsened"

    def test_unchanged_direction(self):
        result = calculate_comparison(0, 10, 0, 5)
        assert result["direction"] == "unchanged"

    def test_percentage_point_calculation(self):
        result = calculate_comparison(4, 20, 2, 20)
        assert result["pp_change_display"] == pytest.approx(-10.0, abs=0.1)


# ---------------------------------------------------------------------------
# Sales statistics
# ---------------------------------------------------------------------------

class TestSalesStats:
    def test_empty_sales(self):
        result = calculate_sales_stats([])
        assert result["total"] == 0
        assert result["daily_average"] == 0

    def test_basic_calculation(self):
        result = calculate_sales_stats([100.0, 200.0, 300.0])
        assert result["total"] == 600.0
        assert result["daily_average"] == 200.0
        assert result["days"] == 3


# ---------------------------------------------------------------------------
# Privacy redaction
# ---------------------------------------------------------------------------

class TestPrivacy:
    def test_email_redaction(self):
        text = "Contact me at john.doe@example.com for more."
        assert "[EMAIL REDACTED]" in redact_text(text)
        assert "john.doe@example.com" not in redact_text(text)

    def test_phone_redaction(self):
        text = "Call us at +44 7911 123456 anytime."
        result = redact_text(text)
        assert "+44 7911 123456" not in result

    def test_no_personal_data_unchanged_core(self):
        text = "The bread was stale and dry."
        # Core content preserved
        assert "bread" in redact_text(text)

    def test_redact_reviews_list(self):
        reviews = [
            {"text": "Email test@domain.com for queries.", "date": "2026-10-01"},
            {"text": "Great bread!", "date": "2026-10-02"},
        ]
        result = redact_reviews(reviews)
        assert "[EMAIL REDACTED]" in result[0]["text"]
        assert "Great bread!" in result[1]["text"]


# ---------------------------------------------------------------------------
# Storage
# ---------------------------------------------------------------------------

class TestStorage:
    def test_save_and_retrieve(self, tmp_path, monkeypatch):
        import storage
        monkeypatch.setattr(storage, "HISTORY_FILE", tmp_path / "history.json")
        monkeypatch.setattr(storage, "DATA_DIR", tmp_path)

        record = save_history_record({"business_name": "Test Bakery", "brand_promise": "Fresh daily"})
        assert "id" in record
        retrieved = get_history_by_id(record["id"])
        assert retrieved is not None
        assert retrieved["business_name"] == "Test Bakery"

    def test_delete_record(self, tmp_path, monkeypatch):
        import storage
        monkeypatch.setattr(storage, "HISTORY_FILE", tmp_path / "history.json")
        monkeypatch.setattr(storage, "DATA_DIR", tmp_path)

        record = save_history_record({"business_name": "Test"})
        deleted = delete_history_record(record["id"])
        assert deleted is True
        assert get_history_by_id(record["id"]) is None

    def test_corrupted_file_returns_empty(self, tmp_path, monkeypatch):
        import storage
        corrupt_file = tmp_path / "history.json"
        corrupt_file.write_text("not valid json {{{{")
        monkeypatch.setattr(storage, "HISTORY_FILE", corrupt_file)
        result = storage._load_history()
        assert result == []

    def test_delete_nonexistent_returns_false(self, tmp_path, monkeypatch):
        import storage
        monkeypatch.setattr(storage, "HISTORY_FILE", tmp_path / "history.json")
        monkeypatch.setattr(storage, "DATA_DIR", tmp_path)
        assert delete_history_record("nonexistent-id") is False


# ---------------------------------------------------------------------------
# API validation helpers
# ---------------------------------------------------------------------------

class TestFindPrimaryTheme:
    def test_finds_theme_with_most_negatives(self):
        reviews = [
            {"text": "Stale bread.", "date": "2026-10-01"},
            {"text": "Stale again.", "date": "2026-10-02"},
            {"text": "Expensive.", "date": "2026-10-03"},
        ]
        results = analyse_reviews_keyword(reviews)
        primary = find_primary_theme(results)
        assert primary == "freshness"

    def test_no_negatives_returns_none_or_first(self):
        reviews = [{"text": "Great bakery! Fresh bread, friendly staff.", "date": "2026-10-01"}]
        results = analyse_reviews_keyword(reviews)
        primary = find_primary_theme(results)
        # All zero — could be None
        assert primary is None or isinstance(primary, str)
