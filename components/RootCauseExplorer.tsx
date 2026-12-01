'use client';

import React, { useMemo, useState } from 'react';
import { DEPARTMENT_THEME } from '@/lib/department-theme';
import ClusterDetailPanel from './ClusterDetailPanel';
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

  return (
    <div className="space-y-6">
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
                aria-pressed={isSelected}
                onClick={() => setDepartmentFilter(dept)}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <nav aria-label="Root-cause cluster list" className="lg:col-span-5">
          <ul className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
            {filteredClusters.map((cluster) => {
              const isSelected = cluster.id === activeCluster.id;
              const cTheme = DEPARTMENT_THEME[cluster.department];
              const cRepeat =
                cluster.ticketCount > 0
                  ? Math.round((cluster.repeatTicketCount / cluster.ticketCount) * 100)
                  : 0;

              return (
                <li key={cluster.id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectCluster(cluster.id)}
                    className={`w-full text-left p-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 ${
                      isSelected ? cTheme.tintBgClass : 'hover:bg-slate-50'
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
                </li>
              );
            })}
          </ul>
        </nav>

        <ClusterDetailPanel
          cluster={activeCluster}
          linkedTickets={linkedTickets}
          onUpdateReview={onUpdateReview}
          onCreateInterventionFromCluster={onCreateInterventionFromCluster}
        />
      </div>
    </div>
  );
}
