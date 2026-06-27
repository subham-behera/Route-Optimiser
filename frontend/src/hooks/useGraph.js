// useGraph.js — API hooks for the Route Optimiser

import { useState, useCallback } from 'react';
import axios from 'axios';

const API = 'http://localhost:8000';

const api = axios.create({ baseURL: API, timeout: 15000 });

export function useGraph() {
  const [graphData,    setGraphData]    = useState({ nodes: [], edges: [] });
  const [route,        setRoute]        = useState(null);
  const [alternatives, setAlternatives] = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState(null);
  const [stats,        setStats]        = useState(null);
  const [benchmark,    setBenchmark]    = useState(null);

  const clearError = () => setError(null);

  // ── Fetch current graph ───────────────────────────────────────────────
  const fetchGraph = useCallback(async () => {
    try {
      const res = await api.get('/graph');
      setGraphData(res.data);
    } catch (e) {
      setError('Failed to fetch graph. Is the backend running?');
    }
  }, []);

  // ── Load a preset ─────────────────────────────────────────────────────
  const loadPreset = useCallback(async (preset) => {
    setLoading(true);
    setError(null);
    setRoute(null);
    setAlternatives([]);
    setStats(null);
    try {
      await api.post('/graph/load', { preset });
      await fetchGraph();
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to load preset');
    } finally {
      setLoading(false);
    }
  }, [fetchGraph]);

  // ── Find route ────────────────────────────────────────────────────────
  const findRoute = useCallback(async (source, destination, algorithm) => {
    if (!source || !destination) {
      setError('Please select both source and destination nodes');
      return;
    }
    setLoading(true);
    setError(null);
    setRoute(null);
    setAlternatives([]);

    try {
      const endpoint = `/route/${algorithm}`;
      const res = await api.post(endpoint, { source, destination });
      setRoute({ ...res.data, source, destination });
      setStats({
        algorithm:      res.data.algorithm,
        total_weight:   res.data.total_weight,
        nodes_explored: res.data.nodes_explored,
        time_ms:        res.data.time_ms,
        path_length:    res.data.path?.length ?? 0,
        complexity:     res.data.complexity,
      });
    } catch (e) {
      setError(e.response?.data?.detail || 'No path found');
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Find alternative routes ───────────────────────────────────────────
  const findAlternatives = useCallback(async (source, destination) => {
    if (!source || !destination) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/route/alternatives', { source, destination, k: 3 });
      setAlternatives(res.data.routes || []);
    } catch (e) {
      setError(e.response?.data?.detail || 'Could not compute alternatives');
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Toggle road closure ───────────────────────────────────────────────
  const toggleClosure = useCallback(async (src, tgt, close) => {
    try {
      await api.post('/graph/closure', { source: src, target: tgt, close });
      await fetchGraph();
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to toggle closure');
    }
  }, [fetchGraph]);

  // ── Reset all closures ────────────────────────────────────────────────
  const resetClosures = useCallback(async () => {
    try {
      await api.post('/graph/reset-closures');
      setRoute(null);
      setAlternatives([]);
      setStats(null);
      await fetchGraph();
    } catch (e) {
      setError('Failed to reset closures');
    }
  }, [fetchGraph]);

  // ── Run 50k benchmark ─────────────────────────────────────────────────
  const runBenchmark = useCallback(async (algorithm = 'dijkstra') => {
    setLoading(true);
    setBenchmark(null);
    setError(null);
    try {
      const res = await api.post('/benchmark/run', {
        n: 50000,
        source: 0,
        destination: 49999,
        algorithm,
      });
      setBenchmark(res.data.benchmark);
    } catch (e) {
      setError(e.response?.data?.detail || 'Benchmark failed');
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    graphData,
    route,
    alternatives,
    loading,
    error,
    stats,
    benchmark,
    fetchGraph,
    loadPreset,
    findRoute,
    findAlternatives,
    toggleClosure,
    resetClosures,
    runBenchmark,
    clearError,
    setRoute,
    setAlternatives,
    setStats,
  };
}
