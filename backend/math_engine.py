import math
import re
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
import sympy as sp
from scipy.integrate import solve_ivp

SUPERSCRIPT_MAP = str.maketrans({
    "⁰": "0",
    "¹": "1",
    "²": "2",
    "³": "3",
    "⁴": "4",
    "⁵": "5",
    "⁶": "6",
    "⁷": "7",
    "⁸": "8",
    "⁹": "9",
    "−": "-",
    "–": "-",
    "—": "-",
    "×": "*",
    "·": "*",
})

SUPERSCRIPT_DIGITS = str.maketrans({
    "0": "⁰",
    "1": "¹",
    "2": "²",
    "3": "³",
    "4": "⁴",
    "5": "⁵",
    "6": "⁶",
    "7": "⁷",
    "8": "⁸",
    "9": "⁹",
})

EDUCATIONAL_DISCLAIMER = (
    "Educational Notice: StructuraX uses simplified mass-spring-damper and linear "
    "polynomial models for academic study in Theory of Equations II. Results are NOT "
    "a professional structural engineering assessment, building code check, or "
    "real-world bridge safety certification."
)

TOL = 1e-8


def _to_sup(n: int) -> str:
    return str(n).translate(SUPERSCRIPT_DIGITS)


def _clean_float(val: float, tol: float = 1e-10) -> float:
    if abs(val) < tol:
        return 0.0
    if abs(val - round(val)) < tol:
        return float(round(val))
    return float(val)


def _fmt_num(val: float, precision: int = 4) -> str:
    v = _clean_float(float(val))
    if v == 0.0:
        return "0"
    if abs(v - round(v)) < 1e-9:
        return str(int(round(v)))
    if abs(v) >= 1e5 or (abs(v) < 1e-3 and v != 0):
        return f"{v:.{max(2, precision - 1)}e}"
    return f"{v:.{precision}f}".rstrip("0").rstrip(".")


def _sympy_to_exact_num(value: Any) -> sp.Expr:
    """Safely convert int/float/str/Expr to a clean SymPy exact Rational where sensible."""
    if isinstance(value, sp.Expr):
        return sp.nsimplify(value, rational=False)
    if isinstance(value, bool):
        raise ValueError("Boolean value is not a valid number.")
    if isinstance(value, int):
        return sp.Integer(value)
    if isinstance(value, float):
        if not math.isfinite(value):
            raise ValueError("Non-finite number provided.")
        if abs(value - round(value)) < 1e-12:
            return sp.Integer(int(round(value)))
        return sp.Rational(str(round(value, 10))).limit_denominator(10**6)
    if isinstance(value, str):
        s = value.strip().translate(SUPERSCRIPT_MAP)
        if not s:
            raise ValueError("Empty numeric value.")
        s = s.replace("^", "**")
        expr = sp.sympify(s)
        if not expr.is_number:
            raise ValueError(f"Expected a numeric value, got '{value}'.")
        return expr
    raise ValueError(f"Unsupported numeric type: {type(value).__name__}")


def normalize_equation_string(expr_str: str) -> Tuple[str, str]:
    """Normalize user polynomial equation string and detect variable name."""
    raw = (expr_str or "").strip()
    if not raw:
        raise ValueError("Polynomial equation cannot be empty.")

    raw = raw.replace("−", "-").replace("–", "-").replace("—", "-")
    raw = raw.replace("×", "*").replace("·", "*")
    raw = re.sub(
        r"([A-Za-zλ\)\]])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)",
        lambda m: f"{m.group(1)}**{m.group(2).translate(SUPERSCRIPT_MAP)}",
        raw,
    )
    raw = raw.replace("^", "**")

    # Remove trailing '= 0' or move RHS to LHS if '=' present
    if "=" in raw:
        parts = raw.split("=")
        if len(parts) != 2:
            raise ValueError("Equation may contain at most one '=' sign.")
        lhs, rhs = parts[0].strip(), parts[1].strip()
        if not lhs or not rhs:
            raise ValueError("Both sides of '=' must be non-empty.")
        s = f"({lhs}) - ({rhs})"
    else:
        s = raw

    # Detect variable (prefer x, s, t, y, z, λ)
    var_candidates = re.findall(r"[A-Za-zλ]+", s)
    reserved = {"sqrt", "sin", "cos", "tan", "exp", "log", "abs", "pi", "e", "i", "I"}
    found_vars = [v for v in var_candidates if v not in reserved]
    if not found_vars:
        var_name = "x"
    else:
        var_name = found_vars[0]
        unique_vars = sorted(set(found_vars))
        if len(unique_vars) > 1:
            raise ValueError(
                f"Please enter a univariate polynomial (found variables: {', '.join(unique_vars)})."
            )

    # Replace Unicode lambda with safe ascii name during parsing
    if var_name == "λ":
        s = s.replace("λ", "lam")
        var_name = "lam"

    # Insert implicit multiplication carefully (e.g. 6x -> 6*x, 2(x+1) -> 2*(x+1), )( -> )*(, x( -> x*()
    v_esc = re.escape(var_name)
    s = re.sub(rf"(\d)\s*({v_esc})\b", r"\1*\2", s)
    s = re.sub(r"(\d)\s*\(", r"\1*(", s)
    s = re.sub(r"\)\s*\(", r")*(", s)
    s = re.sub(rf"\)\s*({v_esc})\b", r")*\1", s)
    s = re.sub(rf"(\d)\s*sqrt\b", r"\1*sqrt", s)
    s = re.sub(rf"({v_esc})\s*\(", r"\1*(", s)

    return s, var_name


def format_poly_unicode(coeffs: List[sp.Expr], variable: str = "x", include_eq_zero: bool = True) -> str:
    """Format descending coefficients into clean Unicode polynomial text."""
    var = "λ" if variable == "lam" else variable
    deg = len(coeffs) - 1
    terms: List[str] = []

    for idx, raw_c in enumerate(coeffs):
        c = sp.simplify(raw_c)
        if c == 0:
            continue
        p = deg - idx
        is_neg = False
        c_abs = c
        if c.is_real and c < 0:
            is_neg = True
            c_abs = -c

        if c_abs.is_Integer:
            c_str = str(int(c_abs))
        elif c_abs.is_Rational:
            c_str = f"({c_abs.p}/{c_abs.q})" if p > 0 else f"{c_abs.p}/{c_abs.q}"
        else:
            c_float = float(c_abs.evalf())
            c_str = _fmt_num(c_float, 4)

        if p == 0:
            term = c_str
        elif p == 1:
            term = var if c_abs == 1 else f"{c_str}{var}"
        else:
            term = f"{var}{_to_sup(p)}" if c_abs == 1 else f"{c_str}{var}{_to_sup(p)}"

        if not terms:
            terms.append(f"-{term}" if is_neg else term)
        else:
            terms.append(f" - {term}" if is_neg else f" + {term}")

    if not terms:
        poly_str = "0"
    else:
        poly_str = "".join(terms)
    return f"{poly_str} = 0" if include_eq_zero else poly_str


