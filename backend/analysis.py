"""
analysis.py – Keyword-based theme detection and confidence engine.
Handles sentiment detection with simple negation awareness.
"""

import re
from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional

# ---------------------------------------------------------------------------
# Theme definitions
# ---------------------------------------------------------------------------

THEMES: dict[str, dict] = {
    "freshness": {
        "label": "Freshness",
        "negative_keywords": [
            "stale", "dry", "not fresh", "wasn't fresh", "hard bread",
            "old bread", "day-old", "not baked today", "dried out",
            "crusty", "going stale", "went stale", "getting stale",
            "not as fresh", "less fresh", "doesn't taste fresh",
        ],
        "positive_keywords": [
            "fresh", "freshly baked", "warm", "soft", "moist",
            "baked this morning", "right out of the oven", "delicious",
            "fluffy", "light and airy",
        ],
    },
    "quality": {
        "label": "Quality",
        "negative_keywords": [
            "poor quality", "bad taste", "tasteless", "bland", "undercooked",
            "overcooked", "burnt", "raw", "disappointing", "mediocre",
            "not good", "not great", "not impressed", "low quality",
            "worse than before", "quality dropped", "quality has gone down",
        ],
        "positive_keywords": [
            "great quality", "excellent", "wonderful", "amazing", "superb",
            "best in town", "highly recommend", "top quality", "love it",
            "so good",
        ],
    },
    "delivery": {
        "label": "Delivery",
        "negative_keywords": [
            "late delivery", "delayed", "never arrived", "wrong order",
            "missing items", "not delivered", "delivery issue", "took too long",
        ],
        "positive_keywords": [
            "on time", "quick delivery", "fast delivery", "arrived early",
            "prompt delivery",
        ],
    },
    "packaging": {
        "label": "Packaging",
        "negative_keywords": [
            "bad packaging", "poor packaging", "damaged packaging",
            "crushed", "squished", "fell apart", "fell out of bag",
            "leaking", "broken", "came apart",
        ],
        "positive_keywords": [
            "great packaging", "well packaged", "neatly wrapped",
            "beautiful box", "lovely packaging",
        ],
    },
    "price": {
        "label": "Price",
        "negative_keywords": [
            "too expensive", "overpriced", "not worth the price",
            "pricey", "costly", "expensive for", "not worth it",
            "poor value", "bad value", "rip off", "ripoff",
        ],
        "positive_keywords": [
            "affordable", "great value", "good price", "worth it",
            "reasonably priced", "great deal", "inexpensive",
        ],
    },
    "service": {
        "label": "Service",
        "negative_keywords": [
            "rude staff", "unfriendly", "slow service", "ignored",
            "poor service", "bad service", "unhelpful", "dismissive",
            "not helpful", "terrible service", "awful service",
        ],
        "positive_keywords": [
            "friendly staff", "helpful", "great service", "excellent service",
            "kind", "polite", "welcoming", "attentive",
        ],
    },
    "cleanliness": {
        "label": "Cleanliness",
        "negative_keywords": [
            "dirty", "unclean", "filthy", "messy", "unhygienic",
            "not clean", "looked dirty", "dusty", "grimy",
        ],
        "positive_keywords": [
            "clean", "spotless", "tidy", "well maintained", "hygienic",
        ],
    },
    "availability": {
        "label": "Availability",
        "negative_keywords": [
            "out of stock", "sold out", "not available", "ran out",
            "couldn't get", "nothing left", "empty shelves",
        ],
        "positive_keywords": [
            "always available", "in stock", "great selection",
            "plenty of choice", "well stocked",
        ],
    },
}

NEGATION_WORDS = {"not", "no", "never", "wasn't", "isn't", "weren't",
                  "doesn't", "don't", "didn't", "hardly", "barely", "without"}


def _normalise(text: str) -> str:
    return text.lower().strip()


def _has_negation_before(text: str, keyword_start: int, window: int = 5) -> bool:
    """Check if a negation word appears within `window` words before keyword."""
    prefix = text[:keyword_start]
    words = prefix.split()
    nearby = words[-window:] if len(words) >= window else words
    return any(w.rstrip(",.!?;:") in NEGATION_WORDS for w in nearby)


@dataclass
class ReviewMention:
    text: str
    date: Optional[str] = None
    sentiment: str = "neutral"  # positive | negative | neutral


@dataclass
class ThemeResult:
    theme: str
    label: str
    negative: int = 0
    positive: int = 0
    neutral: int = 0
    total: int = 0
    negative_excerpts: list[ReviewMention] = field(default_factory=list)
    positive_excerpts: list[ReviewMention] = field(default_factory=list)


def _classify_review(norm_text: str, theme_key: str) -> str:
    """Return 'negative', 'positive', or 'neutral' for a review and theme."""
    theme = THEMES[theme_key]

    for kw in theme["negative_keywords"]:
        idx = norm_text.find(kw)
        if idx != -1:
            # Check for negation that could flip the meaning
            # e.g. "bread was not stale" → not negative
            if _has_negation_before(norm_text, idx):
                # Negated negative → positive signal
                return "positive"
            return "negative"

    for kw in theme["positive_keywords"]:
        idx = norm_text.find(kw)
        if idx != -1:
            if _has_negation_before(norm_text, idx):
                return "negative"
            return "positive"

    return "neutral"


