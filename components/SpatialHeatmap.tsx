'use client';

import React, { useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { DEPARTMENT_THEME } from '@/lib/department-theme';
import type { DistrictName, DistrictSpatialSummary } from '@/lib/types';

interface SpatialHeatmapProps {
  summaries: DistrictSpatialSummary[];
  onInspectCluster: (clusterId: string) => void;
}

const DISTRICT_COORDS: Record<DistrictName, { x: number; y: number; region: string }> = {
  Gwalior: { x: 250, y: 62, region: 'Chambal-Gwalior' },
  Ujjain: { x: 112, y: 175, region: 'Malwa North' },
  Indore: { x: 124, y: 245, region: 'Malwa South' },
  Bhopal: { x: 238, y: 182, region: 'Central MP' },
  Jabalpur: { x: 375, y: 196, region: 'Mahakoshal' },
};

export default function SpatialHeatmap({
  summaries,
  onInspectCluster,
}: SpatialHeatmapProps) {
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictName>('Bhopal');

  const activeSummary =
    summaries.find((s) => s.district === selectedDistrict) ?? summaries[0];

  const activeTheme = activeSummary
    ? DEPARTMENT_THEME[activeSummary.dominantDepartment]
    : null;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Geospatial Repeat-Location & Block Hotspot Detection
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Aggregated strictly at District and Block/Ward level to protect complainant identity while pinpointing recurring service bottlenecks
          </p>
        </div>
        <div className="text-xs font-mono text-slate-500 tabular-nums">
          5 Pilot Districts · Block-Level Aggregation
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          aria-label="Madhya Pradesh pilot district spatial hotspot map"
          className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Pilot District Spatial Cluster Intensity
            </h3>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-600" aria-hidden="true" />
                &ge; 60% Repeat
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden="true" />
                40–59%
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-600" aria-hidden="true" />
                &lt; 40%
              </span>
            </div>
          </div>

          <div className="relative rounded-xl border border-slate-200 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-4">
            <svg
              viewBox="0 0 480 310"
              role="img"
              aria-label="Spatial distribution of repeat grievance clusters across Bhopal, Indore, Jabalpur, Ujjain, and Gwalior"
              className="w-full h-auto"
            >
              <defs>
                <linearGradient id="mpStateGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>
              </defs>

              <path
                d="M210,20 L290,32 L320,85 L430,115 L455,195 L385,255 L265,275 L155,285 L65,255 L50,180 L110,125 L175,90 Z"
                fill="url(#mpStateGrad)"
                stroke="#38bdf8"
                strokeOpacity="0.4"
                strokeWidth="2"
              />
              <line x1="55" y1="180" x2="445" y2="180" stroke="#334155" strokeWidth="0.75" />
              <line x1="238" y1="25" x2="238" y2="280" stroke="#334155" strokeWidth="0.75" />

              <line x1="112" y1="175" x2="238" y2="182" stroke="#475569" strokeDasharray="4 4" />
              <line x1="124" y1="245" x2="238" y2="182" stroke="#475569" strokeDasharray="4 4" />
              <line x1="250" y1="62" x2="238" y2="182" stroke="#475569" strokeDasharray="4 4" />
              <line x1="375" y1="196" x2="238" y2="182" stroke="#475569" strokeDasharray="4 4" />

              {summaries.map((item) => {
                const coord = DISTRICT_COORDS[item.district];
                const isSelected = item.district === activeSummary?.district;
                const radius = 16 + Math.min(14, item.totalTickets);
                const fill =
                  item.repeatRate >= 60
                    ? '#e11d48'
                    : item.repeatRate >= 40
                    ? '#f59e0b'
                    : '#0284c7';

                return (
                  <g
                    key={item.district}
                    tabIndex={0}
                    role="button"
                    aria-pressed={isSelected}
                    aria-label={`${item.district} district: ${item.repeatRate}% repeat rate across ${item.totalTickets} tickets`}
                    className="cursor-pointer focus:outline-none"
                    onClick={() => setSelectedDistrict(item.district)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedDistrict(item.district);
                      }
                    }}
                  >
                    <circle
                      cx={coord.x}
                      cy={coord.y}
                      r={radius + 9}
                      fill={fill}
                      fillOpacity={isSelected ? 0.35 : 0.14}
                      stroke={isSelected ? '#ffffff' : 'none'}
                      strokeWidth={isSelected ? 2 : 0}
                    />
                    <circle cx={coord.x} cy={coord.y} r={radius} fill={fill} fillOpacity={0.95} />
                    <text
                      x={coord.x}
                      y={coord.y + 4}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="11"
                      fontWeight="700"
                      className="font-mono"
                    >
                      {item.repeatRate}%
                    </text>
                    <text
                      x={coord.x}
                      y={coord.y + radius + 17}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize="12"
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      {item.district}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-4 grid grid-cols-5 gap-2" role="group" aria-label="Select pilot district">
            {summaries.map((s) => {
              const active = s.district === activeSummary?.district;
              return (
                <button
                  key={s.district}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedDistrict(s.district)}
                  className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                    active
                      ? 'border-indigo-700 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div>{s.district}</div>
                  <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {s.totalTickets} tkt
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {activeSummary && activeTheme && (
          <section
            aria-live="polite"
            aria-labelledby="district-drilldown-title"
            className="lg:col-span-6 rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
          >
            <div className={`h-1.5 w-full ${activeTheme.barClass}`} />

            <div className="p-6 space-y-5 flex-1">
              <div className="border-b border-slate-100 pb-4 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {DISTRICT_COORDS[activeSummary.district].region} · Dominant:{' '}
                    <span className={`font-semibold ${activeTheme.textClass}`}>
                      {activeSummary.dominantDepartment}
                    </span>
                  </div>
                  <h3
                    id="district-drilldown-title"
                    className="font-display text-xl font-bold text-slate-900 mt-1"
                  >
                    {activeSummary.district} District Spatial Profile
                  </h3>
                </div>
                <span className={`rounded-lg p-2 ${activeTheme.tintBgClass} ${activeTheme.textClass}`}>
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 border-b border-slate-100 pb-4">
                <div className="rounded-lg bg-rose-50 p-3">
                  <div className="text-xs text-rose-900">Repeat Rate</div>
                  <div className="font-mono text-xl font-bold text-rose-900 tabular-nums mt-0.5">
                    {activeSummary.repeatRate}%
                  </div>
                </div>
                <div className="rounded-lg bg-amber-50 p-3">
                  <div className="text-xs text-amber-900">Reopen Rate</div>
                  <div className="font-mono text-xl font-bold text-amber-900 tabular-nums mt-0.5">
                    {activeSummary.reopenRate}%
                  </div>
                </div>
                <div className="rounded-lg bg-indigo-50 p-3">
                  <div className="text-xs text-indigo-900">SLA Breach Rate</div>
                  <div className="font-mono text-xl font-bold text-indigo-900 tabular-nums mt-0.5">
                    {activeSummary.slaBreachRate}%
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recurring Block / Ward Hotspots
                </h4>
                <ul className="divide-y divide-slate-100">
                  {activeSummary.hotspotBlocks.map((block) => (
                    <li
                      key={block.block}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">{block.block}</span>
                          <span className="text-xs font-mono text-slate-600 tabular-nums">
                            {block.repeatRate}% repeat ({block.ticketCount} tkt)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            style={{ width: `${block.repeatRate}%` }}
                            className={`h-full rounded-full ${
                              block.repeatRate >= 60
                                ? 'bg-rose-600'
                                : block.repeatRate >= 40
                                ? 'bg-amber-500'
                                : 'bg-sky-600'
                            }`}
                          />
                        </div>
                        <div className="text-xs text-slate-600 truncate">
                          Primary Cluster: {block.topClusterTitle}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onInspectCluster(block.topClusterId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                      >
                        Inspect
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
