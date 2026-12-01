'use client';

import React, { useState } from 'react';
import { CheckCircle2, Clock, Wrench } from 'lucide-react';
import { DEPARTMENT_THEME } from '@/lib/department-theme';
import type { InterventionStatus, PreventiveIntervention } from '@/lib/types';

interface InterventionTrackerProps {
  interventions: PreventiveIntervention[];
  onAdvanceStatus: (id: string, nextStatus: InterventionStatus) => void;
  onInspectCluster: (clusterId: string) => void;
}

const STATUS_FILTERS: Array<'All' | InterventionStatus> = [
  'All',
  'Proposed',
  'In Progress',
  'Verified Closed',
];

export default function InterventionTracker({
  interventions,
  onAdvanceStatus,
  onInspectCluster,
}: InterventionTrackerProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | InterventionStatus>('All');

  const filtered =
    statusFilter === 'All'
      ? interventions
      : interventions.filter((item) => item.status === statusFilter);

  const avgRepeatReduction =
    interventions.length > 0
      ? Math.round(
          interventions.reduce(
            (sum, i) => sum + (i.baselineRepeatRate - i.currentRepeatRate),
            0
          ) / interventions.length
        )
      : 0;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Preventive Intervention Registry & Outcome Tracking
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tracks systemic engineering, roster, field-camp, and digital-sync actions from approval through repeat-rate verification
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          role="group"
          aria-label="Filter interventions by status"
        >
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              aria-pressed={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                statusFilter === st
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="h-1 bg-amber-500" />
          <div className="p-4">
            <div className="text-xs text-slate-500">Proposed Actions</div>
            <div className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-1">
              {interventions.filter((i) => i.status === 'Proposed').length}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="h-1 bg-indigo-600" />
          <div className="p-4">
            <div className="text-xs text-slate-500">In Progress</div>
            <div className="font-mono text-2xl font-bold text-indigo-700 tabular-nums mt-1">
              {interventions.filter((i) => i.status === 'In Progress').length}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="h-1 bg-emerald-600" />
          <div className="p-4">
            <div className="text-xs text-slate-500">Verified Closed</div>
            <div className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">
              {interventions.filter((i) => i.status === 'Verified Closed').length}
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="h-1 bg-sky-600" />
          <div className="p-4">
            <div className="text-xs text-slate-500">Avg. Repeat Rate Drop</div>
            <div className="font-mono text-2xl font-bold text-sky-700 tabular-nums mt-1">
              -{avgRepeatReduction} pts
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <caption className="sr-only">
              Departmental preventive interventions and repeat-rate reduction tracking
            </caption>
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th scope="col" className="py-3 px-4">
                  Action & Root Cause
                </th>
                <th scope="col" className="py-3 px-4">
                  Department & Target Area
                </th>
                <th scope="col" className="py-3 px-4">
                  Assigned Unit
                </th>
                <th scope="col" className="py-3 px-4">
                  Repeat Rate Shift
                </th>
                <th scope="col" className="py-3 px-4">
                  Status
                </th>
                <th scope="col" className="py-3 px-4 text-right">
                  Workflow Update
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => {
                const delta = item.currentRepeatRate - item.baselineRepeatRate;
                const dTheme = DEPARTMENT_THEME[item.department];
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 align-top max-w-xs">
                      <div className="font-mono text-xs text-slate-500">{item.id}</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{item.title}</div>
                      <button
                        type="button"
                        onClick={() => onInspectCluster(item.clusterId)}
                        className="mt-1 text-xs text-indigo-700 hover:underline font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded"
                      >
                        Linked cluster: {item.clusterId}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-700">
                      <div className={`font-semibold ${dTheme.textClass}`}>{item.department}</div>
                      <div className="text-slate-600 mt-0.5">{item.targetArea}</div>
                      <div className="text-slate-500 mt-0.5">{item.actionType}</div>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-700">
                      <div>{item.assignedUnit}</div>
                      <div className="font-mono text-slate-500 mt-0.5 tabular-nums">
                        Target: {item.targetDate}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top min-w-[165px]">
                      <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                        <span className="text-slate-900 font-semibold">
                          {item.baselineRepeatRate}% &rarr; {item.currentRepeatRate}%
                        </span>
                        <span className="text-emerald-700 font-semibold">{delta} pts</span>
                      </div>
                      <div className="mt-1.5 space-y-1">
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            style={{ width: `${item.baselineRepeatRate}%` }}
                            className="h-full bg-slate-300 rounded-full"
                          />
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            style={{ width: `${item.currentRepeatRate}%` }}
                            className="h-full bg-emerald-600 rounded-full"
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top whitespace-nowrap text-xs font-medium">
                      {item.status === 'Verified Closed' && (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Verified Closed
                        </span>
                      )}
                      {item.status === 'In Progress' && (
                        <span className="inline-flex items-center gap-1 text-indigo-700">
                          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                          In Progress
                        </span>
                      )}
                      {item.status === 'Proposed' && (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          Proposed
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      {item.status === 'Proposed' && (
                        <button
                          type="button"
                          onClick={() => onAdvanceStatus(item.id, 'In Progress')}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                        >
                          Start Execution
                        </button>
                      )}
                      {item.status === 'In Progress' && (
                        <button
                          type="button"
                          onClick={() => onAdvanceStatus(item.id, 'Verified Closed')}
                          className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                        >
                          Verify Closure
                        </button>
                      )}
                      {item.status === 'Verified Closed' && (
                        <span className="text-xs text-slate-500 font-mono tabular-nums">
                          {item.verifiedAt ?? 'Verified'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