def format_sympy_unicode(expr: sp.Expr) -> str:
    """Format a SymPy expression cleanly for UI display (using √ and i)."""
    e = sp.simplify(expr)
    if e.is_Integer:
        return str(int(e))
    if e.is_Rational:
        return f"{e.p}/{e.q}"
    s = sp.pretty(e, use_unicode=False)
    # Use single-line readable formatting
    re_part, im_part = e.as_real_imag()
    re_part = sp.simplify(re_part)
    im_part = sp.simplify(im_part)

    def _fmt_real(r: sp.Expr) -> str:
        rs = str(sp.simplify(r))
        rs = rs.replace("sqrt(", "√(").replace("**", "^").replace("*", "")
        # Clean √(5) -> √5
        rs = re.sub(r"√\((\d+)\)", r"√\1", rs)
        return rs

    if im_part == 0:
        return _fmt_real(re_part)

    im_abs = sp.simplify(-im_part if (im_part.is_real and im_part < 0) else im_part)
    im_neg = bool(im_part.is_real and im_part < 0)

    if im_abs == 1:
        im_str = "i"
    elif im_abs.is_Rational and not im_abs.is_Integer:
        im_str = f"({im_abs.p}/{im_abs.q})i"
    elif isinstance(im_abs, (sp.Add,)):
        im_str = f"({_fmt_real(im_abs)})i"
    else:
        im_str = f"{_fmt_real(im_abs)}i"

    if re_part == 0:
        return f"-{im_str}" if im_neg else im_str
    sign = " - " if im_neg else " + "
    return f"{_fmt_real(re_part)}{sign}{im_str}"


def build_polynomial(
    coefficients: Optional[List[Any]] = None,
    equation: Optional[str] = None,
    variable: str = "x",
    max_degree: int = 5,
) -> Tuple[sp.Poly, sp.Symbol, List[sp.Expr], str]:
    """Build a SymPy Poly from either descending coefficients or an equation string."""
    if equation is not None and str(equation).strip():
        norm, detected_var = normalize_equation_string(str(equation))
        sym_name = variable if (variable and variable in ("x", "s", "y", "z", "t")) and detected_var == "x" else detected_var
        if sym_name == "lam":
            sym = sp.Symbol("lam")
        else:
            sym = sp.Symbol(detected_var)
        locals_map = {
            detected_var: sym,
            "sqrt": sp.sqrt,
            "pi": sp.pi,
            "e": sp.E,
            "I": sp.I,
            "i": sp.I,
        }
        try:
            expr = sp.sympify(norm, locals=locals_map)
            poly = sp.Poly(sp.expand(expr), sym)
        except Exception as exc:
            raise ValueError(f"Could not parse polynomial '{equation}': {exc}") from exc
        if poly.is_zero:
            raise ValueError("Polynomial cannot be identically zero (0 = 0).")
        deg = poly.degree()
        if deg < 1:
            raise ValueError("Polynomial must have degree at least 1 (non-constant).")
        if deg > max_degree:
            raise ValueError(f"Polynomial degree {deg} exceeds supported maximum degree {max_degree}.")
        coeffs = [sp.simplify(c) for c in poly.all_coeffs()]
        disp_var = "λ" if detected_var == "lam" else detected_var
        return poly, sym, coeffs, disp_var

    if coefficients is None or len(coefficients) < 2:
        raise ValueError("Provide at least 2 coefficients (degree ≥ 1) or an equation string.")

    parsed = [_sympy_to_exact_num(c) for c in coefficients]
    # Trim leading zeros
    while len(parsed) > 1 and sp.simplify(parsed[0]) == 0:
        parsed.pop(0)
    deg = len(parsed) - 1
    if deg < 1:
        raise ValueError("Leading coefficients cannot all be zero (degree must be ≥ 1).")
    if deg > max_degree:
        raise ValueError(f"Polynomial degree {deg} exceeds supported maximum degree {max_degree}.")

    disp_var = variable if variable in ("x", "s", "y", "z", "t", "λ") else "x"
    sym_name = "lam" if disp_var == "λ" else disp_var
    sym = sp.Symbol(sym_name)
    expr = sum(parsed[i] * sym ** (deg - i) for i in range(deg + 1))
    poly = sp.Poly(sp.expand(expr), sym)
    return poly, sym, [sp.simplify(c) for c in poly.all_coeffs()], disp_var


def _classify_root_expr(expr: sp.Expr, re_val: float, im_val: float, exact_available: bool) -> str:
    if abs(im_val) < TOL:
        if exact_available:
            e = sp.simplify(expr)
            if e.is_rational:
                return "Rational"
            return "Irrational"
        # Heuristic check for very close integer/simple fraction when fallback numeric
        return "Real (Numerical)"
    if abs(re_val) < TOL:
        return "Purely Imaginary"
    return "Complex"


def _root_sort_key(item: Dict[str, Any]) -> Tuple[int, float, float, float]:
    is_complex = 1 if abs(item["im"]) >= TOL else 0
    return (is_complex, round(item["re"], 8), round(abs(item["im"]), 8), -item["im"])


def _vieta_formulas(coeffs: List[sp.Expr], variable: str = "x") -> List[Dict[str, str]]:
    deg = len(coeffs) - 1
    a0 = sp.simplify(coeffs[0])
    if a0 == 0 or deg < 1:
        return []
    out = []
    # Sum of roots
    s1 = sp.simplify(-coeffs[1] / a0)
    out.append({
        "label": "Sum of roots (∑αᵢ)",
        "formula": f"-a₁ / a₀ = {format_sympy_unicode(s1)}",
        "value": _fmt_num(float(s1.evalf()), 5) if s1.is_real else format_sympy_unicode(s1),
    })
    # Product of roots
    prod = sp.simplify(((-1) ** deg) * coeffs[-1] / a0)
    out.append({
        "label": "Product of roots (∏αᵢ)",
        "formula": f"(-1)^{deg} · a_{deg} / a₀ = {format_sympy_unicode(prod)}",
        "value": _fmt_num(float(prod.evalf()), 5) if prod.is_real else format_sympy_unicode(prod),
    })
    if deg >= 3:
        s2 = sp.simplify(coeffs[2] / a0)
        out.append({
            "label": "Sum of pairwise products (∑αᵢαⱼ)",
            "formula": f"a₂ / a₀ = {format_sympy_unicode(s2)}",
            "value": _fmt_num(float(s2.evalf()), 5) if s2.is_real else format_sympy_unicode(s2),
        })
    return out


def _generate_root_steps(
    poly: sp.Poly,
    sym: sp.Symbol,
    coeffs: List[sp.Expr],
    roots_data: List[Dict[str, Any]],
    variable: str,
) -> List[str]:
    deg = len(coeffs) - 1
    steps: List[str] = []
    eq_str = format_poly_unicode(coeffs, variable, include_eq_zero=True)
    steps.append(f"Start with the degree-{deg} polynomial equation: {eq_str}")

    if deg == 1:
        a, b = coeffs
        steps.append(f"Linear form a·{variable} + b = 0 with a = {format_sympy_unicode(a)}, b = {format_sympy_unicode(b)}.")
        steps.append(f"Solve directly: {variable} = -b / a = {roots_data[0]['exact']}.")
    elif deg == 2:
        a, b, c = coeffs
        disc = sp.simplify(b**2 - 4 * a * c)
        disc_val = float(disc.evalf()) if disc.is_real else None
        steps.append(
            f"Identify quadratic coefficients: a = {format_sympy_unicode(a)}, b = {format_sympy_unicode(b)}, c = {format_sympy_unicode(c)}."
        )
        steps.append(f"Compute discriminant Δ = b² - 4ac = ({format_sympy_unicode(b)})² - 4({format_sympy_unicode(a)})({format_sympy_unicode(c)}) = {format_sympy_unicode(disc)}.")
        if disc_val is not None:
            if disc_val > TOL:
                steps.append("Since Δ > 0, there are two distinct real roots.")
            elif abs(disc_val) <= TOL:
                steps.append("Since Δ = 0, there is one repeated real root (multiplicity 2).")
            else:
                steps.append("Since Δ < 0, there is a complex conjugate pair of roots.")
        steps.append(f"Apply the quadratic formula {variable} = (-b ± √Δ) / (2a).")
    else:
        factored = sp.factor(poly.as_expr())
        fact_str = str(factored).replace("**", "^").replace("*", "·").replace("lam", "λ")
        steps.append(f"Attempt exact algebraic factorization over ℚ: {fact_str} = 0.")
        rat_roots = [r["exact"] for r in roots_data if r["classification"] == "Rational"]
        if rat_roots:
            steps.append(
                f"Rational Root Theorem yields rational root(s): {', '.join(rat_roots)}. Synthetic division reduces the remaining degree."
            )
        complex_roots = [r for r in roots_data if abs(r["im"]) >= TOL]
        if complex_roots:
            steps.append(
                "By the Complex Conjugate Root Theorem (real coefficients), non-real roots appear in conjugate pairs α ± βi."
            )

    repeated = [r for r in roots_data if r["multiplicity"] > 1]
    if repeated:
        rep_desc = ", ".join(f"{r['exact']} (m={r['multiplicity']})" for r in repeated)
        steps.append(f"Repeated root(s) detected: {rep_desc}.")

    all_desc = ", ".join(
        f"{variable} = {r['exact']}" + (f" (mult. {r['multiplicity']})" if r["multiplicity"] > 1 else "")
        for r in roots_data
    )
    steps.append(f"Complete root set ({sum(r['multiplicity'] for r in roots_data)} roots counting multiplicity): {all_desc}.")
    return steps


