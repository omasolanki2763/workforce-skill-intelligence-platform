import { useState, useEffect, useRef } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

/**
 * Subscribe to server-sent events for a background job.
 *
 * @param {string|null} jobId - The jobId returned by POST /api/fitnesstfidf/upload
 * @returns {{ status, progress, message, result, error }}
 *
 * Usage:
 *   const { status, progress, message } = useJobProgress(jobId);
 */
export function useJobProgress(jobId) {
  const [state, setState] = useState({ status: null, progress: 0, message: '', result: null, error: null });
  const esRef = useRef(null);

  useEffect(() => {
    if (!jobId) return;

    const token = localStorage.getItem('token');
    // EventSource doesn't support custom headers — pass token as query param
    const url = `${API_URL}/progress/${jobId}?token=${token}`;
    const es = new EventSource(url);
    esRef.current = es;

    es.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        setState(data);
        if (data.status === 'done' || data.status === 'error') {
          es.close();
        }
      } catch { /* ignore parse errors */ }
    };

    es.onerror = () => {
      setState(prev => ({ ...prev, status: 'error', error: 'Connection lost' }));
      es.close();
    };

    return () => {
      es.close();
    };
  }, [jobId]);

  return state;
}
