import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Box,
  Calculator,
  ChevronRight,
  FileText,
  FlaskConical,
  Play,
  Sigma,
  Sparkles,
  Waves,
} from 'lucide-react';
import HeroCanvas from '../components/three/HeroCanvas';
import { useSim } from '../context/SimContext';
import { SAMPLE_SIMULATIONS } from '../data/samples';

const FEATURES = [
  {
    id: 'designer',
    title: 'Structure Designer',
    icon: Box,
    accent: 'from-blue-500/20 to-cyan-500/10 border-blue-500/30 text-blue-300',
    desc: 'Interactive 3D beam, bridge, multi-floor frame, and mass-spring-damper CAD viewport with live vibration.',
  },
  {
    id: 'equations',
    title: 'Equation Formation',
    icon: Sigma,
    accent: 'from-cyan-500/20 to-teal-500/10 border-cyan-500/30 text-cyan-300',
    desc: 'Derive ms² + cs + k = 0 from structural parameters or build custom polynomials up to degree 5 via SymPy.',
  },
  {
    id: 'roots',
    title: 'Root Analyzer',
    icon: Calculator,
    accent: 'from-indigo-500/20 to-blue-500/10 border-indigo-500/30 text-indigo-300',
    desc: 'Exact symbolic roots, irrational radicals, complex conjugate pairs, multiplicities, Vieta’s relations & Argand plots.',
  },
  {
    id: 'transformations',
    title: 'Transformation Lab',
    icon: FlaskConical,
    accent: 'from-violet-500/20 to-cyan-500/10 border-violet-500/30 text-violet-300',
    desc: 'True algebraic reciprocal (α→1/α), negative (α→−α), shifting (α→α+a), and scaling (α→kα) transformations.',
  },
  {
    id: 'stability',
    title: 'Stability Analyzer',
    icon: Activity,
    accent: 'from-emerald-500/20 to-cyan-500/10 border-emerald-500/30 text-emerald-300',
    desc: 'Evaluate ωₙ, ζ, damping regime, Routh-Hurwitz criterion, and real-time SciPy displacement response curves.',
  },
  {
    id: 'visualizer',
    title: 'Live Visualization',
    icon: Waves,
    accent: 'from-sky-500/20 to-blue-500/10 border-sky-500/30 text-sky-300',
    desc: 'Unified Three.js + Plotly.js studio synchronizing 3D models, root plots, complex planes, and time histories.',
  },
  {
    id: 'reports',
    title: 'Report Generator',
    icon: FileText,
    accent: 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-300',
    desc: 'Export publication-ready PDF engineering reports populated with real calculated results, derivations, and plots.',
  },
];

