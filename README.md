# STRUCTURAX
### Smart Structural Analysis & Polynomial Simulation

**Project Title:** An Interactive Structural Stability and Polynomial Equation Transformation Simulator for Civil Engineering Applications.

Built for university-level **Theory of Equations II** demonstrations, STRUCTURAX connects polynomial equations, exact symbolic roots, algebraic transformations, complex conjugate pairs, and simplified structural vibration stability models.

## Architecture

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide React, Three.js, Plotly.js, Framer Motion
- **Backend:** Python Flask REST API + CORS
- **Mathematics:** SymPy (exact symbolic math), NumPy, SciPy (`solve_ivp` ODE integration)
- **PDF Reports:** ReportLab + Matplotlib (high-DPI embedded plots from live calculated results)
- **Database:** SQLite by default (`backend/structurax.db`), with a clean repository layer ready for MySQL (`STRUCTURAX_DB_BACKEND=mysql`)

## Modules

1. **Landing Page** — Animated 3D cable-stayed bridge blueprint (Three.js), floating equations, feature cards, and quick-load samples.
2. **Overview Dashboard** — Live telemetry cards, complex plane preview, displacement response, sample library, and SQLite simulation history.
3. **Structure Designer** — Interactive 3D CAD viewer for Simple Beam, Bridge Structure, Multi-Floor Building Frame (1–5 storeys), and Mass-Spring-Damper models.
4. **Equation Formation** — Form `ms² + cs + k = 0` from structural parameters or build arbitrary polynomials up to degree 5.
5. **Root Analyzer** — Exact rational, irrational, repeated, imaginary, and complex conjugate roots with multiplicities, Vieta's relations, Routh-Hurwitz check, and interactive Plotly graphs.
6. **Transformation Lab** — True algebraic polynomial transformations: Reciprocal (`α → 1/α` with explicit zero-root degree reduction), Negative (`α → −α`), Shifting (`α → α + a`), and Scaling (`α → kα`).
7. **Stability Analyzer** — Solves `m(d²x/dt²) + c(dx/dt) + kx = F`, classifies Stable / Marginally Stable / Unstable and damping regimes (`ωₙ`, `ζ`), and plots time response with velocity overlay.
8. **Live Visualization Studio** — Synchronized 3D structure viewport and Plotly graphs updating dynamically as parameters change.
9. **Report Generator** — Downloadable PDF reports (ReportLab) and printable view containing actual calculated data and plots.
10. **Settings** — Precision, default variable, animation speed, author metadata, and history management.

## Running Locally

### Option 1 — Quick Launcher (Windows PowerShell)
```powershell
.\start.ps1
```

### Option 2 — Manual Start
**Backend (port 5000):**
```powershell
cd backend
py -3.14 -m pip install -r requirements.txt
py -3.14 app.py
```

**Frontend (port 5173):**
```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

## Verification Tests
```powershell
py -3.14 backend/tests/test_api.py
```

## Educational Disclaimer
StructuraX uses simplified linear mass-spring-damper and polynomial models for academic study in Theory of Equations II. It is **not** a professional structural engineering assessment or real-world bridge safety certification.