def _routh_hurwitz_check(coeffs: List[sp.Expr]) -> Dict[str, Any]:
    """Compute simplified Routh-Hurwitz stability summary for real-coefficient polynomials."""
    try:
        vals = [float(sp.simplify(c).evalf()) for c in coeffs]
    except Exception:
        return {"applicable": False, "summary": "Non-real coefficients."}

    if vals[0] < 0:
        vals = [-v for v in vals]

    deg = len(vals) - 1
    all_positive = all(v > TOL for v in vals)
    all_nonneg = all(v >= -TOL for v in vals)

    if deg == 1:
        is_stable = vals[0] > 0 and vals[1] > 0
        summary = "All coefficients strictly positive → strictly stable." if is_stable else "Non-positive coefficient → not asymptotically stable."
        return {"applicable": True, "all_positive_coeffs": all_positive, "hurwitz_stable": is_stable, "summary": summary}

    if deg == 2:
        is_stable = vals[0] > TOL and vals[1] > TOL and vals[2] > TOL
        summary = (
            "a₀, a₁, a₂ > 0 satisfies Routh-Hurwitz necessary & sufficient conditions for stability."
            if is_stable
            else "Missing positive term violates strict Routh-Hurwitz stability criterion."
        )
        return {"applicable": True, "all_positive_coeffs": all_positive, "hurwitz_stable": is_stable, "summary": summary}

    # Build Routh array for deg >= 3
    cols = (deg + 2) // 2
    rows: List[List[float]] = []
    row0 = [vals[i] if i < len(vals) else 0.0 for i in range(0, cols * 2, 2)]
    row1 = [vals[i] if i < len(vals) else 0.0 for i in range(1, cols * 2, 2)]
    rows.append(row0)
    rows.append(row1)
    singular = False
    for r in range(2, deg + 1):
        prev2 = rows[r - 2]
        prev1 = rows[r - 1]
        pivot = prev1[0]
        if abs(pivot) < TOL:
            singular = True
            break
        new_row = []
        for c_idx in range(cols - 1):
            val = (prev1[0] * prev2[c_idx + 1] - prev2[0] * prev1[c_idx + 1]) / pivot
            new_row.append(_clean_float(val))
        new_row.append(0.0)
        rows.append(new_row)

    first_col = [r[0] for r in rows]
    sign_changes = 0
    for i in range(len(first_col) - 1):
        if first_col[i] * first_col[i + 1] < -TOL:
            sign_changes += 1

    hurwitz_stable = (not singular) and all_positive and sign_changes == 0 and all(x > TOL for x in first_col)
    if singular:
        summary = "Zero pivot encountered in Routh array (indicates symmetric/imaginary roots or repeated boundary roots); verify via exact root real parts."
    elif hurwitz_stable:
        summary = "Zero sign changes in Routh first column → all roots lie in the open left-half complex plane."
    else:
        summary = f"Detected {sign_changes} sign change(s) in Routh first column (or non-positive coefficients); verify via root locations."

    row_labels = [f"s^{deg - i}" for i in range(len(rows))]
    formatted_rows = [[round(x, 4) for x in r] for r in rows]

    return {
        "applicable": True,
        "all_positive_coeffs": all_positive,
        "all_nonnegative_coeffs": all_nonneg,
        "first_column": [round(x, 6) for x in first_col],
        "row_labels": row_labels,
        "routh_rows": formatted_rows,
        "sign_changes": sign_changes,
        "hurwitz_stable": hurwitz_stable,
        "summary": summary,
    }


def _descartes_rule_of_signs(coeffs: List[sp.Expr]) -> Dict[str, Any]:
    """Compute Descartes' Rule of Signs for positive and negative real roots."""
    try:
        vals = [float(sp.simplify(c).evalf()) for c in coeffs]
    except Exception:
        return {"applicable": False, "summary": "Requires real coefficients."}

    def count_changes(seq: List[float]) -> int:
        nz = [v for v in seq if abs(v) > TOL]
        changes = 0
        for i in range(len(nz) - 1):
            if nz[i] * nz[i + 1] < 0:
                changes += 1
        return changes

    def possible_counts(k: int) -> List[int]:
        return list(range(k, -1, -2))

    deg = len(vals) - 1
    pos_changes = count_changes(vals)
    neg_vals = [vals[i] * ((-1) ** (deg - i)) for i in range(len(vals))]
    neg_changes = count_changes(neg_vals)

    return {
        "applicable": True,
        "positive_sign_changes": pos_changes,
        "possible_positive": possible_counts(pos_changes),
        "negative_sign_changes": neg_changes,
        "possible_negative": possible_counts(neg_changes),
        "summary": (
            f"P(x) has {pos_changes} sign change(s) ⇒ {', '.join(map(str, possible_counts(pos_changes)))} positive real root(s). "
            f"P(-x) has {neg_changes} sign change(s) ⇒ {', '.join(map(str, possible_counts(neg_changes)))} negative real root(s) (counting multiplicity)."
        ),
    }


def _synthetic_division_tables(coeffs: List[sp.Expr], roots_data: List[Dict[str, Any]], sym: sp.Symbol) -> List[Dict[str, Any]]:
    """Build Horner synthetic division step tables for detected rational roots."""
    if len(coeffs) < 3:
        return []
    tables: List[Dict[str, Any]] = []
    seen = set()
    for r in roots_data:
        if r.get("classification") != "Rational":
            continue
        key = r["exact"]
        if key in seen:
            continue
        seen.add(key)
        try:
            r_val = sp.Rational(r["exact"]) if "/" in r["exact"] else sp.Integer(int(r["exact"]))
        except Exception:
            continue
        top = [sp.simplify(c) for c in coeffs]
        carry: List[str] = ["—"]
        bottom: List[sp.Expr] = [top[0]]
        for idx in range(1, len(top)):
            prod = sp.simplify(bottom[-1] * r_val)
            carry.append(format_sympy_unicode(prod))
            bottom.append(sp.simplify(top[idx] + prod))
        quot_coeffs = bottom[:-1]
        tables.append({
            "root": r["exact"],
            "coeffs": [format_sympy_unicode(c) for c in top],
            "carry": carry,
            "result": [format_sympy_unicode(c) for c in bottom],
            "remainder": format_sympy_unicode(bottom[-1]),
            "quotient": format_poly_unicode(quot_coeffs, str(sym).replace("lam", "λ"), include_eq_zero=False),
        })
        if len(tables) >= 4:
            break
    return tables


