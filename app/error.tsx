'use client';

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-[70vh] flex items-center justify-center px-6 py-16">
      <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 text-center space-y-4">
        <p className="font-mono text-xs font-semibold text-rose-700">Workspace Recovery</p>
        <h1 className="font-display text-xl font-bold text-slate-900">
          Unable to Render Analytics View
        </h1>
        <p className="text-sm text-slate-600">
          {error.message || 'An unexpected error occurred while loading the analytics view.'}
        </p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
        >
          Reload Workspace
        </button>
      </div>
    </main>
  );
}
