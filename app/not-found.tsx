import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-[70vh] flex items-center justify-center px-6 py-16">
      <div className="max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 text-center space-y-4">
        <p className="font-mono text-xs font-semibold text-indigo-700">404 · Route Not Found</p>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Analytics View Not Found
        </h1>
        <p className="text-sm text-slate-600">
          The requested CM Helpline 181 analytics route does not exist or has been moved.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-800 transition-colors"
          >
            Return to Analytics Workspace
          </Link>
        </div>
      </div>
    </main>
  );
}
