import os
from datetime import datetime, timezone
from typing import Any, Dict

from flask import Flask, jsonify, request, send_file, send_from_directory
from flask_cors import CORS

from config import Config
from db import Database
from math_engine import (
    analyze_polynomial,
    analyze_stability,
    compare_damping_regimes,
    get_sample_library,
    transform_polynomial,
)
from pdf_generator import generate_simulation_pdf

FRONTEND_DIST = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", "dist"
)

app = Flask(__name__, static_folder=FRONTEND_DIST, static_url_path="")
CORS(app, resources={r"/api/*": {"origins": "*"}})

db = Database(Config)


def _seed_initial_history_if_empty() -> None:
    """Seed real SymPy-calculated academic examples on first startup only."""
    if db.count_simulations() > 0:
        return
    try:
        ex1 = analyze_polynomial(coefficients=[1, -6, 11, -6], variable="x")
        db.save_simulation(
            title="Sample 1: Cubic Rational Roots",
            module="roots",
            structure_type="polynomial",
            params={"equation": "x³ - 6x² + 11x - 6 = 0", "coefficients": [1, -6, 11, -6], "variable": "x"},
            polynomial_coeffs=ex1["coefficients"],
            polynomial_display=ex1["equation"],
            degree=ex1["degree"],
            real_root_count=ex1["real_root_count"],
            complex_root_count=ex1["complex_root_count"],
            stability_status=ex1["stability_status"],
            result=ex1,
            notes="Pre-seeded textbook cubic equation with distinct roots x = 1, 2, 3.",
        )

        ex4 = analyze_stability(mass=10, damping=20, stiffness=100, force=0, x0=1.0, v0=0.0, duration=6.0, structure_type="msd")
        db.save_simulation(
            title="Sample 4: Underdamped Mass-Spring-Damper",
            module="stability",
            structure_type="msd",
            params=ex4["parameters"],
            polynomial_coeffs=ex4["polynomial"]["coefficients"],
            polynomial_display=ex4["characteristic_equation"],
            degree=ex4["polynomial"]["degree"],
            real_root_count=ex4["polynomial"]["real_root_count"],
            complex_root_count=ex4["polynomial"]["complex_root_count"],
            stability_status=ex4["stability_status"],
            result=ex4,
            notes="Canonical SDOF structural model: m = 10 kg, c = 20 Ns/m, k = 100 N/m.",
        )
    except Exception as exc:
        print(f"[StructuraX] Warning seeding initial history: {exc}")


def _precision_from_request(data: Dict[str, Any]) -> int:
    if "precision" in data:
        try:
            return max(2, min(8, int(data["precision"])))
        except Exception:
            pass
    try:
        return max(2, min(8, int(db.get_settings().get("decimal_precision", 4))))
    except Exception:
        return 4


@app.errorhandler(ValueError)
def handle_value_error(err: ValueError):
    return jsonify({"ok": False, "error": str(err)}), 400


@app.errorhandler(404)
def handle_not_found(_err):
    return jsonify({"ok": False, "error": "Requested resource not found."}), 404


@app.errorhandler(Exception)
def handle_unexpected(err: Exception):
    return jsonify({"ok": False, "error": f"Server computation error: {str(err)}"}), 500


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "ok": True,
        "service": "STRUCTURAX API",
        "database_backend": db.backend,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })


@app.route("/api/samples", methods=["GET"])
def samples():
    return jsonify({"ok": True, "samples": get_sample_library()})


@app.route("/api/polynomial/analyze", methods=["POST"])
def polynomial_analyze():
    data = request.get_json(silent=True) or {}
    precision = _precision_from_request(data)
    result = analyze_polynomial(
        coefficients=data.get("coefficients"),
        equation=data.get("equation"),
        variable=str(data.get("variable", "x")),
        precision=precision,
    )
    saved = None
    if data.get("save_history"):
        saved = db.save_simulation(
            title=str(data.get("title") or f"Polynomial: {result['equation']}"),
            module=str(data.get("module") or "roots"),
            structure_type=str(data.get("structure_type") or "polynomial"),
            params={
                "equation": result["equation"],
                "coefficients": result["coefficients"],
                "variable": result["variable"],
            },
            polynomial_coeffs=result["coefficients"],
            polynomial_display=result["equation"],
            degree=result["degree"],
            real_root_count=result["real_root_count"],
            complex_root_count=result["complex_root_count"],
            stability_status=result["stability_status"],
            result=result,
            notes=str(data.get("notes") or ""),
        )
    return jsonify({"ok": True, "data": result, "simulation": saved})


