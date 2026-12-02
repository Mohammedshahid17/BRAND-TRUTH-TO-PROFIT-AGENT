"""Quick inline test runner (no pytest required)."""
import sys
sys.path.insert(0, '.')

from analysis import analyse_reviews_keyword, calculate_comparison, compute_confidence, find_primary_theme, calculate_sales_stats
from privacy import redact_text, redact_reviews

passed = 0
failed = 0

def ok(name):
    global passed
    passed += 1
    print(f"  PASS: {name}")

def fail(name, reason):
    global failed
    failed += 1
    print(f"  FAIL: {name} — {reason}")

# Test 1: negative freshness
r = [{"text": "The bread was stale when I bought it in the evening.", "date": "2026-10-01"}]
res = analyse_reviews_keyword(r)
if res["freshness"].negative == 1:
    ok("negative freshness detected")
else:
    fail("negative freshness", f"got {res['freshness'].negative}")

# Test 2: positive not counted as negative
r2 = [{"text": "The bread was fresh and delicious.", "date": "2026-10-01"}]
res2 = analyse_reviews_keyword(r2)
if res2["freshness"].negative == 0 and res2["freshness"].positive >= 1:
    ok("positive freshness not counted negative")
else:
    fail("positive freshness", f"neg={res2['freshness'].negative}, pos={res2['freshness'].positive}")

# Test 3: negated negative
r3 = [{"text": "The bread was not stale at all, it was perfect.", "date": "2026-10-01"}]
res3 = analyse_reviews_keyword(r3)
if res3["freshness"].negative == 0:
    ok("negated negative not counted")
else:
    fail("negated negative", f"neg={res3['freshness'].negative}")

# Test 4: comparison — sample bakery rates
comp = calculate_comparison(8, 42, 1, 13)
bl = round(8/42*100, 1)
tr = round(1/13*100, 1)
if abs(comp["baseline_rate_pct"] - bl) < 0.5 and abs(comp["trial_rate_pct"] - tr) < 0.5 and comp["direction"] == "improved":
    ok(f"comparison correct {comp['baseline_rate_pct']}% vs {comp['trial_rate_pct']}% → improved")
else:
    fail("comparison", f"{comp}")

# Test 5: confidence HIGHER
dates = ["2026-10-01","2026-10-05","2026-10-09","2026-10-13","2026-10-17","2026-10-21","2026-10-25","2026-10-28"]
conf = compute_confidence(8, 42, dates)
if conf["level"] == "HIGHER":
    ok("confidence HIGHER for 8/42 with spread")
else:
    fail("confidence HIGHER", f"got {conf['level']}: {conf['reason']}")

# Test 6: confidence LOW
conf2 = compute_confidence(2, 15, [])
if conf2["level"] == "LOW":
    ok("confidence LOW for 2 mentions")
else:
    fail("confidence LOW", f"got {conf2['level']}")

# Test 7: zero division safety
comp2 = calculate_comparison(0, 0, 0, 5)
if comp2["baseline_rate"] == 0.0:
    ok("zero division safe in comparison")
else:
    fail("zero division", f"got {comp2}")

# Test 8: sales stats
stats = calculate_sales_stats([100.0, 200.0, 300.0])
if stats["total"] == 600.0 and stats["daily_average"] == 200.0:
    ok("sales stats correct")
else:
    fail("sales stats", f"got {stats}")

# Test 9: empty sales
stats2 = calculate_sales_stats([])
if stats2["total"] == 0 and stats2["daily_average"] == 0:
    ok("empty sales safe")
else:
    fail("empty sales", f"got {stats2}")

# Test 10: find primary theme
r10 = [
    {"text": "Stale bread.", "date": "2026-10-01"},
    {"text": "Stale again.", "date": "2026-10-02"},
    {"text": "Expensive.", "date": "2026-10-03"},
]
res10 = analyse_reviews_keyword(r10)
primary = find_primary_theme(res10)
if primary == "freshness":
    ok("primary theme is freshness")
else:
    fail("primary theme", f"got {primary}")

# Test 11: email redaction
text = "Contact me at john.doe@example.com for more."
redacted = redact_text(text)
if "[EMAIL REDACTED]" in redacted and "john.doe@example.com" not in redacted:
    ok("email redaction works")
else:
    fail("email redaction", f"got: {redacted}")

# Test 12: positive review – no negatives
r12 = [{"text": "Amazing bakery! Fresh bread, friendly staff, great value.", "date": "2026-10-01"}]
res12 = analyse_reviews_keyword(r12)
total_neg = sum(r.negative for r in res12.values())
if total_neg == 0:
    ok("purely positive review has no negatives")
else:
    fail("purely positive review", f"total_neg={total_neg}")

# Test 13: worsened direction
comp3 = calculate_comparison(2, 20, 5, 20)
if comp3["direction"] == "worsened":
    ok("worsened direction detected")
else:
    fail("worsened direction", f"got {comp3['direction']}")

# Test 14: percentage point calculation
comp4 = calculate_comparison(4, 20, 2, 20)
if abs(comp4["pp_change_display"] - (-10.0)) < 0.2:
    ok(f"pp change correct: {comp4['pp_change_display']}")
else:
    fail("pp change", f"got {comp4['pp_change_display']}")

# Test 15: privacy redact_reviews list
reviews_priv = [
    {"text": "Email test@domain.com for queries.", "date": "2026-10-01"},
    {"text": "Great bread!", "date": "2026-10-02"},
]
result_priv = redact_reviews(reviews_priv)
if "[EMAIL REDACTED]" in result_priv[0]["text"] and "Great bread!" in result_priv[1]["text"]:
    ok("redact_reviews list works")
else:
    fail("redact_reviews", f"got {result_priv}")

print()
print(f"Results: {passed} passed, {failed} failed out of {passed+failed} tests")
if failed == 0:
    print("ALL TESTS PASSED")
    sys.exit(0)
else:
    sys.exit(1)
