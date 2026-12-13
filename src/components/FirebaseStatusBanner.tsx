import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, X } from 'lucide-react';
import {
  FirebaseStatusState,
  getFirebaseStatus,
  subscribeFirebaseStatus,
} from '../lib/localFallback';

export const FirebaseStatusBanner: React.FC = () => {
  const [status, setStatus] = useState<FirebaseStatusState>(() => getFirebaseStatus());
  const [copied, setCopied] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    return subscribeFirebaseStatus((next) => {
      setStatus(next);
      if (next.mode !== 'online') setDismissed(false);
    });
  }, []);

  if (dismissed || status.mode === 'online') return null;

  const domain = status.hostname || window.location.hostname;

  const handleCopy = () => {
    navigator.clipboard?.writeText(domain).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role="status"
      className="border-b border-amber-500/40 bg-amber-950/90 px-4 py-2 text-xs text-amber-100"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          {status.mode === 'unauthorized-domain' ? (
            <span>
              Add <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-300">{domain}</code> to{' '}
              <strong>Firebase Console → Authentication → Settings → Authorized domains</strong> (local fallback active).
            </span>
          ) : (
            <span>
              Cloud Firestore is temporarily unreachable on{' '}
              <code className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-amber-300">{domain}</code> — running in live localStorage fallback mode.
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-amber-300 whitespace-nowrap"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied Domain' : 'Copy Domain'}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Dismiss notice"
            className="rounded p-1 text-amber-300 hover:bg-amber-900"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
