'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Layers,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react';
import { DEPARTMENT_THEME } from '@/lib/department-theme';
import { PILOT_DISCLAIMER } from '@/lib/pilot-data';
import type {
  AuditLogEntry,
  DepartmentName,
  GrievanceRecord,
  PilotMetricsSummary,
  RootCauseCluster,
  WeeklyTrendPoint,
} from '@/lib/types';

interface OverviewSectionProps {
  metrics: PilotMetricsSummary;
  trends: WeeklyTrendPoint[];
  clusters: RootCauseCluster[];
  records: GrievanceRecord[];
  auditLogs: AuditLogEntry[];
  pilotDepartmentScope: 'All' | DepartmentName;
  onChangePilotScope: (scope: 'All' | DepartmentName) => void;
  onInspectCluster: (clusterId: string) => void;
  onNavigateNlp: () => void;
  onNavigateSpatial: () => void;
}

const PILOT_SCOPES: Array<'All' | DepartmentName> = [
  'All',
  'Public Health Engineering (PHE)',
  'Energy & Discom',
  'Urban Administration & Sanitation',
  'Revenue & Land Records',
  'Social Justice & Pensions',
];

export default function OverviewSection({
  metrics,
  trends,
  clusters,
  records,
  auditLogs,
  pilotDepartmentScope,
  onChangePilotScope,
  onInspectCluster,
  onNavigateNlp,
  onNavigateSpatial,
}: OverviewSectionProps) {
  const [hoveredWeek, setHoveredWeek] = useState<WeeklyTrendPoint | null>(null);

  const maxWeekly = Math.max(...trends.map((t) => t.totalGrievances), 1);

  const departmentBreakdown = useMemo(() => {
    const depts = Object.keys(DEPARTMENT_THEME) as DepartmentName[];
    return depts
      .map((dept) => {
        const items = records.filter((r) => r.department === dept);
        const repeats = items.filter((r) => r.isRepeat).length;
        return {
          department: dept,
          total: items.length,
          repeats,
          repeatRate: items.length > 0 ? Math.round((repeats / items.length) * 100) : 0,
          theme: DEPARTMENT_THEME[dept],
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [records]);

  const activeWeek = hoveredWeek ?? trends[trends.length - 1];

  return (
    <div className="space-y-7">
      {/* Vibrant Deep Civic Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-sky-900 text-white p-6 lg:p-8 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 20%, rgba(56, 189, 248, 0.45), transparent 45%), radial-gradient(circle at 15% 85%, rgba(16, 185, 129, 0.35), transparent 40%)',
          }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-3.5">
            <p className="text-xs font-medium text-sky-200 tracking-wide">
              Public Service Management Department · CM Helpline 181 Preventive Analytics Pilot
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              Fewer Repeat Grievances Through Service-Delivery Root-Cause Intelligence
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-slate-200 max-w-3xl">
              Shifts departmental focus from ticket-level classification to recurring root-cause
              clusters, ward-level hotspot detection, resolution-quality verification, and
              preventive action closure across Madhya Pradesh pilot districts.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onInspectCluster(clusters[0]?.id ?? 'RC-PHE-01')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white min-h-[42px]"
              >
                Explore Root-Cause Clusters
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onNavigateNlp}
                className="rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white min-h-[42px]"
              >
                Run Bilingual NLP & PII Redaction
              </button>
              <button
                type="button"
                onClick={onNavigateSpatial}
                className="rounded-lg border border-sky-300/30 bg-sky-400/10 px-4 py-2.5 text-sm font-medium text-sky-100 hover:bg-sky-400/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white min-h-[42px]"
              >
                District Spatial Map
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-xl border border-white/15 bg-white/10 backdrop-blur-sm p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Governance & Privacy Guardrails</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-100">
              Advisory decision-support only. Zero automated adverse actions against complainants or
              officers. Direct identifiers are stripped prior to inference (
              <span className="font-mono font-semibold text-emerald-200 tabular-nums">
                {metrics.totalPiiTokensRedacted}
              </span>{' '}
              PII tokens redacted in active view).
            </p>
            <p className="text-[11px] leading-relaxed text-slate-300 border-t border-white/15 pt-2">
              {PILOT_DISCLAIMER}
            </p>
          </div>
        </div>
      </section>

      {/* Shadow-Mode Pilot Scope Bar (Supports Single-Department 3-5 District Pilot Isolation) */}
      <section
        aria-label="Shadow-mode pilot scope filter"
        className="rounded-xl border border-slate-200 bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="text-xs text-slate-600">
          <strong className="text-slate-900">Shadow-Mode Pilot Scope:</strong>{' '}
          Inspect all 5 departments or isolate a single line department across 3–5 districts (Weeks 1–12).
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="pilot-scope-select" className="text-xs font-medium text-slate-600">
            Department Scope
          </label>
          <select
            id="pilot-scope-select"
            value={pilotDepartmentScope}
            onChange={(e) => onChangePilotScope(e.target.value as 'All' | DepartmentName)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          >
            {PILOT_SCOPES.map((scope) => (
              <option key={scope} value={scope}>
                {scope === 'All' ? 'All Pilot Departments (5 Depts)' : scope}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* 4-Column Vibrant Pilot KPI Strip */}
      <section aria-label="Pilot success measures" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Repeat Complaint Rate</span>
              <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-700">
                <TrendingDown className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.repeatComplaintRate}%
              </span>
              <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-700 tabular-nums">
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                {Math.abs(metrics.repeatRateDeltaPoints)} pts vs Wk 1–6
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {metrics.nearDuplicateSuppressionCount} near-duplicate filings consolidated
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-indigo-500 to-blue-600" />
          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Root-Cause Acceptance</span>
              <span className="rounded-lg bg-indigo-50 p-1.5 text-indigo-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.rootCauseAcceptanceRate}%
              </span>
              <span className="text-xs font-medium text-indigo-700 tabular-nums">
                Macro F1: {metrics.classificationF1.toFixed(2)}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Officer-accepted or refined systemic diagnoses
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Time to Identify Issue</span>
              <span className="rounded-lg bg-amber-50 p-1.5 text-amber-700">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.meanTimeToIdentifyHours} hrs
              </span>
              <span className="text-xs text-amber-800 font-medium">spike detection</span>
            </div>
            <p className="text-xs text-slate-500">
              Mean latency from initial ward anomaly to alert
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-sky-500 to-cyan-600" />
          <div className="p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">Action Closure Rate</span>
              <span className="rounded-lg bg-sky-50 p-1.5 text-sky-700">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-baseline gap-2.5">
              <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.actionClosureRate}%
              </span>
              <span className="text-xs text-slate-600 tabular-nums">
                {metrics.totalTickets} pilot tickets
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Verified closed interventions with post-fix audit
            </p>
          </div>
        </div>
      </section>

      {/* Main Analytics Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          aria-labelledby="trend-heading"
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h2 id="trend-heading" className="font-display text-lg font-semibold text-slate-900">
                12-Week Trajectory: Repeat Reduction Post-Intervention
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Hover or focus any week to inspect total grievances vs. repeat/reopened filings
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-indigo-200" aria-hidden="true" />
                Total Volume
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" aria-hidden="true" />
                Repeat / Reopened
              </span>
            </div>
          </div>

          {activeWeek && (
            <div
              aria-live="polite"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-4 py-2.5 text-xs"
            >
              <span className="font-mono font-semibold text-slate-900">{activeWeek.weekLabel}</span>
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span className="text-slate-700">
                  Total:{' '}
                  <strong className="font-mono text-slate-900">{activeWeek.totalGrievances}</strong>
                </span>
                <span className="text-rose-700">
                  Repeat: <strong className="font-mono">{activeWeek.repeatGrievances}</strong>
                </span>
                <span className="text-amber-700">
                  Reopened: <strong className="font-mono">{activeWeek.reopenedTickets}</strong>
                </span>
                <span className="text-emerald-700">
                  Interventions Closed:{' '}
                  <strong className="font-mono">{activeWeek.interventionsClosed}</strong>
                </span>
              </div>
            </div>
          )}

          <div className="w-full overflow-x-auto">
            <div className="min-w-[520px]">
              <div className="grid grid-cols-12 gap-2 items-end h-52 border-b border-slate-200 pb-2">
                {trends.map((point) => {
                  const totalHeight = Math.max(
                    10,
                    Math.round((point.totalGrievances / maxWeekly) * 165)
                  );
                  const repeatHeight =
                    point.repeatGrievances > 0
                      ? Math.max(8, Math.round((point.repeatGrievances / maxWeekly) * 165))
                      : 0;
                  const isInterventionWindow = point.weekIndex >= 10;
                  const isActive = activeWeek?.weekIndex === point.weekIndex;

                  return (
                    <button
                      key={point.weekIndex}
                      type="button"
                      onMouseEnter={() => setHoveredWeek(point)}
                      onFocus={() => setHoveredWeek(point)}
                      aria-label={`${point.weekLabel}: ${point.totalGrievances} total, ${point.repeatGrievances} repeat`}
                      className={`flex flex-col items-center justify-end h-full rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                        isActive ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums mb-1">
                        {point.repeatGrievances}/{point.totalGrievances}
                      </div>
                      <div className="flex items-end gap-1 w-full justify-center">
                        <div
                          style={{ height: `${totalHeight}px` }}
                          className={`w-3 rounded-t transition-all ${
                            isInterventionWindow ? 'bg-sky-300' : 'bg-indigo-200'
                          }`}
                        />
                        <div
                          style={{ height: `${repeatHeight}px` }}
                          className={`w-3 rounded-t transition-all ${
                            isInterventionWindow ? 'bg-emerald-600' : 'bg-rose-500'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-12 gap-2 pt-2 text-center">
                {trends.map((point) => (
                  <div
                    key={point.weekIndex}
                    className={`text-[11px] font-mono tabular-nums ${
                      point.weekIndex >= 10 ? 'text-emerald-700 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {point.weekLabel}
                  </div>
                ))}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                <span>Weeks 1–9: Pre-intervention repeat baseline</span>
                <span className="font-medium text-emerald-700">
                  Weeks 10–12: Post-intervention verified drop (green bars)
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="dept-share-heading"
          className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-5"
        >
          <div>
            <h2 id="dept-share-heading" className="font-display text-lg font-semibold text-slate-900">
              Line Department Repeat Intensity
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Repeat-filing share across the participating pilot departments
            </p>

            <div className="mt-4 space-y-3.5">
              {departmentBreakdown.map((item) => (
                <div key={item.department} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{item.department}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {item.repeats}/{item.total} repeat ({item.repeatRate}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                    <div
                      style={{ width: `${item.repeatRate}%` }}
                      className={`${item.theme.barClass} h-full rounded-full transition-all`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              Top Priority Spikes
            </div>
            <ul className="divide-y divide-slate-100">
              {clusters.slice(0, 3).map((cluster) => {
                const theme = DEPARTMENT_THEME[cluster.department];
                const isCritical = cluster.emergingSeverity === 'Critical Spike';
                return (
                  <li key={cluster.id} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => onInspectCluster(cluster.id)}
                      className="w-full text-left flex items-center justify-between gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate group-hover:text-indigo-700 transition-colors">
                          {cluster.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          <span className={`font-medium ${theme.textClass}`}>{theme.shortName}</span>
                          {' · '}
                          <span>{cluster.dominantQualitySignal}</span>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isCritical ? 'text-rose-700' : 'text-amber-700'
                        }`}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        {cluster.emergingSeverity}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 truncate">
              Latest Audit: <span className="text-slate-700 font-medium">{auditLogs[0]?.summary}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Pilot Success Measures Evaluation Table */}
      <section
        aria-labelledby="evaluation-table-heading"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 id="evaluation-table-heading" className="font-display text-base font-semibold text-slate-900">
              Shadow-Mode Pilot Success Measures & Departmental Readiness
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tracks all five evaluation dimensions defined for the 8–12 week shadow-mode trial (official baseline figures to be requested from the department)
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <caption className="sr-only">
              Five pilot success measures comparing observed metrics against shadow-mode readiness criteria
            </caption>
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th scope="col" className="py-2 pr-4 font-medium">
                  Success Measure
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Observed in Active View
                </th>
                <th scope="col" className="py-2 pr-4 font-medium">
                  Pilot Target Benchmark
                </th>
                <th scope="col" className="py-2 font-medium text-right">
                  Measurement Source
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-900">Classification F1 (Bilingual)</td>
                <td className="py-2.5 pr-4 font-mono text-indigo-700 font-semibold tabular-nums">
                  {metrics.classificationF1.toFixed(2)}
                </td>
                <td className="py-2.5 pr-4 font-mono text-slate-600 tabular-nums">&ge; 0.85</td>
                <td className="py-2.5 text-right text-slate-600">Held-out Hindi/English validation set</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-900">Root-Cause Review Acceptance</td>
                <td className="py-2.5 pr-4 font-mono text-emerald-700 font-semibold tabular-nums">
                  {metrics.rootCauseAcceptanceRate}%
                </td>
                <td className="py-2.5 pr-4 font-mono text-slate-600 tabular-nums">&ge; 75%</td>
                <td className="py-2.5 text-right text-slate-600">Officer feedback loop decisions</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-900">Repeat Complaint Rate Shift</td>
                <td className="py-2.5 pr-4 font-mono text-emerald-700 font-semibold tabular-nums">
                  {metrics.repeatRateDeltaPoints} pts ({metrics.baselineRepeatRate}% &rarr; {metrics.repeatComplaintRate}%)
                </td>
                <td className="py-2.5 pr-4 font-mono text-slate-600 tabular-nums">&ge; -15 pts reduction</td>
                <td className="py-2.5 text-right text-slate-600">Weeks 1–6 vs Weeks 7–12 ledger</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-900">Time to Identify Emerging Issue</td>
                <td className="py-2.5 pr-4 font-mono text-amber-700 font-semibold tabular-nums">
                  {metrics.meanTimeToIdentifyHours} hrs
                </td>
                <td className="py-2.5 pr-4 font-mono text-slate-600 tabular-nums">&le; 24 hrs</td>
                <td className="py-2.5 text-right text-slate-600">Spatial + cluster threshold alerting</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-semibold text-slate-900">Preventive Action Closure Rate</td>
                <td className="py-2.5 pr-4 font-mono text-sky-700 font-semibold tabular-nums">
                  {metrics.actionClosureRate}%
                </td>
                <td className="py-2.5 pr-4 font-mono text-slate-600 tabular-nums">&ge; 60% by Wk 12</td>
                <td className="py-2.5 text-right text-slate-600">Departmental intervention registry</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
