'use client';

import React from 'react';
import type { AuditLogEntry } from '@/lib/types';

interface AuditTrailTableProps {
  auditLogs: AuditLogEntry[];
}

export default function AuditTrailTable({ auditLogs }: AuditTrailTableProps) {
  return (
    <section
      aria-labelledby="audit-log-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h3 id="audit-log-heading" className="font-display text-base font-semibold text-slate-900">
            Model Output & Governance Audit Trail
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Verifiable log of PII redactions, consented speech transcriptions, NLP inferences, and human-in-the-loop officer decisions
          </p>
        </div>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          {auditLogs.length} events
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <caption className="sr-only">
            Immutable model output, PII redaction, and officer review audit events
          </caption>
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th scope="col" className="py-2 pr-3 font-medium">
                Timestamp
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                Event Type
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                Actor
              </th>
              <th scope="col" className="py-2 pr-3 font-medium">
                Audit Summary
              </th>
              <th scope="col" className="py-2 font-medium text-right">
                Guardrail Check
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {auditLogs.map((entry) => (
              <tr key={entry.id} className="hover:bg-slate-50/70">
                <td className="py-2.5 pr-3 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                  {entry.timestamp}
                </td>
                <td className="py-2.5 pr-3 font-semibold text-indigo-800 whitespace-nowrap">
                  {entry.eventType}
                </td>
                <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">{entry.actor}</td>
                <td className="py-2.5 pr-3 text-slate-800">{entry.summary}</td>
                <td className="py-2.5 text-right text-emerald-700 font-medium whitespace-nowrap">
                  {entry.guardrailCheck}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