def _detect_reciprocal_type(coeffs: List[sp.Expr]) -> Dict[str, Any]:
    """Detect whether a polynomial is self-reciprocal (palindromic / anti-palindromic)."""
    simp = [sp.simplify(c) for c in coeffs]
    rev = list(reversed(simp))
    is_first = all(sp.simplify(a - b) == 0 for a, b in zip(simp, rev))
    is_second = all(sp.simplify(a + b) == 0 for a, b in zip(simp, rev))
    if is_first:
        return {"is_self_reciprocal": True, "type": "First Type (Palindromic)", "note": "aₖ = aₙ₋ₖ: If α is a root, then 1/α is automatically a root too."}
    if is_second:
        return {"is_self_reciprocal": True, "type": "Second Type (Skew-Palindromic)", "note": "aₖ = −aₙ₋ₖ: Roots come in reciprocal pairs (and x = 1 is always a root)."}
    return {"is_self_reciprocal": False, "type": "Standard", "note": "Not self-reciprocal; reciprocal transformation produces a distinct polynomial."}


def analyze_polynomial(
    coefficients: Optional[List[Any]] = None,
    equation: Optional[str] = None,
    variable: str = "x",
    precision: int = 4,
) -> Dict[str, Any]:
    """Full SymPy-backed polynomial formation, root analysis, and stability summary."""
    poly, sym, coeffs, disp_var = build_polynomial(coefficients, equation, variable, max_degree=5)
    deg = poly.degree()

    roots_data: List[Dict[str, Any]] = []
    exact_method = "SymPy Exact Symbolic (sympy.roots)"

    try:
        exact_dict = sp.roots(poly, sym)
        total_found = sum(exact_dict.values())
    except Exception:
        exact_dict = {}
        total_found = 0

    if total_found == deg:
        for r_expr, mult in exact_dict.items():
            r_simp = sp.simplify(r_expr)
            c_val = complex(r_simp.evalf(25))
            re_v = _clean_float(c_val.real)
            im_v = _clean_float(c_val.imag)
            exact_str = format_sympy_unicode(r_simp)
            latex_str = sp.latex(r_simp)
            cls = _classify_root_expr(r_simp, re_v, im_v, True)
            roots_data.append({
                "exact": exact_str,
                "latex": latex_str,
                "re": re_v,
                "im": im_v,
                "re_str": _fmt_num(re_v, precision),
                "im_str": _fmt_num(im_v, precision),
                "decimal": f"{_fmt_num(re_v, precision)}" if abs(im_v) < TOL else (
                    f"{_fmt_num(im_v, precision)}i" if abs(re_v) < TOL else
                    f"{_fmt_num(re_v, precision)} {'+' if im_v >= 0 else '-'} {_fmt_num(abs(im_v), precision)}i"
                ),
                "magnitude": round(math.hypot(re_v, im_v), 6),
                "angle_deg": round(math.degrees(math.atan2(im_v, re_v)), 3),
                "multiplicity": int(mult),
                "classification": cls,
                "is_real": abs(im_v) < TOL,
                "is_repeated": int(mult) > 1,
                "is_conjugate_pair": False,
                "has_zero_value": abs(re_v) < TOL and abs(im_v) < TOL,
            })
    else:
        # High-precision numerical fallback for irreducible quintics etc.
        exact_method = "SymPy High-Precision Numerical (nroots)"
        try:
            nroots = poly.nroots(n=20, maxsteps=200)
        except Exception:
            np_coeffs = [complex(c.evalf()) for c in coeffs]
            nroots = [complex(r) for r in np.roots(np_coeffs)]

        clusters: List[List[complex]] = []
        for nr in nroots:
            cv = complex(nr)
            placed = False
            for cl in clusters:
                if abs(cv - cl[0]) < 1e-6:
                    cl.append(cv)
                    placed = True
                    break
            if not placed:
                clusters.append([cv])

        for cl in clusters:
            avg = sum(cl) / len(cl)
            re_v = _clean_float(avg.real, 1e-7)
            im_v = _clean_float(avg.imag, 1e-7)
            mult = len(cl)
            dec_str = f"{_fmt_num(re_v, precision)}" if abs(im_v) < TOL else (
                f"{_fmt_num(im_v, precision)}i" if abs(re_v) < TOL else
                f"{_fmt_num(re_v, precision)} {'+' if im_v >= 0 else '-'} {_fmt_num(abs(im_v), precision)}i"
            )
            roots_data.append({
                "exact": dec_str,
                "latex": dec_str,
                "re": re_v,
                "im": im_v,
                "re_str": _fmt_num(re_v, precision),
                "im_str": _fmt_num(im_v, precision),
                "decimal": dec_str,
                "magnitude": round(math.hypot(re_v, im_v), 6),
                "angle_deg": round(math.degrees(math.atan2(im_v, re_v)), 3),
                "multiplicity": mult,
                "classification": _classify_root_expr(sp.Float(re_v), re_v, im_v, False),
                "is_real": abs(im_v) < TOL,
                "is_repeated": mult > 1,
                "is_conjugate_pair": False,
                "has_zero_value": abs(re_v) < TOL and abs(im_v) < TOL,
            })

    roots_data.sort(key=_root_sort_key)

    # Flag complex conjugate pairs
    for i, r in enumerate(roots_data):
        if not r["is_real"]:
            for j, other in enumerate(roots_data):
                if i != j and abs(r["re"] - other["re"]) < 1e-5 and abs(r["im"] + other["im"]) < 1e-5:
                    r["is_conjugate_pair"] = True
                    break

    real_count_total = sum(r["multiplicity"] for r in roots_data if r["is_real"])
    complex_count_total = sum(r["multiplicity"] for r in roots_data if not r["is_real"])
    repeated_count = sum(1 for r in roots_data if r["is_repeated"])
    conjugate_pairs = complex_count_total // 2 if all(r["is_conjugate_pair"] for r in roots_data if not r["is_real"]) else 0

    # Stability based on real parts of characteristic roots
    max_re = max(r["re"] for r in roots_data)
    has_positive = any(r["re"] > TOL for r in roots_data)
    has_imaginary_axis = any(abs(r["re"]) <= TOL for r in roots_data)
    repeated_on_axis = any(abs(r["re"]) <= TOL and r["multiplicity"] > 1 for r in roots_data)

    if has_positive or repeated_on_axis:
        stability_status = "Unstable"
    elif has_imaginary_axis:
        stability_status = "Marginally Stable"
    else:
        stability_status = "Stable"

    # Build polynomial evaluation curve data for real-line graph
    real_re_vals = [r["re"] for r in roots_data]
    x_min = min(real_re_vals) - 2.0 if real_re_vals else -5.0
    x_max = max(real_re_vals) + 2.0 if real_re_vals else 5.0
    if abs(x_max - x_min) < 4.0:
        mid = (x_min + x_max) / 2.0
        x_min, x_max = mid - 3.0, mid + 3.0

    xs = np.linspace(x_min, x_max, 240)
    np_coeffs_real = [float(c.evalf()) if c.is_real else float(sp.re(c).evalf()) for c in coeffs]
    ys = np.polyval(np_coeffs_real, xs)

    # Structural match hint for quadratic characteristic equations
    structural_hint = None
    if deg == 2 and all(c.is_real for c in coeffs):
        m, c_v, k = [float(v.evalf()) for v in coeffs]
        if m > 0:
            structural_hint = {
                "applicable": True,
                "m": m,
                "c": c_v,
                "k": k,
                "equation": f"{_fmt_num(m)}s² + {_fmt_num(c_v)}s + {_fmt_num(k)} = 0",
                "interpretation": "Matches a 1-DOF mass-spring-damper characteristic equation ms² + cs + k = 0.",
            }

    steps = _generate_root_steps(poly, sym, coeffs, roots_data, disp_var)
    vieta = _vieta_formulas(coeffs, disp_var)
    routh = _routh_hurwitz_check(coeffs)
    # Include Routh 2-row table for quadratics as well
    if deg == 2 and routh.get("applicable") and "routh_rows" not in routh:
        v0, v1, v2 = [float(sp.simplify(c).evalf()) for c in coeffs]
        if v0 < 0:
            v0, v1, v2 = -v0, -v1, -v2
        routh["row_labels"] = ["s^2", "s^1", "s^0"]
        routh["routh_rows"] = [[round(v0, 4), round(v2, 4)], [round(v1, 4), 0.0], [round(v2, 4), 0.0]]
        routh["first_column"] = [round(v0, 4), round(v1, 4), round(v2, 4)]
        sc = 0
        for ii in range(2):
            if routh["first_column"][ii] * routh["first_column"][ii + 1] < -TOL:
                sc += 1
        routh["sign_changes"] = sc
    descartes = _descartes_rule_of_signs(coeffs)
    synthetic = _synthetic_division_tables(coeffs, roots_data, sym)
    recip_info = _detect_reciprocal_type(coeffs)

    return {
        "variable": disp_var,
        "degree": deg,
        "equation": format_poly_unicode(coeffs, disp_var, include_eq_zero=True),
        "expression": format_poly_unicode(coeffs, disp_var, include_eq_zero=False),
        "latex": sp.latex(poly.as_expr()) + " = 0",
        "coefficients": [float(c.evalf()) if c.is_real else str(c) for c in coeffs],
        "coefficients_exact": [format_sympy_unicode(c) for c in coeffs],
        "roots": roots_data,
        "real_root_count": real_count_total,
        "complex_root_count": complex_count_total,
        "distinct_root_count": len(roots_data),
        "repeated_root_count": repeated_count,
        "conjugate_pair_count": conjugate_pairs,
        "max_real_part": round(max_re, 6),
        "stability_status": stability_status,
        "method": exact_method,
        "vieta": vieta,
        "routh_hurwitz": routh,
        "descartes": descartes,
        "synthetic_division": synthetic,
        "reciprocal_info": recip_info,
        "steps": steps,
        "structural_hint": structural_hint,
        "curve": {
            "x": [round(float(v), 5) for v in xs],
            "y": [round(float(v), 5) for v in ys],
        },
        "disclaimer": EDUCATIONAL_DISCLAIMER,
    }


