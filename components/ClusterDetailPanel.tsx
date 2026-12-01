'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  XCircle,
} from 'lucide-react';
import { DEPARTMENT_THEME } from '@/lib/department-theme';
import type { GrievanceRecord, ReviewStatus, RootCauseCluster } from '@/lib/types';

interface ClusterDetailPanelProps {
  cluster: RootCauseCluster;
  linkedTickets: GrievanceRecord[];
  onUpdateReview: (clusterId: string, status: ReviewStatus, officerNote: string) => void;
  onCreateInterventionFromCluster: (cluster: RootCauseCluster) => void;
}

export default function ClusterDetailPanel({
  cluster,
  linkedTickets,
  onUpdateReview,
  onCreateInterventionFromCluster,
}: ClusterDetailPanelProps) {
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [confirmationById, setConfirmationById] = useState<Record<string, string>>({});

  const activeTheme = DEPARTMENT_THEME[cluster.department];
  const repeatPct =
    cluster.ticketCount > 0
      ? Math.round((cluster.repeatTicketCount / cluster.ticketCount) * 100)
      : 0;

  const slaRatioPct = Math.min(
    100,
    Math.round((cluster.avgResolutionDays / Math.max(cluster.slaDays * 3, 1)) * 100)
  );
  const slaThresholdPct = Math.min(
    100,
    Math.round((cluster.slaDays / Math.max(cluster.slaDays * 3, 1)) * 100)
  );

  const currentNote = noteDrafts[cluster.id] ?? cluster.officerNote ?? '';

  function submitReview(status: ReviewStatus, fallbackMsg: string) {
    const note = currentNote.trim() || fallbackMsg;
    onUpdateReview(cluster.id, status, note);
    setConfirmationById((prev) => ({
      ...prev,
      [cluster.id]: `Saved "${status}" decision for ${cluster.id} to audit trail.`,
    }));
  }

  return (
    <section
      aria-labelledby="cluster-detail-title"
      className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      <div className={`h-1.5 w-full ${activeTheme.barClass}`} />

      <div className="p-6 space-y-6">
        <div className="space-y-2 border-b border-slate-100 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={`font-semibold ${activeTheme.textClass}`}>
              {cluster.department} · Taxonomy {cluster.taxonomyCode}
            </span>
            <span className="font-mono text-slate-500 tabular-nums">
              Detected in {cluster.timeToIdentifyHours}h · {cluster.emergingSeverity}
            </span>
          </div>
          <h3 id="cluster-detail-title" className="font-display text-xl font-bold text-slate-900">
            {cluster.title}
          </h3>
          <p className="text-xs text-slate-600">
            Service Standard: {cluster.serviceStandardRule}
          </p>
        </div>

        {/* Cluster Quantitative Signals + Visual SLA Benchmark */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-slate-100 pb-5">
          <div className={`rounded-lg p-3 ${activeTheme.tintBgClass}`}>
            <div className="text-xs text-slate-600">Repeat Rate</div>
            <div className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-0.5">
              {repeatPct}%
            </div>
            <div className="text-[11px] text-slate-600 tabular-nums">
              {cluster.repeatTicketCount} of {cluster.ticketCount} tickets
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xs text-slate-600">Reopened</div>
            <div className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-0.5">
              {cluster.reopenedCount}
            </div>
            <div className="text-[11px] text-slate-600">post-closure relapses</div>
          </div>
          <div className="rounded-lg bg-slate-50 p-3">
            <div className="text-xs text-slate-600">Avg vs SLA</div>
            <div className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-0.5">
              {cluster.avgResolutionDays}d / {cluster.slaDays}d
            </div>
            <div className="mt-1.5 relative h-1.5 w-full rounded-full bg-slate-200">
              <div
                style={{ width: `${slaRatioPct}%` }}
                className={`h-full rounded-full ${
                  cluster.avgResolutionDays > cluster.slaDays ? 'bg-rose-600' : 'bg-emerald-600'
                }`}
              />
              <div
                style={{ left: `${slaThresholdPct}%` }}
                title="SLA Target"
                className="absolute -top-0.5 h-2.5 w-0.5 bg-slate-900"
              />
            </div>
          </div>
          <div className="rounded-lg bg-amber-50 p-3">
            <div className="text-xs text-amber-900">Quality Anomaly</div>
            <div className="text-xs font-semibold text-amber-900 mt-1 inline-flex items-start gap-1">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{cluster.dominantQualitySignal}</span>
            </div>
          </div>
        </div>

        {/* Likely Root Cause & Explainable Evidence */}
        <div className="space-y-4">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Likely Service-Delivery Root Cause
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
              {cluster.likelyRootCause}
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Explainable Evidence & Bilingual Signal Trace
            </h4>
            <ul className="mt-2 space-y-2">
              {cluster.explainableEvidence.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                  <FileText className="h-4 w-4 text-indigo-500 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">
              Top recurring tokens:{' '}
              <span className="font-mono text-slate-700">{cluster.topKeywords.join(' · ')}</span>
            </p>
          </div>

          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-1.5">
            <div className="text-xs font-semibold text-indigo-900">
              Recommended Preventive Intervention ({cluster.preventiveOwnerRole})
            </div>
            <p className="text-sm text-slate-800">{cluster.recommendedIntervention}</p>
          </div>
        </div>

        {/* Officer Review Feedback Loop */}
        <div className="border-t border-slate-200 pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-slate-900">Department Officer Review Loop</h4>
            <span className="text-xs text-slate-500">
              Status: <strong className="text-slate-900">{cluster.reviewStatus}</strong>
              {cluster.lastReviewedAt ? ` · ${cluster.lastReviewedAt}` : ''}
            </span>
          </div>

          <label htmlFor="officer-review-note" className="block text-xs text-slate-600">
            Field Verification Note (logged to immutable audit trail)
          </label>
          <textarea
            id="officer-review-note"
            rows={2}
            value={currentNote}
            onChange={(e) =>
              setNoteDrafts((prev) => ({ ...prev, [cluster.id]: e.target.value }))
            }
            placeholder="Record feeder verification, roster check, or reason for modification..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          />

          {confirmationById[cluster.id] && (
            <div role="status" className="text-xs font-medium text-emerald-700">
              {confirmationById[cluster.id]}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => submitReview('Accepted', 'Accepted root-cause diagnosis.')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 min-h-[38px]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Accept Diagnosis
            </button>
            <button
              type="button"
              onClick={() =>
                submitReview('Modified', 'Modified root-cause scope after field check.')
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-medium text-indigo-800 hover:bg-indigo-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 min-h-[38px]"
            >
              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
              Mark Modified
            </button>
            <button
              type="button"
              onClick={() => submitReview('Dismissed', 'Dismissed as transient anomaly.')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 min-h-[38px]"
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Dismiss
            </button>
            <button
              type="button"
              onClick={() => onCreateInterventionFromCluster(cluster)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 min-h-[38px]"
            >
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Create Preventive Action
            </button>
          </div>
        </div>

        {/* Linked De-identified Grievance Sample */}
        <div className="border-t border-slate-200 pt-5 space-y-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Linked De-Identified Tickets ({linkedTickets.length})
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <caption className="sr-only">
                De-identified citizen grievances linked to cluster {cluster.id}
              </caption>
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Ticket ID
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    Location
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    De-identified Excerpt
                  </th>
                  <th scope="col" className="py-2 font-medium text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {linkedTickets.slice(0, 6).map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-mono text-slate-700 whitespace-nowrap align-top">
                      {ticket.id}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap align-top">
                      {ticket.district} · {ticket.blockOrZone}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-800 align-top">
                      <div>{ticket.redactedText}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {ticket.language} · {ticket.resolutionQualitySignal}
                        {ticket.nearDuplicateOf
                          ? ` · Near-duplicate of ${ticket.nearDuplicateOf}`
                          : ''}
                      </div>
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap align-top font-medium text-slate-700">
                      {ticket.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
