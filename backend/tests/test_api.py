import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app import app  # noqa: E402


def run_tests():
    client = app.test_client()

    # 1. Health check
    r = client.get("/api/health")
    assert r.status_code == 200 and r.get_json()["ok"], r.data
    print("[PASS] GET /api/health")

    # 2. Sample library
    r = client.get("/api/samples")
    assert r.status_code == 200 and len(r.get_json()["samples"]) == 4
    print("[PASS] GET /api/samples")

    # 3. Example 1: x^3 - 6x^2 + 11x - 6 = 0 -> roots 1, 2, 3
    r = client.post("/api/polynomial/analyze", json={"equation": "x³ - 6x² + 11x - 6 = 0"})
    d = r.get_json()["data"]
    assert r.status_code == 200 and d["degree"] == 3
    assert [x["exact"] for x in d["roots"]] == ["1", "2", "3"], d["roots"]
    assert d["real_root_count"] == 3 and d["complex_root_count"] == 0
    assert d["stability_status"] == "Unstable"
    print("[PASS] Example 1 roots == [1, 2, 3]")

    # 4. Example 2: x^2 + 1 = 0 -> roots i, -i
    r = client.post("/api/polynomial/analyze", json={"equation": "x^2 + 1 = 0"})
    d = r.get_json()["data"]
    assert r.status_code == 200
    assert set(x["exact"] for x in d["roots"]) == {"i", "-i"}, d["roots"]
    assert d["complex_root_count"] == 2 and d["conjugate_pair_count"] == 1
    assert d["stability_status"] == "Marginally Stable"
    print("[PASS] Example 2 roots == {i, -i}, Marginally Stable")

    # 5. Example 3: x^2 - 5 = 0 -> roots √5, -√5
    r = client.post("/api/polynomial/analyze", json={"equation": "x^2 - 5 = 0"})
    d = r.get_json()["data"]
    assert r.status_code == 200
    assert set(x["exact"] for x in d["roots"]) == {"√5", "-√5"}, d["roots"]
    assert all(x["classification"] == "Irrational" for x in d["roots"])
    print("[PASS] Example 3 roots == {√5, -√5}, Irrational")

    # 6. Repeated root test: x^3 - 3x^2 + 4 = (x+1)(x-2)^2
    r = client.post("/api/polynomial/analyze", json={"equation": "x^3 - 3x^2 + 4 = 0"})
    d = r.get_json()["data"]
    assert r.status_code == 200 and d["repeated_root_count"] == 1
    mults = {x["exact"]: x["multiplicity"] for x in d["roots"]}
    assert mults == {"-1": 1, "2": 2}, mults
    print("[PASS] Repeated root multiplicity verified")

    # 7. Degree 5 polynomial test
    r = client.post("/api/polynomial/analyze", json={"equation": "x^5 - 5x^3 + 4x = 0"})
    d = r.get_json()["data"]
    assert r.status_code == 200 and d["degree"] == 5
    assert [x["exact"] for x in d["roots"]] == ["-2", "-1", "0", "1", "2"], d["roots"]
    print("[PASS] Degree 5 roots == [-2, -1, 0, 1, 2]")

    # 8. Transformation A: Reciprocal without zero root (1, 2, 3 -> 1, 1/2, 1/3)
    r = client.post("/api/polynomial/transform", json={"coefficients": [1, -6, 11, -6], "transformation": "reciprocal"})
    d = r.get_json()["data"]
    assert r.status_code == 200 and not d["degree_changed"]
    assert d["transformed"]["coefficients"] == [-6.0, 11.0, -6.0, 1.0], d["transformed"]["coefficients"]
    assert sorted(x["re"] for x in d["transformed"]["roots"]) == sorted([1.0, 0.5, 1/3]) or abs(d["transformed"]["roots"][0]["re"] - 1/3) < 1e-6
    print("[PASS] Reciprocal transformation (no zero root)")

    # 9. Transformation A2: Reciprocal WITH zero root (x^3 - 3x^2 + 2x = 0 -> degree 2: 2x^2 - 3x + 1 = 0)
    r = client.post("/api/polynomial/transform", json={"equation": "x^3 - 3x^2 + 2x = 0", "transformation": "reciprocal"})
    d = r.get_json()["data"]
    assert r.status_code == 200 and d["degree_changed"] and d["zero_root_count"] == 1
    assert d["transformed"]["degree"] == 2
    assert d["transformed"]["coefficients"] == [2.0, -3.0, 1.0], d["transformed"]["coefficients"]
    print("[PASS] Reciprocal transformation (zero root degree reduction 3 -> 2)")

    # 10. Transformation B: Negative (1, 2, 3 -> -3, -2, -1)
    r = client.post("/api/polynomial/transform", json={"coefficients": [1, -6, 11, -6], "transformation": "negative"})
    d = r.get_json()["data"]
    assert r.status_code == 200
    assert [x["exact"] for x in d["transformed"]["roots"]] == ["-3", "-2", "-1"], d["transformed"]["roots"]
    print("[PASS] Negative transformation == [-3, -2, -1]")

    # 11. Transformation C: Shifting α -> α + 2 (1, 2, 3 -> 3, 4, 5)
    r = client.post("/api/polynomial/transform", json={"coefficients": [1, -6, 11, -6], "transformation": "shift", "parameter": 2})
    d = r.get_json()["data"]
    assert r.status_code == 200
    assert [x["exact"] for x in d["transformed"]["roots"]] == ["3", "4", "5"], d["transformed"]["roots"]
    print("[PASS] Shifting transformation (a=+2) == [3, 4, 5]")

    # 12. Transformation D: Scaling α -> 2α (1, 2, 3 -> 2, 4, 6)
    r = client.post("/api/polynomial/transform", json={"coefficients": [1, -6, 11, -6], "transformation": "scale", "parameter": 2})
    d = r.get_json()["data"]
    assert r.status_code == 200
    assert [x["exact"] for x in d["transformed"]["roots"]] == ["2", "4", "6"], d["transformed"]["roots"]
    assert d["transformed"]["coefficients"] == [1.0, -12.0, 44.0, -48.0], d["transformed"]["coefficients"]
    print("[PASS] Scaling transformation (k=2) == [2, 4, 6]")

    # 13. Example 4: MSD stability (m=10, c=20, k=100 -> -1 ± 3i, Underdamped, Stable)
    r = client.post("/api/stability/analyze", json={"mass": 10, "damping": 20, "stiffness": 100, "x0": 1, "duration": 6})
    d = r.get_json()["data"]
    assert r.status_code == 200
    assert d["stability_status"] == "Stable"
    assert d["damping_regime"] == "Underdamped"
    assert abs(d["damping_ratio"] - (20 / (2 * (1000 ** 0.5)))) < 1e-4
    assert len(d["time_response"]["t"]) == 360
    print("[PASS] Example 4 MSD underdamped stability verified")

    # 14. Stability regimes: Undamped, Critically Damped, Overdamped, Unstable
    assert client.post("/api/stability/analyze", json={"mass": 10, "damping": 0, "stiffness": 100}).get_json()["data"]["damping_regime"] == "Undamped"
    assert client.post("/api/stability/analyze", json={"mass": 1, "damping": 4, "stiffness": 4}).get_json()["data"]["damping_regime"] == "Critically Damped"
    assert client.post("/api/stability/analyze", json={"mass": 1, "damping": 10, "stiffness": 4}).get_json()["data"]["damping_regime"] == "Overdamped"
    assert client.post("/api/stability/analyze", json={"mass": 10, "damping": -5, "stiffness": 100}).get_json()["data"]["stability_status"] == "Unstable"
    print("[PASS] All 5 damping/stability regimes verified")

    # 15. Building multi-floor modal analysis
    r = client.post("/api/stability/analyze", json={"mass": 80, "damping": 140, "stiffness": 1800, "structure_type": "building", "floors": 3})
    d = r.get_json()["data"]
    assert r.status_code == 200 and d["modal_analysis"] is not None and len(d["modal_analysis"]["modes"]) == 3
    print("[PASS] Multi-floor building modal analysis (3 storeys) verified")

    # 16. PDF report generation (actual bytes check)
    poly_payload = client.post("/api/polynomial/analyze", json={"equation": "x^3 - 6x^2 + 11x - 6 = 0"}).get_json()["data"]
    trans_payload = client.post("/api/polynomial/transform", json={"coefficients": [1, -6, 11, -6], "transformation": "shift", "parameter": 2}).get_json()["data"]
    stab_payload = client.post("/api/stability/analyze", json={"mass": 10, "damping": 20, "stiffness": 100}).get_json()["data"]
    r = client.post(
        "/api/reports/pdf",
        json={
            "title": "Verification PDF Report",
            "structure_type": "msd",
            "parameters": stab_payload["parameters"],
            "polynomial": poly_payload,
            "transformation": trans_payload,
            "stability": stab_payload,
        },
    )
    assert r.status_code == 200 and r.content_type == "application/pdf"
    assert r.data[:4] == b"%PDF" and len(r.data) > 15000, f"PDF size {len(r.data)}"
    print(f"[PASS] PDF Report generated ({len(r.data):,} bytes)")

    # 17. History CRUD + validation error handling
    r = client.post("/api/polynomial/analyze", json={"equation": "x^2 + 1 = 0", "save_history": True, "title": "Temp Test"})
    sim_id = r.get_json()["simulation"]["id"]
    assert client.get(f"/api/history/{sim_id}").status_code == 200
    assert client.get(f"/api/reports/pdf/{sim_id}").data[:4] == b"%PDF"
    assert client.delete(f"/api/history/{sim_id}").status_code == 200
    print("[PASS] History CRUD & per-simulation PDF verified")

    # 18. Error handling checks
    assert client.post("/api/polynomial/transform", json={"equation": "x^2 - 1 = 0", "transformation": "scale", "parameter": 0}).status_code == 400
    assert client.post("/api/stability/analyze", json={"mass": 0, "damping": 5, "stiffness": 10}).status_code == 400
    print("[PASS] Input validation & HTTP 400 error handling verified")

    # 19. Descartes' Rule, Routh-Hurwitz Array, Synthetic Division & Palindromic Detection
    r = client.post("/api/polynomial/analyze", json={"equation": "x^3 - 6x^2 + 11x - 6 = 0"})
    d = r.get_json()["data"]
    assert d["descartes"]["positive_sign_changes"] == 3
    assert d["descartes"]["negative_sign_changes"] == 0
    assert len(d["routh_hurwitz"]["routh_rows"]) == 4
    assert len(d["synthetic_division"]) == 3
    assert all(sd["remainder"] == "0" for sd in d["synthetic_division"])
    pal = client.post("/api/polynomial/analyze", json={"equation": "x^2 + 2x + 1 = 0"}).get_json()["data"]
    assert pal["reciprocal_info"]["is_self_reciprocal"] is True
    print("[PASS] Descartes' Rule, Routh Array, Horner Synthetic Division & Palindromic check verified")

    # 20. Harmonic Forcing, Resonance Curve, Root Locus & Regime Comparison
    r = client.post("/api/stability/analyze", json={"mass": 10, "damping": 20, "stiffness": 100, "force": 50, "force_freq": 3.1})
    d = r.get_json()["data"]
    assert r.status_code == 200
    assert "sin(" in d["differential_equation"]
    assert d["frequency_response"]["peak_daf"] > 1.0
    assert len(d["root_locus"]["branch1_re"]) == 110
    cmp_res = client.post("/api/stability/compare", json={"mass": 10, "stiffness": 100}).get_json()["data"]
    assert len(cmp_res["series"]) == 3
    print("[PASS] Harmonic forcing, resonance DAF, root locus sweep & 3-regime comparison verified")

    print("\nALL 20 STRUCTURAX API & MATH CHECKS PASSED!")


if __name__ == "__main__":
    run_tests()