def transform_polynomial(
    transformation: str,
    coefficients: Optional[List[Any]] = None,
    equation: Optional[str] = None,
    parameter: Any = None,
    variable: str = "x",
    precision: int = 4,
) -> Dict[str, Any]:
    """Perform true algebraic polynomial root transformations via SymPy."""
    t_type = (transformation or "").strip().lower()
    if t_type not in ("reciprocal", "negative", "shift", "shifting", "scale", "scaling"):
        raise ValueError("Transformation must be one of: reciprocal, negative, shift, scale.")

    poly_orig, sym_orig, coeffs_orig, disp_var = build_polynomial(coefficients, equation, variable, max_degree=5)
    orig_analysis = analyze_polynomial(coefficients=coeffs_orig, variable=disp_var, precision=precision)
    deg_orig = poly_orig.degree()

    y = sp.Symbol("lam" if disp_var == "λ" else disp_var)
    p_expr = poly_orig.as_expr()
    steps: List[str] = []
    param_val: Optional[sp.Expr] = None
    param_display = ""
    degree_changed = False
    zero_root_count = 0
    zero_root_note = ""
    rule_label = ""
    substitution_desc = ""

    if t_type == "reciprocal":
        rule_label = "Reciprocal Transformation (α → 1/α)"
        substitution_desc = f"Substitute {disp_var} = 1/y and clear denominators"
        steps.append(f"Original equation: P({disp_var}) = {orig_analysis['equation']}")

        # Factor out any x^r zero roots explicitly
        while zero_root_count < deg_orig and sp.simplify(coeffs_orig[-(zero_root_count + 1)]) == 0:
            zero_root_count += 1

        if zero_root_count > 0:
            degree_changed = True
            q_expr = sp.simplify(p_expr / (sym_orig ** zero_root_count))
            q_poly = sp.Poly(sp.expand(q_expr), sym_orig)
            q_deg = q_poly.degree()
            zero_root_note = (
                f"Detected {zero_root_count} zero root(s) ({disp_var} = 0 with multiplicity {zero_root_count}). "
                f"Since 1/0 is undefined, factor out {disp_var}{_to_sup(zero_root_count) if zero_root_count > 1 else ''} first: "
                f"P({disp_var}) = {disp_var}{_to_sup(zero_root_count) if zero_root_count > 1 else ''} · Q({disp_var}). "
                f"Applying α → 1/α to Q({disp_var}) reduces the transformed polynomial degree from {deg_orig} to {q_deg}."
            )
            steps.append(zero_root_note)
            if q_deg == 0:
                raise ValueError(
                    "All roots of this polynomial are zero (x^n = 0). No finite non-zero reciprocal roots exist."
                )
            trans_expr = sp.expand(sp.together(q_expr.subs(sym_orig, 1 / y) * (y ** q_deg)))
            steps.append(f"Substitute {disp_var} = 1/{disp_var} into Q({disp_var}) and multiply by {disp_var}{_to_sup(q_deg) if q_deg > 1 else ''}.")
        else:
            trans_expr = sp.expand(sp.together(p_expr.subs(sym_orig, 1 / y) * (y ** deg_orig)))
            steps.append(
                f"Since P(0) ≠ 0 (no zero roots), substitute {disp_var} → 1/{disp_var} and multiply through by {disp_var}{_to_sup(deg_orig) if deg_orig > 1 else ''}."
            )
            steps.append("Algebraically, reversing the coefficient sequence [a₀, a₁, …, aₙ] → [aₙ, …, a₁, a₀] produces the reciprocal polynomial.")

    elif t_type == "negative":
        rule_label = "Negative Transformation (α → -α)"
        substitution_desc = f"Replace {disp_var} with -{disp_var}: P(-{disp_var}) = 0"
        steps.append(f"Original equation: P({disp_var}) = {orig_analysis['equation']}")
        steps.append(f"For transformed root y = -α, we have α = -y. Substitute {disp_var} → -{disp_var} into P({disp_var}).")
        trans_expr = sp.expand(p_expr.subs(sym_orig, -y))
        steps.append("Alternating powers negate odd-degree terms while keeping even-degree terms unchanged.")

    elif t_type in ("shift", "shifting"):
        t_type = "shift"
        if parameter is None or str(parameter).strip() == "":
            raise ValueError("Shifting transformation requires a shift parameter 'a'.")
        param_val = _sympy_to_exact_num(parameter)
        if not param_val.is_real:
            raise ValueError("Shift parameter 'a' must be a real number.")
        param_display = format_sympy_unicode(param_val)
        rule_label = f"Shifting Transformation (α → α + {param_display})"
        substitution_desc = f"y = α + a ⇒ α = y - a, so form P({disp_var} - ({param_display})) = 0"
        steps.append(f"Original equation: P({disp_var}) = {orig_analysis['equation']}")
        steps.append(
            f"We want roots y = α + ({param_display}). Solving for α gives α = y - ({param_display})."
        )
        steps.append(f"Substitute {disp_var} → {disp_var} - ({param_display}) into P({disp_var}) and expand binomially.")
        trans_expr = sp.expand(p_expr.subs(sym_orig, y - param_val))

    else:  # scale / scaling
        t_type = "scale"
        if parameter is None or str(parameter).strip() == "":
            raise ValueError("Scaling transformation requires a scale factor 'k'.")
        param_val = _sympy_to_exact_num(parameter)
        if not param_val.is_real:
            raise ValueError("Scale factor 'k' must be a real number.")
        if sp.simplify(param_val) == 0:
            raise ValueError("Scale factor 'k' cannot be zero (k = 0 collapses all roots to 0).")
        param_display = format_sympy_unicode(param_val)
        rule_label = f"Scaling Transformation (α → {param_display}·α)"
        substitution_desc = f"y = kα ⇒ α = y/k, so form kⁿ·P({disp_var}/k) = 0"
        steps.append(f"Original equation: P({disp_var}) = {orig_analysis['equation']}")
        steps.append(
            f"We want roots y = ({param_display})·α. Solving for α gives α = y / ({param_display})."
        )
        steps.append(
            f"Substitute {disp_var} → {disp_var}/({param_display}) and multiply by ({param_display}){_to_sup(deg_orig) if deg_orig > 1 else ''} to clear fractions (multiply coefficient of x^(n-j) by k^j)."
        )
        trans_expr = sp.expand(sp.together(p_expr.subs(sym_orig, y / param_val) * (param_val ** deg_orig)))

    trans_poly = sp.Poly(trans_expr, y)
    # Normalize leading sign only? Keep true algebraic polynomial sign, unless dividing out common integer factor is cleaner — keep true algebraic form so e.g. P(-x) is exact!
    # For scaling with negative k or reciprocal, note coefficient correspondence cleanly.
    trans_coeffs = [sp.simplify(c) for c in trans_poly.all_coeffs()]
    trans_analysis = analyze_polynomial(coefficients=trans_coeffs, variable=disp_var, precision=precision)
    steps.append(f"Transformed polynomial equation: Q({disp_var}) = {trans_analysis['equation']}")

    # Build coefficient comparison table (aligned by power)
    max_d = max(deg_orig, trans_analysis["degree"])
    coeff_comparison = []
    for p in range(max_d, -1, -1):
        orig_idx = deg_orig - p
        trans_idx = trans_analysis["degree"] - p
        o_str = format_sympy_unicode(coeffs_orig[orig_idx]) if 0 <= orig_idx <= deg_orig else "0"
        t_str = format_sympy_unicode(trans_coeffs[trans_idx]) if 0 <= trans_idx <= trans_analysis["degree"] else "0"
        coeff_comparison.append({"power": p, "term": f"{disp_var}{_to_sup(p)}" if p > 1 else (disp_var if p == 1 else "const"), "original": o_str, "transformed": t_str})

    # Build root mapping arrows for Plotly visualization
    root_pairs = []
    for r in orig_analysis["roots"]:
        z = complex(r["re"], r["im"])
        if t_type == "reciprocal":
            if abs(z) < TOL:
                root_pairs.append({
                    "original_exact": r["exact"],
                    "transformed_exact": "Undefined (∞)",
                    "orig_re": r["re"],
                    "orig_im": r["im"],
                    "trans_re": None,
                    "trans_im": None,
                    "omitted": True,
                })
                continue
            zt = 1 / z
        elif t_type == "negative":
            zt = -z
        elif t_type == "shift":
            zt = z + complex(float(param_val.evalf()), 0.0)
        else:
            zt = z * complex(float(param_val.evalf()), 0.0)

        # Match to exact transformed root string
        matched = min(
            trans_analysis["roots"],
            key=lambda tr: abs(complex(tr["re"], tr["im"]) - zt),
        )
        root_pairs.append({
            "original_exact": r["exact"],
            "transformed_exact": matched["exact"],
            "orig_re": r["re"],
            "orig_im": r["im"],
            "trans_re": matched["re"],
            "trans_im": matched["im"],
            "omitted": False,
        })

    return {
        "transformation": t_type,
        "rule_label": rule_label,
        "parameter": float(param_val.evalf()) if param_val is not None else None,
        "parameter_display": param_display,
        "substitution": substitution_desc,
        "degree_changed": degree_changed,
        "zero_root_count": zero_root_count,
        "zero_root_note": zero_root_note,
        "reciprocal_info": orig_analysis.get("reciprocal_info"),
        "original": orig_analysis,
        "transformed": trans_analysis,
        "coefficient_comparison": coeff_comparison,
        "root_pairs": root_pairs,
        "steps": steps,
        "disclaimer": EDUCATIONAL_DISCLAIMER,
    }


