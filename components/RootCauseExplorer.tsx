'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  XCircle,
} from 'lucide-react';
import { DEPARTMENT_THEME } from '@/lib/department-theme';
import type {
  DepartmentName,
  GrievanceRecord,
  ReviewStatus,
  RootCauseCluster,
} from '@/lib/types';

interface RootCauseExplorerProps {
  clusters: RootCauseCluster[];
  records: GrievanceRecord[];
  selectedClusterId: string;
  onSelectCluster: (clusterId: string) => void;
  onUpdateReview: (clusterId: string, status: ReviewStatus, officerNote: string) => void;
  onCreateInterventionFromCluster: (cluster: RootCauseCluster) => void;
}

const DEPARTMENTS: Array<'All' | DepartmentName> = [
  'All',
  'Public Health Engineering (PHE)',
  'Energy & Discom',
  'Urban Administration & Sanitation',
  'Revenue & Land Records',
  'Social Justice & Pensions',
];

export default function RootCauseExplorer({
  clusters,
  records,
  selectedClusterId,
  onSelectCluster,
  onUpdateReview,
  onCreateInterventionFromCluster,
}: RootCauseExplorerProps) {
  const [departmentFilter, setDepartmentFilter] = useState<'All' | DepartmentName>('All');
  const [noteDraft, setNoteDraft] = useState('');
  const [reviewConfirmation, setReviewConfirmation] = useState<string | null>(null);

  const filteredClusters = useMemo(() => {
    if (departmentFilter === 'All') return clusters;
    return clusters.filter((c) => c.department === departmentFilter);
  }, [clusters, departmentFilter]);

  const activeCluster =
    filteredClusters.find((c) => c.id === selectedClusterId) ?? filteredClusters[0] ?? clusters[0];

  const linkedTickets = useMemo(() => {
    if (!activeCluster) return [];
    return records.filter((r) => r.clusterId === activeCluster.id);
  }, [records, activeCluster]);

  if (!activeCluster) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        No root-cause clusters available for the selected filter.
      </div>
    );
  }

  const repeatPct =
    activeCluster.ticketCount > 0
      ? Math.round((activeCluster.repeatTicketCount / activeCluster.ticketCount) * 100)
      : 0;

  const activeTheme = DEPARTMENT_THEME[activeCluster.department];
  const slaRatioPct = Math.min(
    100,
    Math.round((activeCluster.avgResolutionDays / Math.max(activeCluster.slaDays * 3, 1)) * 100)
  );
  const slaThresholdPct = Math.min(
    100,
    Math.round((activeCluster.slaDays / Math.max(activeCluster.slaDays * 3, 1)) * 100)
  );

  function submitReview(status: ReviewStatus, fallbackMsg: string) {
    const note = noteDraft.trim() || activeCluster.officerNote || fallbackMsg;
    onUpdateReview(activeCluster.id, status, note);
    setReviewConfirmation(`Saved "${status}" decision for ${activeCluster.id} to audit trail.`);
  }

  return (
    <div className="space-y-6">
      {/* Header + Segmented Department Filter Tabs */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Root-Cause Clusters & Explainable Service Diagnosis
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect bilingual evidence, resolution-quality anomalies, SLA gaps, and submit officer review decisions
            </p>
          </div>
          <div className="text-xs font-mono text-slate-500 tabular-nums">
            {filteredClusters.length} clusters shown
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg"
          role="group"
          aria-label="Filter clusters by line department"
        >
          {DEPARTMENTS.map((dept) => {
            const isSelected = departmentFilter === dept;
            const label = dept === 'All' ? 'All Departments' : DEPARTMENT_THEME[dept].shortName;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => {
                  setDepartmentFilter(dept);
                  setReviewConfirmation(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Master-Detail Root-Cause Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cluster List */}
        <div
          role="listbox"
          aria-label="Root-cause clusters"
          className="lg:col-span-5 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden"
        >
          {filteredClusters.map((cluster) => {
            const isSelected = cluster.id === activeCluster.id;
            const cTheme = DEPARTMENT_THEME[cluster.department];
            const cRepeat =
              cluster.ticketCount > 0
                ? Math.round((cluster.repeatTicketCount / cluster.ticketCount) * 100)
                : 0;

            return (
              <button
                key={cluster.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelectCluster(cluster.id);
                  setNoteDraft(cluster.officerNote ?? '');
                  setReviewConfirmation(null);
                }}
                className={`w-full text-left p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 ${
                  isSelected ? `${cTheme.tintBgClass}` : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-mono font-semibold ${cTheme.textClass}`}>
                    {cluster.id} · {cTheme.shortName}
                  </span>
                  <span
                    className={`font-medium ${
                      cluster.reviewStatus === 'Accepted'
                        ? 'text-emerald-700'
                        : cluster.reviewStatus === 'Modified'
                        ? 'text-indigo-700'
                        : cluster.reviewStatus === 'Dismissed'
                        ? 'text-slate-500'
                        : 'text-amber-700'
                    }`}
                  >
                    {cluster.reviewStatus}
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900">
                  {cluster.title}
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    style={{ width: `${cRepeat}%` }}
                    className={`${cTheme.barClass} h-full rounded-full`}
                  />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
                  <span>{cluster.ticketCount} tickets</span>
                  <span aria-hidden="true">·</span>
                  <span>{cRepeat}% repeat</span>
                  <span aria-hidden="true">·</span>
                  <span>{cluster.dominantQualitySignal}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Explainable Cluster Detail & Officer Feedback Loop */}
        <section
          aria-labelledby="cluster-detail-title"
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden"
        >
          <div className={`h-1.5 w-full ${activeTheme.barClass}`} />

          <div className="p-6 space-y-6">
            <div className="space-y-2 border-b border-slate-100 pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className={`font-semibold ${activeTheme.textClass}`}>
                  {activeCluster.department} · Taxonomy {activeCluster.taxonomyCode}
                </span>
                <span className="font-mono text-slate-500 tabular-nums">
                  Detected in {activeCluster.timeToIdentifyHours}h · {activeCluster.emergingSeverity}
                </span>
              </div>
              <h3 id="cluster-detail-title" className="font-display text-xl font-bold text-slate-900">
                {activeCluster.title}
              </h3>
              <p className="text-xs text-slate-600">
                Service Standard: {activeCluster.serviceStandardRule}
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
                  {activeCluster.repeatTicketCount} of {activeCluster.ticketCount} tickets
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-600">Reopened</div>
                <div className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {activeCluster.reopenedCount}
                </div>
                <div className="text-[11px] text-slate-600">post-closure relapses</div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <div className="text-xs text-slate-600">Avg vs SLA</div>
                <div className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {activeCluster.avgResolutionDays}d / {activeCluster.slaDays}d
                </div>
                <div className="mt-1.5 relative h-1.5 w-full rounded-full bg-slate-200">
                  <div
                    style={{ width: `${slaRatioPct}%` }}
                    className={`h-full rounded-full ${
                      activeCluster.avgResolutionDays > activeCluster.slaDays
                        ? 'bg-rose-600'
                        : 'bg-emerald-600'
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
                  <span>{activeCluster.dominantQualitySignal}</span>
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
                  {activeCluster.likelyRootCause}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Explainable Evidence & Bilingual Signal Trace
                </h4>
                <ul className="mt-2 space-y-2">
                  {activeCluster.explainableEvidence.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                      <FileText className="h-4 w-4 text-indigo-500 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-xs text-slate-500">
                  Top recurring tokens:{' '}
                  <span className="font-mono text-slate-700">
                    {activeCluster.topKeywords.join(' · ')}
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-1.5">
                <div className="text-xs font-semibold text-indigo-900">
                  Recommended Preventive Intervention ({activeCluster.preventiveOwnerRole})
                </div>
                <p className="text-sm text-slate-800">{activeCluster.recommendedIntervention}</p>
              </div>
            </div>

            {/* Officer Review Feedback Loop */}
            <div className="border-t border-slate-200 pt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  Department Officer Review Loop
                </h4>
                <span className="text-xs text-slate-500">
                  Status: <strong className="text-slate-900">{activeCluster.reviewStatus}</strong>
                  {activeCluster.lastReviewedAt ? ` · ${activeCluster.lastReviewedAt}` : ''}
                </span>
              </div>

              <label htmlFor="officer-review-note" className="block text-xs text-slate-600">
                Field Verification Note (logged to immutable audit trail)
              </label>
              <textarea
                id="officer-review-note"
                rows={2}
                value={noteDraft || activeCluster.officerNote || ''}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Record feeder verification, roster check, or reason for modification..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />

              {reviewConfirmation && (
                <div role="status" className="text-xs font-medium text-emerald-700">
                  {reviewConfirmation}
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
                  onClick={() => onCreateInterventionFromCluster(activeCluster)}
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
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-3 font-medium">Ticket ID</th>
                      <th className="py-2 pr-3 font-medium">Location</th>
                      <th className="py-2 pr-3 font-medium">De-identified Excerpt</th>
                      <th className="py-2 font-medium text-right">Status</th>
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
      </div>
    </div>
  );
}
