"""
gemini_client.py – Gemini API integration with structured JSON output.
Uses google.genai with fallback to google.generativeai and keyword engine.
"""

import json
import os
import re
import warnings
from typing import Optional

try:
    from google import genai
    GENAI_NEW_AVAILABLE = True
except ImportError:
    GENAI_NEW_AVAILABLE = False

GENAI_LEGACY_AVAILABLE = False
if not GENAI_NEW_AVAILABLE:
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            import google.generativeai as genai_legacy
        GENAI_LEGACY_AVAILABLE = True
    except ImportError:
        pass


def _get_api_key() -> Optional[str]:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    return key if key else None


def is_gemini_available() -> bool:
    return (GENAI_NEW_AVAILABLE or GENAI_LEGACY_AVAILABLE) and bool(_get_api_key())


ANALYSIS_PROMPT_TEMPLATE = """
You are a business analysis assistant for small business owners.

You will be given:
1. A brand promise
2. A set of baseline customer reviews
3. A set of trial customer reviews (optional)

Your task is to:
1. Identify possible trust gaps between the brand promise and what reviews reveal.
2. Detect recurring negative themes relevant to the promise.
3. Identify supporting evidence (actual review excerpts — do NOT invent or paraphrase).
4. Assess the evidence strength honestly.
5. Recommend ONE affordable, practical experiment.
6. Explain what to measure and what limitations exist.

RULES — VERY IMPORTANT:
- Only use review text that was provided. Do not invent quotes.
- Do not invent dates, counts, or sales data.
- Do not claim causal relationships.
- Use the exact review counts provided in the context.
- Acknowledge uncertainty clearly.
- Output valid JSON only. No markdown fences. No commentary outside JSON.

CONTEXT:
Business: {business_name}
Brand Promise: "{brand_promise}"
Total Baseline Reviews: {baseline_count}
Total Trial Reviews: {trial_count}
Primary Theme from Keyword Analysis: {primary_theme}
Negative Keyword Mentions (Baseline): {negative_count}

BASELINE REVIEWS (paste as provided):
{baseline_reviews}

TRIAL REVIEWS (paste as provided):
{trial_reviews}

Respond with this exact JSON structure:
{{
  "possible_gap": "One sentence describing the possible trust gap",
  "primary_theme": "freshness|quality|delivery|packaging|price|service|cleanliness|availability",
  "evidence_summary": "2-3 sentence summary of the evidence",
  "supporting_excerpts": ["exact quote 1 from reviews", "exact quote 2 from reviews"],
  "evidence_strength": "weak|moderate|strong",
  "experiment_title": "Short title for the experiment",
  "experiment_action": "What the business should do",
  "experiment_reason": "Why this experiment addresses the gap",
  "experiment_duration": "Suggested duration",
  "experiment_measurements": ["measurement 1", "measurement 2"],
  "experiment_limitations": ["limitation 1", "limitation 2"],
  "ai_disclaimer": "This analysis is based only on the reviews provided. It does not confirm cause and effect."
}}
"""


def _extract_json(text: str) -> Optional[dict]:
    """Extract JSON from model response, handling markdown code blocks."""
    text = re.sub(r"```(?:json)?", "", text).strip().rstrip("`").strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", text)
        if match:
            try:
                return json.loads(match.group())
            except json.JSONDecodeError:
                pass
    return None


def _validate_gemini_response(data: dict) -> bool:
    required = [
        "possible_gap", "primary_theme", "evidence_summary",
        "supporting_excerpts", "evidence_strength",
        "experiment_title", "experiment_action",
    ]
    return all(k in data for k in required)


def call_gemini(
    business_name: str,
    brand_promise: str,
    baseline_reviews: list[dict],
    trial_reviews: list[dict],
    primary_theme: str,
    negative_count: int,
) -> Optional[dict]:
    """Call Gemini API and return parsed JSON. Returns None on failure."""
    if not is_gemini_available():
        return None

    api_key = _get_api_key()

    def fmt_reviews(reviews: list[dict]) -> str:
        lines = []
        for r in reviews:
            date_part = f"{r['date']} | " if r.get("date") else ""
            lines.append(f"- {date_part}{r['text']}")
        return "\n".join(lines) if lines else "(none)"

    prompt = ANALYSIS_PROMPT_TEMPLATE.format(
        business_name=business_name,
        brand_promise=brand_promise,
        baseline_count=len(baseline_reviews),
        trial_count=len(trial_reviews),
        primary_theme=primary_theme,
        negative_count=negative_count,
        baseline_reviews=fmt_reviews(baseline_reviews),
        trial_reviews=fmt_reviews(trial_reviews),
    )

    # 1. Try google.genai SDK
    if GENAI_NEW_AVAILABLE:
        try:
            client = genai.Client(api_key=api_key)
            for model_name in ["gemini-3.1-flash-lite", "gemini-3.5-flash"]:
                try:
                    response = client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                    )
                    raw = response.text or ""
                    data = _extract_json(raw)
                    if data and _validate_gemini_response(data):
                        data["ai_powered"] = True
                        data["ai_model"] = model_name
                        return data
                except Exception as model_err:
                    print(f"GenAI model {model_name} error: {model_err}")
                    continue
        except Exception as e:
            print(f"GenAI client error: {e}")

    # 2. Try legacy google.generativeai SDK
    if GENAI_LEGACY_AVAILABLE:
        try:
            genai_legacy.configure(api_key=api_key)
            for model_name in ["gemini-1.5-flash", "gemini-2.0-flash", "gemini-2.5-flash"]:
                try:
                    model = genai_legacy.GenerativeModel(model_name)
                    response = model.generate_content(prompt)
                    raw = response.text or ""
                    data = _extract_json(raw)
                    if data and _validate_gemini_response(data):
                        data["ai_powered"] = True
                        data["ai_model"] = model_name
                        return data
                except Exception:
                    continue
        except Exception as e:
            print(f"Legacy Gemini error: {e}")

    return None