def analyze_stability(
    mass: Any = 10.0,
    damping: Any = 20.0,
    stiffness: Any = 100.0,
    force: Any = 0.0,
    force_freq: Any = 0.0,
    x0: Any = 1.0,
    v0: Any = 0.0,
    duration: Any = 6.0,
    structure_type: str = "msd",
    floors: int = 1,
    precision: int = 4,
) -> Dict[str, Any]:
    """Full structural stability & vibration response analysis using SymPy + SciPy."""
    m = float(mass)
    c = float(damping)
    k = float(stiffness)
    f_ext = float(force)
    omega_f = max(0.0, float(force_freq or 0.0))
    init_x = float(x0)
    init_v = float(v0)
    t_end = float(duration)
    floors = max(1, min(int(floors), 5))

    if not all(math.isfinite(v) for v in (m, c, k, f_ext, init_x, init_v, t_end)):
        raise ValueError("All engineering parameters must be finite numbers.")
    if m <= 0:
        raise ValueError("Mass (m) must be strictly greater than 0 kg.")
    if t_end <= 0 or t_end > 60:
        raise ValueError("Simulation duration must be between 0.1 and 60 seconds.")

    # Effective characteristic polynomial ms^2 + cs + k = 0
    poly_res = analyze_polynomial(coefficients=[m, c, k], variable="s", precision=precision)
    roots = poly_res["roots"]
    stability_status = poly_res["stability_status"]

    omega_n: Optional[float] = None
    freq_hz: Optional[float] = None
    period_s: Optional[float] = None
    c_crit: Optional[float] = None
    zeta: Optional[float] = None
    omega_d: Optional[float] = None
    damping_regime = "Non-Oscillatory / Singular"
    regime_explanation = ""

    if k > 0:
        omega_n = math.sqrt(k / m)
        freq_hz = omega_n / (2.0 * math.pi)
        period_s = (2.0 * math.pi) / omega_n
        c_crit = 2.0 * math.sqrt(m * k)
        zeta = c / c_crit

        if abs(zeta) < 1e-6:
            damping_regime = "Undamped"
            omega_d = omega_n
            regime_explanation = "No energy dissipation (ζ = 0). Purely imaginary conjugate roots cause sustained harmonic oscillation forever."
        elif zeta < 0:
            damping_regime = "Negatively Damped"
            if abs(zeta) < 1:
                omega_d = omega_n * math.sqrt(1 - zeta**2)
            regime_explanation = "Negative damping injects energy into the system (ζ < 0). Characteristic roots have positive real parts → growing unstable oscillations."
        elif zeta < 1.0 - 1e-6:
            damping_regime = "Underdamped"
            omega_d = omega_n * math.sqrt(1.0 - zeta**2)
            regime_explanation = "Damping is below critical level (0 < ζ < 1). Complex conjugate roots with negative real part produce decaying oscillations."
        elif abs(zeta - 1.0) <= 1e-6:
            damping_regime = "Critically Damped"
            omega_d = 0.0
            regime_explanation = "Damping equals critical threshold (ζ = 1). Repeated negative real root returns the structure to equilibrium fastest without oscillation."
        else:
            damping_regime = "Overdamped"
            omega_d = 0.0
            regime_explanation = "Heavy damping (ζ > 1). Two distinct negative real roots return the structure smoothly to equilibrium with no oscillation."
    elif k == 0:
        damping_regime = "Zero Stiffness (Rigid-Body)"
        regime_explanation = "Zero restoring stiffness (k = 0) produces a characteristic root at s = 0 (marginally stable drift or unstable under force)."
    else:
        damping_regime = "Negative Stiffness (Buckling)"
        regime_explanation = "Negative stiffness (k < 0) creates a positive real characteristic root, representing structural buckling/divergence (unstable)."

    # Choose an intelligent auto-duration if user didn't specify something very far off
    t_eval = np.linspace(0.0, t_end, 360)

    def force_at(tv: float) -> float:
        if f_ext == 0.0:
            return 0.0
        if omega_f > 0.0:
            return f_ext * math.sin(omega_f * tv)
        return f_ext

    def ode(tv: float, state: List[float]) -> List[float]:
        pos, vel = state
        acc = (force_at(tv) - c * vel - k * pos) / m
        return [vel, acc]

    sol = solve_ivp(
        ode,
        (0.0, t_end),
        [init_x, init_v],
        t_eval=t_eval,
        method="RK45",
        rtol=1e-7,
        atol=1e-9,
    )

    disp = np.clip(sol.y[0], -1e6, 1e6)
    vel = np.clip(sol.y[1], -1e6, 1e6)
    f_arr = np.array([force_at(float(tv)) for tv in t_eval])
    acc = np.clip((f_arr - c * vel - k * disp) / m, -1e6, 1e6)

    static_def = (f_ext / k) if (k > 0 and omega_f == 0.0) else 0.0

    # Envelope curve for underdamped / undamped free vibration
    env_upper: List[Optional[float]] = []
    env_lower: List[Optional[float]] = []
    if omega_f == 0.0 and omega_n is not None and zeta is not None and -0.5 < zeta < 1.0:
        amp0 = math.hypot(init_x - static_def, (init_v + zeta * omega_n * (init_x - static_def)) / max(omega_d or omega_n, 1e-6))
        for tv in t_eval:
            e = min(amp0 * math.exp(-zeta * omega_n * float(tv)), 1e6)
            env_upper.append(round(static_def + e, 6))
            env_lower.append(round(static_def - e, 6))

    # Frequency response / Resonance curve (Dynamic Amplification Factor DAF vs r = ω/ωₙ)
    freq_response = None
    if omega_n is not None and zeta is not None and zeta >= 0.0:
        r_vals = np.linspace(0.0, 2.5, 160)
        daf_vals = []
        phase_vals = []
        for rv in r_vals:
            denom = math.hypot(1.0 - rv * rv, 2.0 * zeta * rv)
            daf = min(20.0, 1.0 / max(denom, 0.05))
            phase_deg = math.degrees(math.atan2(2.0 * zeta * rv, 1.0 - rv * rv))
            daf_vals.append(round(daf, 4))
            phase_vals.append(round(phase_deg, 2))
        freq_response = {
            "r": [round(float(v), 4) for v in r_vals],
            "omega": [round(float(v * omega_n), 4) for v in r_vals],
            "daf": daf_vals,
            "phase_deg": phase_vals,
            "current_r": round(omega_f / omega_n, 4) if omega_f > 0 else None,
            "peak_daf": round(max(daf_vals), 4),
        }

    # Root Locus Damping Sweep (c from 0 to 2.2*c_crit)
    root_locus = None
    if k > 0 and c_crit is not None:
        c_max = max(c_crit * 2.2, abs(c) * 1.25, 10.0)
        c_grid = np.linspace(0.0, c_max, 110)
        br1_re, br1_im, br2_re, br2_im, c_list, z_list = [], [], [], [], [], []
        for cv in c_grid:
            rs = np.roots([m, float(cv), k])
            rs = sorted(rs, key=lambda z: (round(z.real, 8), z.imag))
            br1_re.append(round(float(rs[0].real), 5))
            br1_im.append(round(float(rs[0].imag), 5))
            br2_re.append(round(float(rs[1].real), 5))
            br2_im.append(round(float(rs[1].imag), 5))
            c_list.append(round(float(cv), 3))
            z_list.append(round(float(cv / c_crit), 4))
        root_locus = {
            "c": c_list,
            "zeta": z_list,
            "branch1_re": br1_re,
            "branch1_im": br1_im,
            "branch2_re": br2_re,
            "branch2_im": br2_im,
            "current_roots": [{"re": r["re"], "im": r["im"], "exact": r["exact"]} for r in roots],
        }

    # Multi-floor building frame modal analysis (for n >= 2 floors)
    modal_info = None
    if structure_type == "building" and floors >= 2:
        # Uniform shear-building mass & stiffness matrices M, K
        M = np.eye(floors) * m
        K = np.zeros((floors, floors))
        for i in range(floors):
            K[i, i] = 2 * k if i < floors - 1 else k
            if i > 0:
                K[i, i - 1] = -k
            if i < floors - 1:
                K[i, i + 1] = -k
        # Undamped generalized eigenvalue problem det(K - λM) = 0, λ = ω²
        eigvals, eigvecs = np.linalg.eigh(np.linalg.inv(M) @ K)
        eigvals = np.sort(np.real(eigvals))
        # Build exact characteristic polynomial in λ = ω² (degree = floors <= 5!)
        lam_sym = sp.Symbol("lam")
        M_sp = sp.eye(floors) * _sympy_to_exact_num(m)
        K_sp = sp.zeros(floors, floors)
        k_sp = _sympy_to_exact_num(k)
        for i in range(floors):
            K_sp[i, i] = 2 * k_sp if i < floors - 1 else k_sp
            if i > 0:
                K_sp[i, i - 1] = -k_sp
            if i < floors - 1:
                K_sp[i, i + 1] = -k_sp
        char_poly = sp.Poly((K_sp - lam_sym * M_sp).det(), lam_sym)
        char_coeffs = [format_sympy_unicode(co) for co in char_poly.all_coeffs()]
        modal_info = {
            "floors": floors,
            "characteristic_equation": format_poly_unicode(char_poly.all_coeffs(), "λ", include_eq_zero=True),
            "characteristic_coeffs": char_coeffs,
            "modes": [
                {
                    "mode": idx + 1,
                    "lambda_omega_sq": round(float(val), 4),
                    "omega_rad_s": round(float(math.sqrt(max(val, 0.0))), 4),
                    "freq_hz": round(float(math.sqrt(max(val, 0.0)) / (2 * math.pi)), 4),
                    "period_s": round(float((2 * math.pi) / math.sqrt(val)), 4) if val > TOL else None,
                    "mode_shape": [round(float(v), 4) for v in eigvecs[:, idx]],
                }
                for idx, val in enumerate(eigvals)
            ],
        }

    # Build engineering interpretation summary
    interpretation = (
        f"System '{structure_type.upper()}' with m = {_fmt_num(m)} kg, c = {_fmt_num(c)} Ns/m, "
        f"k = {_fmt_num(k)} N/m has characteristic equation {poly_res['equation']}. "
        f"Stability status: {stability_status}. Regime: {damping_regime}. {regime_explanation}"
    )

    steps = [
        f"Equation of motion: {_fmt_num(m)}·x''(t) + {_fmt_num(c)}·x'(t) + {_fmt_num(k)}·x(t) = {_fmt_num(f_ext)}.",
        f"Assume homogeneous solution x(t) = e^(st) to obtain characteristic equation: {poly_res['equation']}.",
        f"Solve using SymPy: " + ", ".join(f"s = {r['exact']}" + (f" (mult. {r['multiplicity']})" if r['multiplicity'] > 1 else "") for r in roots) + ".",
    ]
    if omega_n is not None and zeta is not None and c_crit is not None:
        steps.append(f"Natural frequency: ωₙ = √(k/m) = √({_fmt_num(k)}/{_fmt_num(m)}) = {_fmt_num(omega_n)} rad/s ({_fmt_num(freq_hz or 0)} Hz).")
        steps.append(f"Critical damping: c_c = 2√(mk) = {_fmt_num(c_crit)} Ns/m ⇒ Damping ratio ζ = c/c_c = {_fmt_num(zeta)}.")
    steps.append(f"Stability check (Re(s) of all roots): max Re(s) = {_fmt_num(poly_res['max_real_part'])} ⇒ {stability_status}.")

    return {
        "structure_type": structure_type,
        "parameters": {
            "mass": m,
            "damping": c,
            "stiffness": k,
            "force": f_ext,
            "force_freq": omega_f,
            "x0": init_x,
            "v0": init_v,
            "duration": t_end,
            "floors": floors,
        },
        "differential_equation": (
            f"{_fmt_num(m)}·(d²x/dt²) + {_fmt_num(c)}·(dx/dt) + {_fmt_num(k)}·x = {_fmt_num(f_ext)}·sin({_fmt_num(omega_f)}t)"
            if (f_ext != 0.0 and omega_f > 0.0)
            else f"{_fmt_num(m)}·(d²x/dt²) + {_fmt_num(c)}·(dx/dt) + {_fmt_num(k)}·x = {_fmt_num(f_ext)}"
        ),
        "characteristic_equation": poly_res["equation"],
        "polynomial": poly_res,
        "roots": roots,
        "stability_status": stability_status,
        "damping_regime": damping_regime,
        "regime_explanation": regime_explanation,
        "natural_frequency_rad_s": round(omega_n, 5) if omega_n is not None else None,
        "natural_frequency_hz": round(freq_hz, 5) if freq_hz is not None else None,
        "period_s": round(period_s, 5) if period_s is not None else None,
        "critical_damping": round(c_crit, 5) if c_crit is not None else None,
        "damping_ratio": round(zeta, 5) if zeta is not None else None,
        "damped_frequency_rad_s": round(omega_d, 5) if omega_d is not None else None,
        "static_deflection_m": round(static_def, 6),
        "peak_displacement_m": round(float(np.max(np.abs(disp))), 6),
        "time_response": {
            "t": [round(float(v), 5) for v in t_eval],
            "displacement": [round(float(v), 6) for v in disp],
            "velocity": [round(float(v), 6) for v in vel],
            "acceleration": [round(float(v), 6) for v in acc],
            "envelope_upper": env_upper,
            "envelope_lower": env_lower,
        },
        "modal_analysis": modal_info,
        "frequency_response": freq_response,
        "root_locus": root_locus,
        "steps": steps,
        "interpretation": interpretation,
        "disclaimer": EDUCATIONAL_DISCLAIMER,
    }