@app.route("/api/polynomial/transform", methods=["POST"])
def polynomial_transform():
    data = request.get_json(silent=True) or {}
    precision = _precision_from_request(data)
    result = transform_polynomial(
        transformation=str(data.get("transformation", "")),
        coefficients=data.get("coefficients"),
        equation=data.get("equation"),
        parameter=data.get("parameter"),
        variable=str(data.get("variable", "x")),
        precision=precision,
    )
    saved = None
    if data.get("save_history"):
        saved = db.save_simulation(
            title=str(data.get("title") or f"{result['rule_label']} on {result['original']['equation']}"),
            module="transformation",
            structure_type="polynomial",
            params={
                "equation": result["original"]["equation"],
                "coefficients": result["original"]["coefficients"],
                "transformation": result["transformation"],
                "parameter": result["parameter"],
            },
            polynomial_coeffs=result["transformed"]["coefficients"],
            polynomial_display=result["transformed"]["equation"],
            degree=result["transformed"]["degree"],
            real_root_count=result["transformed"]["real_root_count"],
            complex_root_count=result["transformed"]["complex_root_count"],
            stability_status=result["transformed"]["stability_status"],
            result=result,
            notes=result.get("zero_root_note", ""),
        )
    return jsonify({"ok": True, "data": result, "simulation": saved})


@app.route("/api/structural/simulate", methods=["POST"])
@app.route("/api/stability/analyze", methods=["POST"])
def stability_analyze():
    data = request.get_json(silent=True) or {}
    precision = _precision_from_request(data)
    result = analyze_stability(
        mass=data.get("mass", 10.0),
        damping=data.get("damping", 20.0),
        stiffness=data.get("stiffness", 100.0),
        force=data.get("force", 0.0),
        force_freq=data.get("force_freq", 0.0),
        x0=data.get("x0", 1.0),
        v0=data.get("v0", 0.0),
        duration=data.get("duration", 6.0),
        structure_type=str(data.get("structure_type", "msd")),
        floors=int(data.get("floors", 1)),
        precision=precision,
    )
    saved = None
    if data.get("save_history"):
        saved = db.save_simulation(
            title=str(data.get("title") or f"{result['structure_type'].upper()} — {result['damping_regime']}"),
            module=str(data.get("module") or "stability"),
            structure_type=result["structure_type"],
            params=result["parameters"],
            polynomial_coeffs=result["polynomial"]["coefficients"],
            polynomial_display=result["characteristic_equation"],
            degree=result["polynomial"]["degree"],
            real_root_count=result["polynomial"]["real_root_count"],
            complex_root_count=result["polynomial"]["complex_root_count"],
            stability_status=result["stability_status"],
            result=result,
            notes=result["interpretation"],
        )
    return jsonify({"ok": True, "data": result, "simulation": saved})


@app.route("/api/stability/compare", methods=["POST"])
def stability_compare():
    data = request.get_json(silent=True) or {}
    result = compare_damping_regimes(
        mass=data.get("mass", 10.0),
        stiffness=data.get("stiffness", 100.0),
        x0=data.get("x0", 1.0),
        v0=data.get("v0", 0.0),
        duration=data.get("duration", 6.0),
    )
    return jsonify({"ok": True, "data": result})


@app.route("/api/history", methods=["GET"])
def list_history():
    limit = request.args.get("limit", 50, type=int)
    module = request.args.get("module")
    items = db.list_simulations(limit=limit, module=module)
    stats = db.get_stats()
    return jsonify({"ok": True, "history": items, "stats": stats})