export default function LandingPage() {
  const { navigate, loadSample, backendOnline } = useSim();

  const scrollToFeatures = () => {
    const el = document.getElementById('features-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 blueprint-bg relative overflow-hidden">
      {/* Ambient Radial Glows */}
      <div className="pointer-events-none absolute -top-32 left-1/4 w-[620px] h-[620px] rounded-full bg-blue-600/15 blur-[130px]" />
      <div className="pointer-events-none absolute top-40 right-0 w-[520px] h-[520px] rounded-full bg-cyan-500/12 blur-[120px]" />

      {/* Top Navigation */}
      <header className="relative z-20 max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 flex items-center justify-center shadow-glow">
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.1">
              <path d="M3 19h18M4 19L12 5l8 14M8 19l4-7 4 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <div className="font-display font-bold tracking-wider text-white text-lg leading-none">
              STRUCTURAX
            </div>
            <div className="text-[10px] font-mono text-cyan-400 tracking-widest mt-1">
              THEORY OF EQUATIONS II
            </div>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300">
          <button onClick={scrollToFeatures} className="hover:text-cyan-300 transition">Modules</button>
          <button onClick={() => navigate('transformations')} className="hover:text-cyan-300 transition">Transform Lab</button>
          <button onClick={() => navigate('stability')} className="hover:text-cyan-300 transition">Stability</button>
          <button onClick={() => navigate('reports')} className="hover:text-cyan-300 transition">PDF Reports</button>
        </nav>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-navy-900/70 px-3 py-1 text-[11px] font-mono text-slate-300">
            <span className={`w-1.5 h-1.5 rounded-full ${backendOnline ? 'bg-emerald-400' : 'bg-cyan-400 animate-pulse'}`} />
            {backendOnline ? 'SymPy Engine Ready' : 'Engine Standby'}
          </span>
          <button onClick={() => navigate('overview')} className="btn-primary py-2 px-4 text-xs">
            Launch
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-8 pb-16 lg:pt-12 lg:pb-24 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-mono text-cyan-300"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Interactive Civil Engineering &amp; Polynomial Simulator
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
          >
            <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-white leading-[1.04]">
              STRUCTUR<span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-300 to-teal-300">AX</span>
            </h1>
            <p className="mt-2 font-mono text-xs sm:text-sm tracking-[0.18em] text-cyan-300/90 uppercase">
              Smart Structural Analysis &amp; Polynomial Simulation
            </p>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="text-xl sm:text-2xl font-display text-slate-200 leading-snug"
          >
            “Where Mathematical Equations Meet Structural Engineering.”
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22 }}
            className="text-sm sm:text-base text-slate-400 leading-relaxed max-w-xl"
          >
            An interactive engineering simulation platform that connects polynomial equations,
            algebraic root transformations, complex conjugate pairs, and simplified structural
            vibration stability analysis — powered by SymPy, SciPy, Three.js, and Plotly.js.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.28 }}
            className="flex flex-wrap gap-3 pt-2"
          >
            <button onClick={() => navigate('overview')} className="btn-primary px-6 py-3 text-sm">
              <Play className="w-4 h-4 fill-current" />
              LAUNCH SIMULATOR
            </button>
            <button onClick={scrollToFeatures} className="btn-secondary px-6 py-3 text-sm">
              EXPLORE FEATURES
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>

          {/* Compact metrics strip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.36 }}
            className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 max-w-lg"
          >
            {[
              { k: 'Degree ≤ 5', v: 'Exact SymPy Roots' },
              { k: '4 Transforms', v: '1/α, −α, α+a, kα' },
              { k: '3D + PDF', v: 'Real-Time Exports' },
            ].map((item) => (
              <div key={item.k}>
                <div className="font-mono text-sm font-semibold text-cyan-300">{item.k}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{item.v}</div>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Right: Animated 3D Bridge + Floating Math Equations */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="lg:col-span-6 relative h-[380px] sm:h-[460px]"
        >
          <div className="absolute inset-0 rounded-3xl border border-cyan-500/20 bg-gradient-to-b from-navy-900/50 to-navy-950/70 backdrop-blur-sm overflow-hidden shadow-panel">
            <HeroCanvas />

            {/* Floating Equation Chips */}
            <div className="animate-float-slow pointer-events-none absolute top-5 left-5 rounded-xl border border-cyan-500/35 bg-navy-950/85 px-3.5 py-2 font-mono text-xs text-cyan-200 backdrop-blur-md shadow-glow">
              <div className="text-[9px] uppercase tracking-widest text-slate-400">Characteristic Eq.</div>
              ms² + cs + k = 0
            </div>

            <div className="animate-float-delayed pointer-events-none absolute top-16 right-5 rounded-xl border border-blue-500/35 bg-navy-950/85 px-3.5 py-2 font-mono text-xs text-blue-200 backdrop-blur-md">
              <div className="text-[9px] uppercase tracking-widest text-slate-400">Damping Ratio</div>
              ζ = c / (2√mk)
            </div>

            <div className="animate-float-slow pointer-events-none absolute bottom-16 left-6 rounded-xl border border-violet-500/35 bg-navy-950/85 px-3.5 py-2 font-mono text-xs text-violet-200 backdrop-blur-md">
              x³ − 6x² + 11x − 6 = 0 → {`{1, 2, 3}`}
            </div>

            <div className="animate-float-delayed pointer-events-none absolute bottom-5 right-6 rounded-xl border border-emerald-500/35 bg-navy-950/85 px-3.5 py-2 font-mono text-xs text-emerald-200 backdrop-blur-md">
              ωₙ = √(k/m) &nbsp;•&nbsp; Re(s) &lt; 0
            </div>
          </div>
        </motion.div>
      </section>

      {/* Feature Cards Grid */}
      <section id="features-section" className="relative z-10 max-w-7xl mx-auto px-6 py-14 border-t border-slate-800/70">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-1">
              Integrated Simulation Suite
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Seven Interactive Engineering Modules
            </h2>
          </div>
          <p className="text-sm text-slate-400 max-w-md">
            Click any module card to jump directly into the live computational workspace backed by Flask, SymPy, and SciPy.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.button
                key={feat.id}
                initial={{ opacity: 0.25, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.05 }}
                transition={{ duration: 0.28, delay: idx * 0.02 }}
                onClick={() => navigate(feat.id)}
                className="glass-panel-hover rounded-2xl p-5 text-left flex flex-col h-full group"
              >
                <div className={`w-11 h-11 rounded-xl border bg-gradient-to-br flex items-center justify-center mb-4 ${feat.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-lg text-white group-hover:text-cyan-300 transition">
                  {feat.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed mt-2 flex-1">
                  {feat.desc}
                </p>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-mono text-cyan-400 group-hover:translate-x-1 transition">
                  Open Module <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* One-click Sample Library Strip */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 py-12 pb-20">
        <div className="glass-panel rounded-3xl p-6 sm:p-8 border border-cyan-500/20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-cyan-400 mb-1">
                Quick-Load Academic Presets
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                Sample Theory of Equations II Simulations
              </h3>
            </div>
            <button onClick={() => navigate('overview')} className="btn-ghost text-xs">
              View All in Dashboard <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SAMPLE_SIMULATIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => loadSample(s, true)}
                className="rounded-xl border border-slate-700/80 bg-navy-950/75 p-4 text-left hover:border-cyan-400/50 hover:bg-navy-900/90 transition group"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                    {s.badge}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-300 transition" />
                </div>
                <div className="font-mono text-sm font-semibold text-white">{s.displayEquation}</div>
                <div className="text-[11px] text-slate-400 mt-1">Roots: {s.expectedRoots}</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-800/80 py-6 px-6 text-center text-xs text-slate-500">
        STRUCTURAX — An Interactive Structural Stability and Polynomial Equation Transformation Simulator for Civil Engineering Applications.
        <span className="block sm:inline sm:ml-2 text-amber-400/80">
          Educational simplified model only.
        </span>
      </footer>
    </div>
  );
}