def compare_damping_regimes(
    mass: Any = 10.0,
    stiffness: Any = 100.0,
    x0: Any = 1.0,
    v0: Any = 0.0,
    duration: Any = 6.0,
) -> Dict[str, Any]:
    """Compare Underdamped, Critically Damped, and Overdamped responses for fixed m and k."""
    m = float(mass)
    k = float(stiffness)
    if m <= 0 or k <= 0:
        raise ValueError("Mass (m) and Stiffness (k) must both be positive for damping regime comparison.")
    c_crit = 2.0 * math.sqrt(m * k)
    specs = [
        ("Underdamped (ζ = 0.25)", 0.25 * c_crit, "#22d3ee"),
        ("Critically Damped (ζ = 1.0)", c_crit, "#34d399"),
        ("Overdamped (ζ = 1.8)", 1.8 * c_crit, "#f59e0b"),
    ]
    series = []
    for label, c_val, color in specs:
        res = analyze_stability(mass=m, damping=c_val, stiffness=k, force=0.0, x0=x0, v0=v0, duration=duration)
        series.append({
            "label": label,
            "damping": round(c_val, 3),
            "zeta": res["damping_ratio"],
            "color": color,
            "t": res["time_response"]["t"],
            "displacement": res["time_response"]["displacement"],
            "roots": [r["exact"] for r in res["roots"]],
        })
    return {
        "mass": m,
        "stiffness": k,
        "critical_damping": round(c_crit, 4),
        "series": series,
    }