def analyse_reviews_keyword(reviews: list[dict]) -> dict[str, ThemeResult]:
    """
    Classify all reviews by theme using the keyword engine.
    reviews: list of {"text": str, "date": str|None}
    Returns dict of theme_key -> ThemeResult.
    """
    results: dict[str, ThemeResult] = {}
    for theme_key, theme_def in THEMES.items():
        results[theme_key] = ThemeResult(theme=theme_key, label=theme_def["label"])

    for review in reviews:
        raw_text = review.get("text", "")
        date = review.get("date")
        norm = _normalise(raw_text)

        for theme_key, result in results.items():
            sentiment = _classify_review(norm, theme_key)
            if sentiment != "neutral":
                result.total += 1
                mention = ReviewMention(text=raw_text[:200], date=date, sentiment=sentiment)
                if sentiment == "negative":
                    result.negative += 1
                    result.negative_excerpts.append(mention)
                else:
                    result.positive += 1
                    result.positive_excerpts.append(mention)

    return results


# ---------------------------------------------------------------------------
# Confidence scoring
# ---------------------------------------------------------------------------

def compute_confidence(
    negative_count: int,
    total_reviews: int,
    dates: list[Optional[str]],
) -> dict:
    """
    Returns {"level": "LOW"|"MEDIUM"|"HIGHER", "reason": str}
    """
    if total_reviews < 10 or negative_count < 3:
        return {
            "level": "LOW",
            "reason": (
                f"Only {negative_count} mention(s) across {total_reviews} review(s). "
                "More data is needed before drawing conclusions."
            ),
        }

    # Check date spread: count unique weeks
    parsed_dates = []
    for d in dates:
        if d:
            try:
                parsed_dates.append(datetime.fromisoformat(d))
            except ValueError:
                pass

    unique_weeks: set[tuple[int, int]] = set()
    for dt in parsed_dates:
        iso = dt.isocalendar()
        unique_weeks.add((iso[0], iso[1]))

    if negative_count >= 8 and total_reviews >= 20 and len(unique_weeks) >= 2:
        return {
            "level": "HIGHER",
            "reason": (
                f"{negative_count} mentions across {total_reviews} review(s) "
                f"spanning {len(unique_weeks)} week(s). "
                "This is a recurring pattern. It does not confirm the cause."
            ),
        }

    if negative_count >= 3:
        spread = f"across {len(unique_weeks)} week(s)" if unique_weeks else "in the dataset"
        return {
            "level": "MEDIUM",
            "reason": (
                f"{negative_count} mention(s) {spread}. "
                "Some evidence of a pattern, but more reviews would strengthen this."
            ),
        }

    return {
        "level": "LOW",
        "reason": f"Only {negative_count} mention(s). Weak signal.",
    }


# ---------------------------------------------------------------------------
# Comparison calculations
# ---------------------------------------------------------------------------

def calculate_comparison(
    baseline_negative: int,
    baseline_total: int,
    trial_negative: int,
    trial_total: int,
) -> dict:
    """Calculate before/after rates and change. Never hardcode."""
    def safe_rate(n: int, total: int) -> float:
        return round(n / total, 4) if total > 0 else 0.0

    baseline_rate = safe_rate(baseline_negative, baseline_total)
    trial_rate = safe_rate(trial_negative, trial_total)
    pp_change = round(trial_rate - baseline_rate, 4)
    relative_change = None
    if baseline_rate > 0:
        relative_change = round((trial_rate - baseline_rate) / baseline_rate, 4)

    return {
        "baseline_negative": baseline_negative,
        "baseline_total": baseline_total,
        "baseline_rate": baseline_rate,
        "baseline_rate_pct": round(baseline_rate * 100, 1),
        "trial_negative": trial_negative,
        "trial_total": trial_total,
        "trial_rate": trial_rate,
        "trial_rate_pct": round(trial_rate * 100, 1),
        "pp_change": pp_change,
        "pp_change_display": round(pp_change * 100, 1),
        "relative_change": relative_change,
        "relative_change_pct": round(relative_change * 100, 1) if relative_change is not None else None,
        "direction": "improved" if pp_change < 0 else ("worsened" if pp_change > 0 else "unchanged"),
    }


def calculate_sales_stats(daily_sales: list[float]) -> dict:
    if not daily_sales:
        return {"total": 0, "daily_average": 0, "days": 0}
    total = sum(daily_sales)
    avg = total / len(daily_sales)
    return {
        "total": round(total, 2),
        "daily_average": round(avg, 2),
        "days": len(daily_sales),
    }


def find_primary_theme(theme_results: dict[str, ThemeResult]) -> Optional[str]:
    """Return the theme with the highest negative mention count."""
    best = None
    best_count = 0
    for key, result in theme_results.items():
        if result.negative > best_count:
            best_count = result.negative
            best = key
    return best
