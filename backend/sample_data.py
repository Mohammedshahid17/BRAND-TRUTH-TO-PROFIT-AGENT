"""
sample_data.py – Preloaded illustrative sample for Sunrise Bakery.
Clearly labelled as ILLUSTRATIVE SAMPLE DATA — NOT actual business records.
"""

SAMPLE_BUSINESS_NAME = "Sunrise Bakery"
SAMPLE_PROMISE = "Fresh bread baked every morning."

# 42 baseline reviews (4-week period: 2026-10-01 to 2026-10-28)
# 8 of these contain freshness-related negative signals
SAMPLE_BASELINE_REVIEWS = [
    # Week 1 — positive
    {"date": "2026-10-01", "text": "Great bakery! The bread was fresh and warm when I picked it up."},
    {"date": "2026-10-01", "text": "Absolutely love their sourdough. Soft, fluffy, baked perfectly."},
    {"date": "2026-10-02", "text": "Friendly staff, great selection. Highly recommend the croissants."},
    {"date": "2026-10-02", "text": "Best bakery in town. Fresh bread every time I come in the morning."},
    {"date": "2026-10-03", "text": "The rolls are delicious. Perfectly baked. Will be back."},
    {"date": "2026-10-03", "text": "Service was quick and bread tasted amazing."},
    # Week 1 — negative freshness signals (2 of 8)
    {"date": "2026-10-04", "text": "Bought bread in the evening — it was quite dry and stale by then."},
    {"date": "2026-10-05", "text": "The loaf I picked up around 5pm felt like it wasn't fresh at all."},
    # Week 1 — neutral/positive mix
    {"date": "2026-10-06", "text": "Nice place. Pastries were good, bread was okay."},
    {"date": "2026-10-07", "text": "Love the whole wheat bread. Fresh and healthy."},
    # Week 2
    {"date": "2026-10-08", "text": "Morning visits are always worth it. Everything is freshly baked."},
    {"date": "2026-10-08", "text": "Staff are welcoming and helpful. Good atmosphere."},
    {"date": "2026-10-09", "text": "Rye bread was a bit dry this time. Not as fresh as usual."},  # negative
    {"date": "2026-10-09", "text": "Cinnamon rolls were outstanding. Warm right out of the oven."},
    {"date": "2026-10-10", "text": "Decent bakery. Bread is good in the morning but I never tried evening."},
    {"date": "2026-10-11", "text": "Great value for the quality. Regularly buy the sourdough loaf."},
    {"date": "2026-10-11", "text": "Excellent croissants today. Buttery and light. Very happy."},
    {"date": "2026-10-12", "text": "Went around 6pm. The bread selection was limited and what was left seemed stale."},  # negative
    {"date": "2026-10-13", "text": "Always come first thing. The bread is worth the early trip."},
    {"date": "2026-10-14", "text": "Good bakery. Pastries disappear fast so come early."},
    # Week 3
    {"date": "2026-10-15", "text": "Morning sourdough was perfect. Highly recommend."},
    {"date": "2026-10-15", "text": "Staff seem tired but food quality is still great."},
    {"date": "2026-10-16", "text": "The baguette I bought at 7pm was hard and dry. Went stale quickly."},  # negative
    {"date": "2026-10-16", "text": "Love this place. Fresh bread is their strength."},
    {"date": "2026-10-17", "text": "Bought an evening loaf and it went stale overnight. Disappointing."},  # negative
    {"date": "2026-10-18", "text": "Good range of products. Bread was average this visit."},
    {"date": "2026-10-19", "text": "The whole wheat loaf was excellent. Very fresh."},
    {"date": "2026-10-20", "text": "Reasonable prices for decent bread. Happy with my purchase."},
    {"date": "2026-10-20", "text": "The evening selection is quite limited. I prefer coming in the morning."},
    {"date": "2026-10-21", "text": "Good service. Fresh pastries are amazing."},
    # Week 4
    {"date": "2026-10-22", "text": "Had the multigrain loaf this morning. Wonderful and fresh."},
    {"date": "2026-10-22", "text": "Five-star for morning visits. Bread is baked fresh and it shows."},
    {"date": "2026-10-23", "text": "Picked up bread after work. It was dry and hard — not fresh."},  # negative
    {"date": "2026-10-23", "text": "Staff are always pleasant. Great neighbourhood bakery."},
    {"date": "2026-10-24", "text": "The rolls are always fluffy and fresh in the morning."},
    {"date": "2026-10-25", "text": "Bought the evening batch — bread wasn't fresh and tasted stale."},  # negative = 8
    {"date": "2026-10-25", "text": "Pastry selection is lovely. Really nice place."},
    {"date": "2026-10-26", "text": "Great sourdough. Soft crust, perfect taste."},
    {"date": "2026-10-27", "text": "Always a good experience when I come in the morning."},
    {"date": "2026-10-27", "text": "The bread is good value. Happy with the quality."},
    {"date": "2026-10-28", "text": "Fresh loaf this morning. Exactly what I expected. Great bakery!"},
    {"date": "2026-10-28", "text": "Very consistent quality in the mornings. Recommended."},
]