@app.route("/api/history", methods=["POST"])
def create_history():
    data = request.get_json(silent=True) or {}
    saved = db.save_simulation(
        title=str(data.get("title") or "Saved Simulation"),
        module=str(data.get("module") or "roots"),
        structure_type=str(data.get("structure_type") or "polynomial"),
        params=data.get("params") or {},
        polynomial_coeffs=data.get("polynomial_coeffs") or [],
        polynomial_display=str(data.get("polynomial_display") or ""),
        degree=int(data.get("degree") or 0),
        real_root_count=int(data.get("real_root_count") or 0),
        complex_root_count=int(data.get("complex_root_count") or 0),
        stability_status=str(data.get("stability_status") or "N/A"),
        result=data.get("result") or {},
        notes=str(data.get("notes") or ""),
    )
    return jsonify({"ok": True, "simulation": saved}), 201


@app.route("/api/history/<int:sim_id>", methods=["GET"])
def get_history_item(sim_id: int):
    item = db.get_simulation(sim_id)
    if not item:
        return jsonify({"ok": False, "error": "Simulation record not found."}), 404
    return jsonify({"ok": True, "simulation": item})


@app.route("/api/history/<int:sim_id>", methods=["DELETE"])
def delete_history_item(sim_id: int):
    deleted = db.delete_simulation(sim_id)
    if not deleted:
        return jsonify({"ok": False, "error": "Simulation record not found."}), 404
    return jsonify({"ok": True, "deleted_id": sim_id})


@app.route("/api/history/clear", methods=["POST"])
def clear_history():
    count = db.clear_simulations()
    return jsonify({"ok": True, "cleared": count})


@app.route("/api/settings", methods=["GET"])
def get_settings():
    return jsonify({"ok": True, "settings": db.get_settings()})


@app.route("/api/settings", methods=["PUT", "POST"])
def update_settings():
    data = request.get_json(silent=True) or {}
    updated = db.save_settings(data)
    return jsonify({"ok": True, "settings": updated})


@app.route("/api/reports/pdf", methods=["POST"])
def generate_pdf_report():
    data = request.get_json(silent=True) or {}
    settings = db.get_settings()
    payload = {
        **data,
        "author_name": data.get("author_name") or settings.get("author_name"),
        "institution": data.get("institution") or settings.get("institution"),
    }
    if not payload.get("polynomial") and not payload.get("stability") and not payload.get("transformation"):
        raise ValueError("No simulation data provided for report generation. Run an analysis first.")
    pdf_buf = generate_simulation_pdf(payload)
    filename = f"STRUCTURAX_Report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
    return send_file(
        pdf_buf,
        mimetype="application/pdf",
        as_attachment=True,
        download_name=filename,
    )


@app.route("/api/reports/pdf/<int:sim_id>", methods=["GET"])
def generate_pdf_from_history(sim_id: int):
    sim = db.get_simulation(sim_id)
    if not sim:
        return jsonify({"ok": False, "error": "Simulation record not found."}), 404
    settings = db.get_settings()
    res = sim["result"] or {}
    payload: Dict[str, Any] = {
        "title": sim["title"],
        "date": sim["created_at"][:19].replace("T", " "),
        "structure_type": sim["structure_type"],
        "parameters": sim["params"],
        "author_name": settings.get("author_name"),
        "institution": settings.get("institution"),
    }
    if sim["module"] == "transformation":
        payload["transformation"] = res
        payload["polynomial"] = res.get("original")
    elif sim["module"] == "stability":
        payload["stability"] = res
        payload["polynomial"] = res.get("polynomial")
    else:
        payload["polynomial"] = res
    pdf_buf = generate_simulation_pdf(payload)
    filename = f"STRUCTURAX_Sim_{sim_id}.pdf"
    return send_file(
        pdf_buf,
        mimetype="application/pdf",
        as_attachment=True,
        download_name=filename,
    )


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path: str):
    if path.startswith("api/"):
        return jsonify({"ok": False, "error": "API endpoint not found."}), 404
    if os.path.isdir(FRONTEND_DIST):
        target = os.path.join(FRONTEND_DIST, path)
        if path and os.path.isfile(target):
            return send_from_directory(FRONTEND_DIST, path)
        index_file = os.path.join(FRONTEND_DIST, "index.html")
        if os.path.isfile(index_file):
            return send_from_directory(FRONTEND_DIST, "index.html")
    return jsonify({"ok": True, "service": "STRUCTURAX API", "message": "Build frontend/dist or run Vite dev server."})


_seed_initial_history_if_empty()

if __name__ == "__main__":
    app.run(host=Config.HOST, port=Config.PORT, debug=Config.DEBUG)
