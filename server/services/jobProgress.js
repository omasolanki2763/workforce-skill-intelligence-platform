/**
 * In-memory job progress store for SSE streaming.
 * Maps jobId → { status, progress, message, result, error }
 *
 * For multi-instance deployments, replace with Redis pub/sub.
 */

const jobs = new Map();
const listeners = new Map(); // jobId → Set<res>

const create = (jobId) => {
  jobs.set(jobId, { status: 'pending', progress: 0, message: 'Queued...' });
  listeners.set(jobId, new Set());
  return jobId;
};

const update = (jobId, patch) => {
  const current = jobs.get(jobId) || {};
  const updated = { ...current, ...patch };
  jobs.set(jobId, updated);
  // Push to all SSE listeners
  const subs = listeners.get(jobId);
  if (subs) {
    const data = `data: ${JSON.stringify(updated)}\n\n`;
    for (const res of subs) {
      try { res.write(data); } catch { subs.delete(res); }
    }
    if (updated.status === 'done' || updated.status === 'error') {
      // Clean up after a delay
      setTimeout(() => { jobs.delete(jobId); listeners.delete(jobId); }, 30_000);
    }
  }
};

const subscribe = (jobId, res) => {
  if (!listeners.has(jobId)) listeners.set(jobId, new Set());
  listeners.get(jobId).add(res);
  // Send current state immediately
  const current = jobs.get(jobId);
  if (current) res.write(`data: ${JSON.stringify(current)}\n\n`);
  return () => listeners.get(jobId)?.delete(res);
};

const get = (jobId) => jobs.get(jobId);

module.exports = { create, update, subscribe, get };