def get_sample_library() -> List[Dict[str, Any]]:
    """Return the curated academic sample library requested in the specification."""
    return [
        {
            "id": "cubic-rational",
            "title": "Example 1: Cubic with Distinct Rational Roots",
            "category": "Polynomial Roots",
            "equation": "x³ - 6x² + 11x - 6 = 0",
            "coefficients": [1, -6, 11, -6],
            "variable": "x",
            "expected_roots": "1, 2, 3",
            "description": "Classic textbook monic cubic demonstrating factoring, Rational Root Theorem, and Vieta's formulas.",
            "module": "roots",
        },
        {
            "id": "quadratic-imaginary",
            "title": "Example 2: Purely Imaginary Conjugate Roots",
            "category": "Complex Roots",
            "equation": "x² + 1 = 0",
            "coefficients": [1, 0, 1],
            "variable": "x",
            "expected_roots": "i, -i",
            "description": "Demonstrates marginally stable undamped harmonic oscillation with roots on the imaginary axis.",
            "module": "roots",
        },
        {
            "id": "quadratic-irrational",
            "title": "Example 3: Symmetric Irrational Roots",
            "category": "Irrational Roots",
            "equation": "x² - 5 = 0",
            "coefficients": [1, 0, -5],
            "variable": "x",
            "expected_roots": "√5, -√5",
            "description": "Shows exact symbolic radical roots versus decimal approximations (±2.2361) and real-line symmetry.",
            "module": "roots",
        },
        {
            "id": "msd-underdamped",
            "title": "Example 4: Underdamped Mass-Spring-Damper",
            "category": "Structural Stability",
            "equation": "10s² + 20s + 100 = 0",
            "coefficients": [10, 20, 100],
            "variable": "s",
            "expected_roots": "-1 ± 3i",
            "structure_type": "msd",
            "params": {
                "mass": 10,
                "damping": 20,
                "stiffness": 100,
                "force": 0,
                "x0": 1.0,
                "v0": 0.0,
                "duration": 6.0,
                "floors": 1,
            },
            "description": "Canonical SDOF civil structural model: m = 10 kg, c = 20 Ns/m, k = 100 N/m (ωₙ = √10 rad/s, ζ ≈ 0.3162).",
            "module": "stability",
        },
    ]