# 13 trial reviews (1-week period: 2026-11-01 to 2026-11-07)
# Only 1 freshness-related negative signal
SAMPLE_TRIAL_REVIEWS = [
    {"date": "2026-11-01", "text": "The bread was fresh and soft this morning. Really noticed the quality."},
    {"date": "2026-11-01", "text": "Morning visit as always — excellent freshly baked bread."},
    {"date": "2026-11-02", "text": "Even the afternoon bread seemed fresher than before. Good improvement."},
    {"date": "2026-11-02", "text": "Lovely croissants. Very happy with the selection."},
    {"date": "2026-11-03", "text": "Tried them on a Sunday morning. Bread was perfect and warm."},
    {"date": "2026-11-03", "text": "The sourdough was outstanding. Light and fresh."},
    {"date": "2026-11-04", "text": "Still going strong. Bread in the evening was acceptable, not as soft as morning."},  # mild negative
    {"date": "2026-11-04", "text": "Great service today. Very friendly and helpful."},
    {"date": "2026-11-05", "text": "Best croissants in the area. Fresh and buttery."},
    {"date": "2026-11-05", "text": "Staff told me they adjusted their baking schedule. It shows — very fresh!"},
    {"date": "2026-11-06", "text": "Came later in the day. The bread selection was limited but what remained was reasonably fresh."},
    {"date": "2026-11-06", "text": "Great neighbourhood bakery. Keep it up!"},
    {"date": "2026-11-07", "text": "Morning bread was perfect as always. Five stars."},
]

# Baseline daily sales (4 weeks / 28 days)
# ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS
SAMPLE_BASELINE_SALES = [
    312.50, 298.75, 341.00, 287.25, 325.00, 418.50, 395.00,  # Week 1
    305.00, 318.25, 332.00, 290.50, 315.75, 408.00, 382.50,  # Week 2
    298.25, 311.50, 328.75, 302.00, 319.25, 412.50, 388.00,  # Week 3
    307.75, 325.50, 342.00, 295.25, 318.00, 421.75, 399.50,  # Week 4
]

# Trial daily sales (1 week / 7 days)
# ESTIMATED SAMPLE SALES — NOT ACTUAL BUSINESS RECORDS
SAMPLE_TRIAL_SALES = [
    328.50, 341.25, 358.00, 319.75, 342.50, 445.00, 418.25,  # Week 5
]

SAMPLE_BASELINE_PERIOD = "2026-10-01 to 2026-10-28"
SAMPLE_TRIAL_PERIOD = "2026-11-01 to 2026-11-07"
SAMPLE_EXPERIMENT = {
    "title": "Bake a smaller evening batch for one week",
    "problem": "Some reviews suggest bread may become stale by evening, conflicting with the brand promise of fresh bread.",
    "suggested_action": "Reduce the size of afternoon baking batches so less bread sits unsold through the evening. Consider a small supplementary bake at 3pm for one trial week.",
    "reason": "Smaller batches mean less bread sits for extended periods, potentially improving freshness for evening customers.",
    "duration": "One week",
    "cost_category": "Low — no new equipment required. Minor ingredient and labour adjustment.",
    "measurements": [
        "Freshness-related negative review rate",
        "Evening customer feedback on freshness",
        "Bread waste at closing time",
        "Daily sales totals",
    ],
    "success_indicators": [
        "Reduction in freshness-related negative review rate",
        "No significant drop in daily sales",
        "Reduced bread waste",
    ],
    "limitations": [
        "Small sample of reviews — patterns may not reflect all customers.",
        "Many factors affect freshness beyond batch timing.",
        "One-week trial may not capture full variation.",
        "Sales change may be driven by factors unrelated to freshness.",
    ],
    "comparison_method": "Compare freshness-related negative review rate before and after trial period.",
    "status": "Proposed",
}
