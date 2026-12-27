import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { DEFAULT_STRUCTURAL_PARAMS } from '../data/samples';

const SimContext = createContext(null);

export function SimProvider({ children }) {
  const [view, setView] = useState('landing'); // 'landing' | 'dashboard'
  const [activePage, setActivePage] = useState('overview');

  const STORAGE_KEY = 'structurax_state_v1';
  const loadSavedState = () => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };
  const savedInit = loadSavedState();

  const [structureType, setStructureType] = useState(savedInit?.structureType || 'msd');
  const [structParams, setStructParams] = useState(savedInit?.structParams || DEFAULT_STRUCTURAL_PARAMS);
  const [polyEquation, setPolyEquation] = useState(savedInit?.polyEquation || 'x^3 - 6x^2 + 11x - 6 = 0');
  const [polyCoeffs, setPolyCoeffs] = useState(savedInit?.polyCoeffs || [1, -6, 11, -6]);
  const [polyVar, setPolyVar] = useState(savedInit?.polyVar || 'x');

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ structureType, structParams, polyEquation, polyCoeffs, polyVar })
      );
    } catch {
      /* ignore quota errors */
    }
  }, [structureType, structParams, polyEquation, polyCoeffs, polyVar]);

  const [polyResult, setPolyResult] = useState(null);
  const [transformResult, setTransformResult] = useState(null);
  const [stabilityResult, setStabilityResult] = useState(null);

  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState({
    total_simulations: 0,
    stability_counts: {},
    module_counts: {},
    latest_simulation: null,
    database_backend: 'SQLITE',
  });
  const [settings, setSettings] = useState({
    units: 'SI',
    decimal_precision: 4,
    show_exact_forms: true,
    default_variable: 'x',
    animation_speed: 1.0,
    auto_save_history: true,
    default_structure: 'msd',
    author_name: 'Civil Engineering Research Team',
    institution: 'Department of Civil Engineering — Theory of Equations II',
  });

  const [backendOnline, setBackendOnline] = useState(null);
  const [loading, setLoading] = useState({});
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setBusy = useCallback((key, val) => {
    setLoading((prev) => ({ ...prev, [key]: val }));
  }, []);

  const refreshHistory = useCallback(async () => {
    try {
      const res = await api.getHistory(50);
      setHistory(res.history || []);
      if (res.stats) setStats(res.stats);
    } catch (err) {
      console.warn('History fetch failed:', err.message);
    }
  }, []);

  const runPolynomialAnalysis = useCallback(
    async ({ equation, coefficients, variable, saveHistory = false, title, module = 'roots', silent = false } = {}) => {
      setBusy('poly', true);
      try {
        const res = await api.analyzePolynomial({
          equation: equation ?? undefined,
          coefficients: equation ? undefined : coefficients ?? polyCoeffs,
          variable: variable || polyVar,
          precision: settings.decimal_precision,
          save_history: saveHistory,
          title,
          module,
        });
        setPolyResult(res.data);
        setPolyEquation(res.data.equation.replace(/−/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4').replace(/⁵/g, '^5'));
        setPolyCoeffs(res.data.coefficients);
        setPolyVar(res.data.variable);
        if (saveHistory) await refreshHistory();
        if (!silent) addToast(`Solved ${res.data.equation} (${res.data.degree}°)`, 'success');
        return res.data;
      } catch (err) {
        if (!silent) addToast(err.message, 'error');
        throw err;
      } finally {
        setBusy('poly', false);
      }
    },
    [polyCoeffs, polyVar, settings.decimal_precision, refreshHistory, addToast, setBusy]
  );

  const runTransformation = useCallback(
    async ({ transformation, parameter, equation, coefficients, variable, saveHistory = false, silent = false }) => {
      setBusy('transform', true);
      try {
        const res = await api.transformPolynomial({
          transformation,
          parameter,
          equation: equation ?? undefined,
          coefficients: equation ? undefined : coefficients ?? polyCoeffs,
          variable: variable || polyVar,
          precision: settings.decimal_precision,
          save_history: saveHistory,
        });
        setTransformResult(res.data);
        if (saveHistory) await refreshHistory();
        if (!silent) addToast(`Applied ${res.data.rule_label}`, 'success');
        return res.data;
      } catch (err) {
        if (!silent) addToast(err.message, 'error');
        throw err;
      } finally {
        setBusy('transform', false);
      }
    },
    [polyCoeffs, polyVar, settings.decimal_precision, refreshHistory, addToast, setBusy]
  );

  const runStabilityAnalysis = useCallback(
    async (overrideParams = null, options = {}) => {
      const { saveHistory = false, silent = false, targetStructure = null, module = 'stability', title } = options;
      const p = overrideParams || structParams;
      const st = targetStructure || structureType;
      setBusy('stability', true);
      try {
        const res = await api.simulateStability({
          ...p,
          structure_type: st,
          precision: settings.decimal_precision,
          save_history: saveHistory,
          module,
          title,
        });
        setStabilityResult(res.data);
        if (saveHistory) await refreshHistory();
        if (!silent) addToast(`Stability analyzed: ${res.data.stability_status} (${res.data.damping_regime})`, 'success');
        return res.data;
      } catch (err) {
        if (!silent) addToast(err.message, 'error');
        throw err;
      } finally {
        setBusy('stability', false);
      }
    },
    [structParams, structureType, settings.decimal_precision, refreshHistory, addToast, setBusy]
  );

  const loadSample = useCallback(
    async (sample, navigate = true) => {
      try {
        if (sample.params) {
          setStructureType(sample.structureType || 'msd');
          setStructParams(sample.params);
          await runStabilityAnalysis(sample.params, {
            targetStructure: sample.structureType || 'msd',
            saveHistory: settings.auto_save_history,
            title: sample.title,
          });
          setPolyEquation(sample.equation);
          setPolyCoeffs(sample.coefficients);
          setPolyVar(sample.variable || 's');
          await runPolynomialAnalysis({
            equation: sample.equation,
            variable: sample.variable || 's',
            silent: true,
          });
        } else {
          setPolyEquation(sample.equation);
          setPolyCoeffs(sample.coefficients);
          setPolyVar(sample.variable || 'x');
          await runPolynomialAnalysis({
            equation: sample.equation,
            variable: sample.variable || 'x',
            saveHistory: settings.auto_save_history,
            title: sample.title,
          });
        }
        if (navigate) {
          setView('dashboard');
          setActivePage(sample.targetPage || 'roots');
        }
        addToast(`Loaded ${sample.title}`, 'info');
      } catch {
        /* toast already triggered */
      }
    },
    [runPolynomialAnalysis, runStabilityAnalysis, settings.auto_save_history, addToast]
  );

  const saveSettings = useCallback(
    async (updates) => {
      setBusy('settings', true);
      try {
        const res = await api.saveSettings(updates);
        setSettings(res.settings);
        addToast('Settings saved to database', 'success');
        return res.settings;
      } catch (err) {
        addToast(err.message, 'error');
        throw err;
      } finally {
        setBusy('settings', false);
      }
    },
    [addToast, setBusy]
  );

  const deleteHistory = useCallback(
    async (id) => {
      try {
        await api.deleteHistoryItem(id);
        await refreshHistory();
        addToast('Removed simulation record', 'info');
      } catch (err) {
        addToast(err.message, 'error');
      }
    },
    [refreshHistory, addToast]
  );

  const clearAllHistory = useCallback(async () => {
    try {
      await api.clearHistory();
      await refreshHistory();
      addToast('Cleared simulation history', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }, [refreshHistory, addToast]);

  const resetSimulation = useCallback(async () => {
    setStructureType('msd');
    setStructParams(DEFAULT_STRUCTURAL_PARAMS);
    setPolyEquation('x^3 - 6x^2 + 11x - 6 = 0');
    setPolyCoeffs([1, -6, 11, -6]);
    setPolyVar('x');
    setTransformResult(null);
    if (backendOnline) {
      await Promise.allSettled([
        runPolynomialAnalysis({ equation: 'x^3 - 6x^2 + 11x - 6 = 0', variable: 'x', silent: true }),
        runStabilityAnalysis(DEFAULT_STRUCTURAL_PARAMS, { targetStructure: 'msd', silent: true }),
      ]);
    }
    addToast('Simulator reset to default baseline parameters', 'info');
  }, [backendOnline, runPolynomialAnalysis, runStabilityAnalysis, addToast]);

  // Initial bootstrap against backend
  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        await api.health();
        if (!mounted) return;
        setBackendOnline(true);
        const [histRes, setRes] = await Promise.all([api.getHistory(50), api.getSettings()]);
        if (!mounted) return;
        setHistory(histRes.history || []);
        if (histRes.stats) setStats(histRes.stats);
        if (setRes.settings) setSettings((prev) => ({ ...prev, ...setRes.settings }));

        // Pre-compute live baseline models via SymPy/SciPy (respecting persisted local state)
        const initEq = savedInit?.polyEquation || 'x^3 - 6x^2 + 11x - 6 = 0';
        const initParams = savedInit?.structParams || DEFAULT_STRUCTURAL_PARAMS;
        const initStruct = savedInit?.structureType || 'msd';
        const [polyRes, stabRes, transRes] = await Promise.all([
          api.analyzePolynomial({ equation: initEq, variable: savedInit?.polyVar || 'x' }).catch(() =>
            api.analyzePolynomial({ coefficients: [1, -6, 11, -6], variable: 'x' })
          ),
          api.simulateStability({ ...initParams, structure_type: initStruct }).catch(() =>
            api.simulateStability({ ...DEFAULT_STRUCTURAL_PARAMS, structure_type: 'msd' })
          ),
          api.transformPolynomial({ coefficients: [1, -6, 11, -6], transformation: 'shift', parameter: 2, variable: 'x' }),
        ]);
        if (!mounted) return;
        setPolyResult(polyRes.data);
        setStabilityResult(stabRes.data);
        setTransformResult(transRes.data);
      } catch (err) {
        if (!mounted) return;
        setBackendOnline(false);
        console.warn('StructuraX backend offline:', err.message);
      }
    }
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const navigate = useCallback((page) => {
    setView('dashboard');
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <SimContext.Provider
      value={{
        view,
        setView,
        activePage,
        setActivePage,
        navigate,
        structureType,
        setStructureType,
        structParams,
        setStructParams,
        polyEquation,
        setPolyEquation,
        polyCoeffs,
        setPolyCoeffs,
        polyVar,
        setPolyVar,
        polyResult,
        transformResult,
        stabilityResult,
        history,
        stats,
        settings,
        backendOnline,
        loading,
        toasts,
        addToast,
        dismissToast,
        refreshHistory,
        runPolynomialAnalysis,
        runTransformation,
        runStabilityAnalysis,
        loadSample,
        saveSettings,
        deleteHistory,
        clearAllHistory,
        resetSimulation,
      }}
    >
      {children}
    </SimContext.Provider>
  );
}

export function useSim() {
  const ctx = useContext(SimContext);
  if (!ctx) throw new Error('useSim must be used inside SimProvider');
  return ctx;
}
