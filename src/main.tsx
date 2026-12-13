import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __QA_RUNTIME_ERRORS__?: string[];
  }
}

const IGNORED_SANDBOX_ERROR_PATTERNS = [
  'websocket',
  'closed without opened',
  'vite',
  'hmr',
  'resizeobserver loop',
];

function isIgnoredSandboxError(msg: string): boolean {
  const lower = msg.toLowerCase();
  return IGNORED_SANDBOX_ERROR_PATTERNS.some((pattern) => lower.includes(pattern));
}

if (typeof window !== 'undefined') {
  const bucket = (window.__QA_RUNTIME_ERRORS__ = window.__QA_RUNTIME_ERRORS__ ?? []);
  window.addEventListener('error', (event) => {
    const msg = event?.message || 'Unknown script error';
    if (isIgnoredSandboxError(msg)) return;
    bucket.push(msg);
  });
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event?.reason;
    const msg =
      reason instanceof Error ? reason.message : String(reason ?? 'Unhandled promise error');
    if (isIgnoredSandboxError(msg)) return;
    bucket.push(msg);
  });
}

createRoot(document.getElementById('root')!).render(<App />);
