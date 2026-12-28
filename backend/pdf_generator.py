import io
import math
from datetime import datetime
from typing import Any, Dict, List, Optional

import matplotlib
matplotlib.use("Agg")
from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib.figure import Figure

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm, mm
from reportlab.platypus import (
    HRFlowable,
    Image,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

NAVY = colors.HexColor("#081020")
NAVY_MID = colors.HexColor("#0f2244")
ELECTRIC = colors.HexColor("#2563eb")
CYAN = colors.HexColor("#0891b2")
SLATE_DARK = colors.HexColor("#0f172a")
SLATE_TEXT = colors.HexColor("#334155")
SLATE_MUTED = colors.HexColor("#64748b")
PANEL_BG = colors.HexColor("#f1f5f9")
BORDER_COL = colors.HexColor("#cbd5e1")
GREEN = colors.HexColor("#059669")
AMBER = colors.HexColor("#d97706")
RED = colors.HexColor("#dc2626")


def _safe_text(val: Any) -> str:
    """Escape XML entities for ReportLab Paragraph markup."""
    s = str(val if val is not None else "—")
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def _render_complex_plane_png(
    orig_roots: List[Dict[str, Any]],
    trans_roots: Optional[List[Dict[str, Any]]] = None,
    title: str = "Complex Plane Root Distribution",
) -> io.BytesIO:
    fig = Figure(figsize=(6.4, 3.2), dpi=180, facecolor="#081020")
    FigureCanvasAgg(fig)
    ax = fig.add_subplot(111, facecolor="#0c1730")

    all_re = [float(r.get("re", 0)) for r in orig_roots]
    all_im = [float(r.get("im", 0)) for r in orig_roots]
    if trans_roots:
        all_re += [float(r.get("re", 0)) for r in trans_roots]
        all_im += [float(r.get("im", 0)) for r in trans_roots]

    pad_x = max(1.2, (max(all_re) - min(all_re)) * 0.25) if all_re else 2.0
    pad_y = max(1.2, (max(all_im) - min(all_im)) * 0.35) if all_im else 2.0
    xmin = min(all_re + [-1.0]) - pad_x
    xmax = max(all_re + [1.0]) + pad_x
    ymin = min(all_im + [-1.0]) - pad_y
    ymax = max(all_im + [1.0]) + pad_y

    # Shade stable left half-plane subtly
    if xmin < 0:
        ax.axvspan(xmin, min(0, xmax), color="#059669", alpha=0.09, zorder=0)

    ax.axhline(0, color="#475569", linewidth=0.9, zorder=1)
    ax.axvline(0, color="#22d3ee", linewidth=1.0, linestyle="--", alpha=0.75, zorder=1)
    ax.grid(True, color="#1e3a5f", linestyle=":", linewidth=0.6, zorder=0)

    ax.scatter(
        [r.get("re", 0) for r in orig_roots],
        [r.get("im", 0) for r in orig_roots],
        s=68,
        color="#38bdf8",
        edgecolors="#e0f2fe",
        linewidths=0.9,
        zorder=4,
        label="Original Roots" if trans_roots else "Calculated Roots",
    )
    for r in orig_roots:
        ax.annotate(
            str(r.get("exact", "")),
            (r.get("re", 0), r.get("im", 0)),
            textcoords="offset points",
            xytext=(6, 7),
            fontsize=6.5,
            color="#bae6fd",
        )

    if trans_roots:
        ax.scatter(
            [r.get("re", 0) for r in trans_roots],
            [r.get("im", 0) for r in trans_roots],
            s=62,
            marker="D",
            color="#fbbf24",
            edgecolors="#fef3c7",
            linewidths=0.8,
            zorder=5,
            label="Transformed Roots",
        )
        for r in trans_roots:
            ax.annotate(
                str(r.get("exact", "")),
                (r.get("re", 0), r.get("im", 0)),
                textcoords="offset points",
                xytext=(6, -11),
                fontsize=6.5,
                color="#fde68a",
            )

    ax.set_xlim(xmin, xmax)
    ax.set_ylim(ymin, ymax)
    ax.set_title(title, color="#f8fafc", fontsize=9.5, fontweight="bold", pad=8)
    ax.set_xlabel("Real Axis  Re(s)", color="#94a3b8", fontsize=8)
    ax.set_ylabel("Imaginary Axis  Im(s)", color="#94a3b8", fontsize=8)
    ax.tick_params(colors="#94a3b8", labelsize=7)
    for spine in ax.spines.values():
        spine.set_color("#1e3a5f")
    ax.legend(facecolor="#081020", edgecolor="#1e3a5f", labelcolor="#e2e8f0", fontsize=7, loc="upper right")

    fig.tight_layout(pad=1.1)
    buf = io.BytesIO()
    fig.savefig(buf, format="png", facecolor=fig.get_facecolor())
    fig.clear()
    del fig
    buf.seek(0)
    return buf


def _render_response_png(time_response: Dict[str, Any], title: str = "Displacement Response x(t)") -> io.BytesIO:
    fig = Figure(figsize=(6.4, 2.9), dpi=180, facecolor="#081020")
    FigureCanvasAgg(fig)
    ax = fig.add_subplot(111, facecolor="#0c1730")

    t = time_response.get("t", [])
    disp = time_response.get("displacement", [])
    env_u = time_response.get("envelope_upper", [])
    env_l = time_response.get("envelope_lower", [])

    if t and disp:
        ax.plot(t, disp, color="#22d3ee", linewidth=1.8, label="Displacement x(t)")
        if env_u and env_l and len(env_u) == len(t):
            ax.plot(t, env_u, color="#3b82f6", linestyle="--", linewidth=0.9, alpha=0.8, label="Decay Envelope")
            ax.plot(t, env_l, color="#3b82f6", linestyle="--", linewidth=0.9, alpha=0.8)
    ax.axhline(0, color="#475569", linewidth=0.8)
    ax.grid(True, color="#1e3a5f", linestyle=":", linewidth=0.6)
    ax.set_title(title, color="#f8fafc", fontsize=9.5, fontweight="bold", pad=8)
    ax.set_xlabel("Time t (s)", color="#94a3b8", fontsize=8)
    ax.set_ylabel("Displacement x(t) (m)", color="#94a3b8", fontsize=8)
    ax.tick_params(colors="#94a3b8", labelsize=7)
    for spine in ax.spines.values():
        spine.set_color("#1e3a5f")
    if t and disp:
        ax.legend(facecolor="#081020", edgecolor="#1e3a5f", labelcolor="#e2e8f0", fontsize=7, loc="upper right")

    fig.tight_layout(pad=1.1)
    buf = io.BytesIO()
    fig.savefig(buf, format="png", facecolor=fig.get_facecolor())
    fig.clear()
    del fig
    buf.seek(0)
    return buf


def _make_footer(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(BORDER_COL)
    canvas.setLineWidth(0.5)
    canvas.line(1.6 * cm, 1.35 * cm, A4[0] - 1.6 * cm, 1.35 * cm)
    canvas.setFont("Helvetica", 7)
    canvas.setFillColor(SLATE_MUTED)
    canvas.drawString(
        1.6 * cm,
        0.92 * cm,
        "STRUCTURAX — Educational Civil Engineering & Theory of Equations II Simulation Report",
    )
    canvas.drawRightString(A4[0] - 1.6 * cm, 0.92 * cm, f"Page {doc.page}")
    canvas.restoreState()


def generate_simulation_pdf(payload: Dict[str, Any]) -> io.BytesIO:
    """Build a polished PDF report strictly from real calculated simulation data."""
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=1.6 * cm,
        rightMargin=1.6 * cm,
        topMargin=1.5 * cm,
        bottomMargin=1.8 * cm,
        title="STRUCTURAX Simulation Report",
        author=str(payload.get("author_name", "StructuraX")),
    )

    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=18, textColor=colors.white, leading=22, fontName="Helvetica-Bold")
    sub = ParagraphStyle("Sub", parent=styles["Normal"], fontSize=9.5, textColor=colors.HexColor("#bae6fd"), leading=13)
    sec = ParagraphStyle("Sec", parent=styles["Heading2"], fontSize=11.5, textColor=NAVY_MID, spaceBefore=10, spaceAfter=5, fontName="Helvetica-Bold")
    body = ParagraphStyle("Body", parent=styles["Normal"], fontSize=8.8, textColor=SLATE_TEXT, leading=12.5, spaceAfter=4)
    mono = ParagraphStyle("Mono", parent=styles["Normal"], fontSize=9.2, textColor=NAVY, fontName="Courier-Bold", leading=13, backColor=PANEL_BG, borderPadding=6)
    small = ParagraphStyle("Small", parent=styles["Normal"], fontSize=7.8, textColor=SLATE_MUTED, leading=10.5)
    disc_style = ParagraphStyle("Disc", parent=styles["Normal"], fontSize=7.8, textColor=colors.HexColor("#92400e"), leading=11)

    story: List[Any] = []

    # Header banner
    sim_date = payload.get("date") or datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    title = payload.get("title") or "Structural Stability & Polynomial Simulation Report"
    author = payload.get("author_name") or "Civil Engineering Research Team"
    institution = payload.get("institution") or "Theory of Equations II — Academic Project"

    banner = Table(
        [
            [
                Paragraph("STRUCTURAX", h1),
                Paragraph(f"<b>Report Date</b><br/>{_safe_text(sim_date)}", ParagraphStyle("DateBox", parent=sub, alignment=2, fontSize=8.2)),
            ],
            [
                Paragraph("SMART STRUCTURAL ANALYSIS &amp; POLYNOMIAL SIMULATION", sub),
                Paragraph(f"{_safe_text(author)}", ParagraphStyle("AuthBox", parent=sub, alignment=2, fontSize=7.8)),
            ],
        ],
        colWidths=[12.2 * cm, 5.6 * cm],
    )
    banner.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), NAVY),
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("TOPPADDING", (0, 0), (-1, 0), 12),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 2),
                ("TOPPADDING", (0, 1), (-1, 1), 0),
                ("BOTTOMPADDING", (0, 1), (-1, 1), 12),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LINEBELOW", (0, 1), (-1, 1), 2.5, CYAN),
            ]
        )
    )
    story.append(banner)
    story.append(Spacer(1, 0.35 * cm))
    story.append(Paragraph(f"<b>Report Title:</b> {_safe_text(title)} &nbsp;|&nbsp; <b>Context:</b> {_safe_text(institution)}", small))
    story.append(Spacer(1, 0.25 * cm))

    # Gather sections
    structure_type = str(payload.get("structure_type") or "Polynomial Model").upper()
    poly = payload.get("polynomial") or {}
    stability = payload.get("stability") or {}
    transformation = payload.get("transformation") or {}

    if not poly and stability.get("polynomial"):
        poly = stability["polynomial"]
    if not poly and transformation.get("original"):
        poly = transformation["original"]

    # 1. Executive Summary Grid
    stab_status = stability.get("stability_status") or poly.get("stability_status") or "N/A"
    stab_color = GREEN if stab_status == "Stable" else (AMBER if "Marginal" in stab_status else (RED if stab_status == "Unstable" else SLATE_TEXT))

    summary_rows = [
        ["SELECTED MODEL", "POLYNOMIAL DEGREE", "REAL / COMPLEX ROOTS", "STABILITY STATUS"],
        [
            Paragraph(f"<b>{_safe_text(structure_type)}</b>", body),
            Paragraph(f"<b>Degree {_safe_text(poly.get('degree', '—'))}</b>", body),
            Paragraph(f"<b>{_safe_text(poly.get('real_root_count', '—'))} Real / {_safe_text(poly.get('complex_root_count', '—'))} Complex</b>", body),
            Paragraph(f"<b><font color='{stab_color.hexval()}'>{_safe_text(stab_status)}</font></b>", body),
        ],
    ]
    st_tbl = Table(summary_rows, colWidths=[4.45 * cm] * 4)
    st_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), PANEL_BG),
                ("TEXTCOLOR", (0, 0), (-1, 0), SLATE_MUTED),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), 7.2),
                ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COL),
                ("PADDING", (0, 0), (-1, -1), 7),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ]
        )
    )
    story.append(st_tbl)
    story.append(Spacer(1, 0.28 * cm))

    # 2. Structural Parameters (if provided)
    params = stability.get("parameters") or payload.get("parameters") or {}
    if params:
        story.append(Paragraph("1. Structural Model &amp; Input Parameters", sec))
        p_rows = [["Parameter", "Value", "Parameter", "Value"]]
        p_pairs = [
            ("Mass (m)", f"{params.get('mass', '—')} kg", "Stiffness (k)", f"{params.get('stiffness', '—')} N/m"),
            ("Damping Coeff. (c)", f"{params.get('damping', '—')} Ns/m", "Applied Force (F)", f"{params.get('force', 0)} N"),
            ("Initial Disp. (x₀)", f"{params.get('x0', 1.0)} m", "Initial Vel. (v₀)", f"{params.get('v0', 0.0)} m/s"),
            ("Floors (Frame Model)", f"{params.get('floors', 1)}", "Simulation Duration", f"{params.get('duration', 6.0)} s"),
        ]
        for row in p_pairs:
            p_rows.append(list(row))
        pt = Table(p_rows, colWidths=[4.2 * cm, 4.7 * cm, 4.2 * cm, 4.7 * cm])
        pt.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), NAVY_MID),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.2),
                    ("BACKGROUND", (0, 1), (0, -1), PANEL_BG),
                    ("BACKGROUND", (2, 1), (2, -1), PANEL_BG),
                    ("FONTNAME", (0, 1), (0, -1), "Helvetica-Bold"),
                    ("FONTNAME", (2, 1), (2, -1), "Helvetica-Bold"),
                    ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COL),
                    ("PADDING", (0, 0), (-1, -1), 5.5),
                ]
            )
        )
        story.append(pt)
        story.append(Spacer(1, 0.2 * cm))

    # 3. Generated Polynomial Equation & Coefficients
    story.append(Paragraph("2. Characteristic / Polynomial Equation", sec))
    eq_text = poly.get("equation") or "—"
    story.append(Paragraph(_safe_text(eq_text), mono))
    coeffs_exact = poly.get("coefficients_exact") or poly.get("coefficients") or []
    deg = int(poly.get("degree", max(0, len(coeffs_exact) - 1)))
    if coeffs_exact:
        story.append(Spacer(1, 0.14 * cm))
        var = poly.get("variable", "x")
        c_headers = [f"{var}^{deg - i}" if deg - i > 1 else (var if deg - i == 1 else "Constant") for i in range(len(coeffs_exact))]
        ct = Table([c_headers, [str(c) for c in coeffs_exact]], colWidths=[17.8 * cm / len(coeffs_exact)] * len(coeffs_exact))
        ct.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), PANEL_BG),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.2),
                    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                    ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COL),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(ct)

    # 4. Calculated Roots Table
    roots = poly.get("roots") or []
    if roots:
        story.append(Paragraph("3. Calculated Polynomial Roots", sec))
        r_rows = [["#", "Exact Form", "Decimal Approx.", "Real", "Imag", "Mult.", "Classification"]]
        for idx, r in enumerate(roots, start=1):
            r_rows.append([
                str(idx),
                _safe_text(r.get("exact", "—")),
                _safe_text(r.get("decimal", "—")),
                _safe_text(r.get("re_str", round(float(r.get("re", 0)), 4))),
                _safe_text(r.get("im_str", round(float(r.get("im", 0)), 4))),
                str(r.get("multiplicity", 1)),
                _safe_text(r.get("classification", "—")),
            ])
        rt = Table(r_rows, colWidths=[0.9 * cm, 3.6 * cm, 3.8 * cm, 2.0 * cm, 2.0 * cm, 1.3 * cm, 4.2 * cm])
        rt.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), NAVY_MID),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 7.8),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PANEL_BG]),
                    ("ALIGN", (0, 0), (0, -1), "CENTER"),
                    ("ALIGN", (3, 0), (5, -1), "CENTER"),
                    ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COL),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(rt)

    # 5. Applied Polynomial Transformation (if included)
    if transformation and transformation.get("transformed"):
        story.append(Paragraph("4. Applied Algebraic Transformation", sec))
        story.append(Paragraph(f"<b>{_safe_text(transformation.get('rule_label', 'Transformation'))}</b> — {_safe_text(transformation.get('substitution', ''))}", body))
        comp = Table(
            [
                ["ORIGINAL POLYNOMIAL", "TRANSFORMED POLYNOMIAL"],
                [
                    Paragraph(f"<b>{_safe_text(transformation.get('original', {}).get('equation', '—'))}</b>", body),
                    Paragraph(f"<b>{_safe_text(transformation.get('transformed', {}).get('equation', '—'))}</b>", body),
                ],
                [
                    "Roots: " + ", ".join(r.get("exact", "") for r in transformation.get("original", {}).get("roots", [])),
                    "Roots: " + ", ".join(r.get("exact", "") for r in transformation.get("transformed", {}).get("roots", [])),
                ],
            ],
            colWidths=[8.9 * cm, 8.9 * cm],
        )
        comp.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (0, 0), NAVY_MID),
                    ("BACKGROUND", (1, 0), (1, 0), CYAN),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.2),
                    ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COL),
                    ("PADDING", (0, 0), (-1, -1), 6),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ]
            )
        )
        story.append(comp)
        if transformation.get("zero_root_note"):
            story.append(Spacer(1, 0.12 * cm))
            story.append(Paragraph(f"<b>Zero-Root Handling:</b> {_safe_text(transformation['zero_root_note'])}", body))

    # 6. Stability Analysis Metrics (if present)
    if stability and stability.get("stability_status"):
        story.append(Paragraph("5. Structural Vibration &amp; Stability Analysis", sec))
        m_rows = [
            ["Stability Status", "Damping Regime", "Natural Freq. (ωₙ)", "Damping Ratio (ζ)", "Peak Disp."],
            [
                _safe_text(stability.get("stability_status", "—")),
                _safe_text(stability.get("damping_regime", "—")),
                f"{stability['natural_frequency_rad_s']:.4f} rad/s" if stability.get("natural_frequency_rad_s") is not None else "N/A",
                f"{stability['damping_ratio']:.4f}" if stability.get("damping_ratio") is not None else "N/A",
                f"{stability['peak_displacement_m']:.4f} m" if stability.get("peak_displacement_m") is not None else "N/A",
            ],
        ]
        mt = Table(m_rows, colWidths=[3.56 * cm] * 5)
        mt.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), PANEL_BG),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 8.0),
                    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                    ("GRID", (0, 0), (-1, -1), 0.5, BORDER_COL),
                    ("PADDING", (0, 0), (-1, -1), 6),
                ]
            )
        )
        story.append(mt)
        if stability.get("differential_equation"):
            story.append(Spacer(1, 0.1 * cm))
            story.append(Paragraph(f"<b>Governing ODE:</b> {_safe_text(stability['differential_equation'])}", body))

    # 7. Generated Visualizations (real calculated charts!)
    story.append(Paragraph("6. Mathematical &amp; Dynamic Visualizations", sec))
    if roots:
        trans_roots = transformation.get("transformed", {}).get("roots") if transformation else None
        cp_title = "Before vs. After Transformation (Complex Plane)" if trans_roots else "Complex Plane Root Distribution"
        cp_buf = _render_complex_plane_png(roots, trans_roots, cp_title)
        story.append(Image(cp_buf, width=17.4 * cm, height=8.7 * cm))
        story.append(Spacer(1, 0.25 * cm))

    if stability.get("time_response", {}).get("t"):
        tr_buf = _render_response_png(stability["time_response"], f"Time-Domain Displacement Response — {stability.get('damping_regime', '')}")
        story.append(Image(tr_buf, width=17.4 * cm, height=7.8 * cm))
        story.append(Spacer(1, 0.2 * cm))

    # 8. Mathematical Derivations
    all_steps: List[str] = []
    if stability.get("steps"):
        all_steps.extend(stability["steps"])
    elif poly.get("steps"):
        all_steps.extend(poly["steps"])
    if transformation.get("steps"):
        all_steps.append("— Transformation Derivation —")
        all_steps.extend(transformation["steps"])

    if all_steps:
        story.append(Paragraph("7. Step-by-Step Mathematical Derivation", sec))
        for i, step in enumerate(all_steps, start=1):
            if step.startswith("—"):
                story.append(Paragraph(f"<b>{_safe_text(step)}</b>", body))
            else:
                story.append(Paragraph(f"<b>Step {i}:</b> {_safe_text(step)}", body))

    # 9. Final Interpretation & Disclaimer
    story.append(Paragraph("8. Engineering Interpretation", sec))
    interp = payload.get("interpretation") or stability.get("interpretation") or (
        f"The polynomial equation {eq_text} of degree {poly.get('degree', '—')} contains "
        f"{poly.get('real_root_count', 0)} real root(s) and {poly.get('complex_root_count', 0)} complex root(s). "
        f"Based on root real parts, the associated linear system is classified as {stab_status}."
    )
    story.append(Paragraph(_safe_text(interp), body))
    story.append(Spacer(1, 0.25 * cm))

    disc_box = Table(
        [[Paragraph(
            "<b>Educational Disclaimer:</b> This report is generated by StructuraX using simplified linear mass-spring-damper "
            "and polynomial equation models for university-level study in Theory of Equations II. It is NOT a professional "
            "structural engineering assessment, building code compliance check, or real-world bridge safety certification.",
            disc_style,
        )]],
        colWidths=[17.8 * cm],
    )
    disc_box.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#fffbeb")),
                ("BOX", (0, 0), (-1, -1), 0.75, colors.HexColor("#f59e0b")),
                ("PADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(disc_box)
    story.append(Spacer(1, 0.1 * cm))
    story.append(HRFlowable(width="100%", thickness=0.4, color=BORDER_COL))

    doc.build(story, onFirstPage=_make_footer, onLaterPages=_make_footer)
    buf.seek(0)
    return buf
