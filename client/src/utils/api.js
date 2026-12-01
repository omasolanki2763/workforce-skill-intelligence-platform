// Re-export shim — all components that import from '../utils/api' resolve here.
// The canonical source of truth is ../services/api.js
export * from '../services/api';
export { default } from '../services/api';
