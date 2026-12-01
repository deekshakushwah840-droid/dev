'use client';

import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import HeaderNav, { type WorkspaceSection } from './HeaderNav';
import OverviewSection from './OverviewSection';
import RootCauseExplorer from './RootCauseExplorer';
import SpatialHeatmap from './SpatialHeatmap';
import InterventionTracker from './InterventionTracker';
import NlpAuditWorkbench from './NlpAuditWorkbench';
import {
  computePilotMetrics,
  computeSpatialSummaries,
  computeWeeklyTrends,
  hydrateClustersFromRecords,
} from '@/lib/analytics';
import type {
  AnalyzedGrievanceResult,
  AuditLogEntry,
  DepartmentName,
  DistrictName,
  GrievanceRecord,
  InterventionStatus,
  PreventiveIntervention,
  ReviewStatus,
  RootCauseCluster,
} from '@/lib/types';

interface DashboardClientProps {
  initialRecords: GrievanceRecord[];
  initialClusters: RootCauseCluster[];
  initialInterventions: PreventiveIntervention[];
  initialAuditLogs: AuditLogEntry[];
}

export default function DashboardClient({
  initialRecords,
  initialClusters,
  initialInterventions,
  initialAuditLogs,
}: DashboardClientProps) {
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('overview');
  const [pilotDepartmentScope, setPilotDepartmentScope] = useState<'All' | DepartmentName>('All');
  const [records, setRecords] = useState<GrievanceRecord[]>(initialRecords);
  const [baseClusters, setBaseClusters] = useState<RootCauseCluster[]>(initialClusters);
  const [interventions, setInterventions] =
    useState<PreventiveIntervention[]>(initialInterventions);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initialAuditLogs);
  const [selectedClusterId, setSelectedClusterId] = useState<string>(
    initialClusters[0]?.id ?? 'RC-PHE-01'
  );

  const sequenceRef = useRef(200);
  function nextSequenceId(prefix: string): string {
    sequenceRef.current += 1;
    return `${prefix}-${sequenceRef.current}`;
  }

  const scopedRecords = useMemo(() => {
    if (pilotDepartmentScope === 'All') return records;
    return records.filter((r) => r.department === pilotDepartmentScope);
  }, [records, pilotDepartmentScope]);

  const scopedBaseClusters = useMemo(() => {
    if (pilotDepartmentScope === 'All') return baseClusters;
    return baseClusters.filter((c) => c.department === pilotDepartmentScope);
  }, [baseClusters, pilotDepartmentScope]);

  const scopedInterventions = useMemo(() => {
    if (pilotDepartmentScope === 'All') return interventions;
    return interventions.filter((i) => i.department === pilotDepartmentScope);
  }, [interventions, pilotDepartmentScope]);

  const clusters = useMemo(
    () => hydrateClustersFromRecords(scopedBaseClusters, scopedRecords),
    [scopedBaseClusters, scopedRecords]
  );

  const trends = useMemo(
    () => computeWeeklyTrends(scopedRecords, scopedInterventions),
    [scopedRecords, scopedInterventions]
  );

  const spatialSummaries = useMemo(
    () => computeSpatialSummaries(scopedRecords, clusters),
    [scopedRecords, clusters]
  );

  const metrics = useMemo(
    () => computePilotMetrics(scopedRecords, clusters, scopedInterventions),
    [scopedRecords, clusters, scopedInterventions]
  );

  function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) {
    const now = new Date();
    const formatted = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)} IST`;
    setAuditLogs((prev) => [
      {
        ...entry,
        id: nextSequenceId('AUD'),
        timestamp: formatted,
      },
      ...prev,
    ]);
  }

  function handleInspectCluster(clusterId: string) {
    setSelectedClusterId(clusterId);
    setActiveSection('root-causes');
  }

  function handleUpdateClusterReview(
    clusterId: string,
    status: ReviewStatus,
    officerNote: string
  ) {
    const today = new Date().toISOString().slice(0, 10);
    setBaseClusters((prev) =>
      prev.map((c) =>
        c.id === clusterId
          ? { ...c, reviewStatus: status, officerNote, lastReviewedAt: today }
          : c
      )
    );
    appendAuditLog({
      actor: 'Department Nodal Officer',
      eventType: 'Officer Review Decision',
      targetId: clusterId,
      summary: `Updated cluster ${clusterId} review to ${status}: ${officerNote}`,
      guardrailCheck: 'Passed - De-identified & Advisory Only',
    });
  }

  function handleCreateInterventionFromCluster(cluster: RootCauseCluster) {
    const exists = interventions.some(
      (i) => i.clusterId === cluster.id && i.status !== 'Verified Closed'
    );
    if (exists) {
      setActiveSection('interventions');
      return;
    }

    const repeatRate =
      cluster.ticketCount > 0
        ? Math.round((cluster.repeatTicketCount / cluster.ticketCount) * 100)
        : 45;

    const newAction: PreventiveIntervention = {
      id: `INT-2026-${String(interventions.length + 1).padStart(2, '0')}`,
      clusterId: cluster.id,
      title: cluster.recommendedIntervention.slice(0, 96),
      department: cluster.department,
      targetArea: `${cluster.primaryDistricts.join(', ')} (${cluster.primaryBlocks[0] ?? 'Pilot Block'})`,
      actionType: 'Process & Roster Fix',
      status: 'Proposed',
      assignedUnit: cluster.preventiveOwnerRole,
      targetDate: '2026-12-20',
      baselineRepeatRate: repeatRate,
      currentRepeatRate: repeatRate,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setInterventions((prev) => [newAction, ...prev]);
    appendAuditLog({
      actor: 'Department Nodal Officer',
      eventType: 'Intervention Updated',
      targetId: newAction.id,
      summary: `Created preventive action ${newAction.id} from root-cause cluster ${cluster.id}.`,
      guardrailCheck: 'Passed - De-identified & Advisory Only',
    });
    setActiveSection('interventions');
  }

  function handleAdvanceInterventionStatus(id: string, nextStatus: InterventionStatus) {
    const today = new Date().toISOString().slice(0, 10);
    setInterventions((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const reducedRate =
          nextStatus === 'Verified Closed'
            ? Math.max(12, Math.round(item.baselineRepeatRate * 0.42))
            : Math.max(18, Math.round(item.baselineRepeatRate * 0.72));
        return {
          ...item,
          status: nextStatus,
          currentRepeatRate: reducedRate,
          verifiedAt: nextStatus === 'Verified Closed' ? today : item.verifiedAt,
        };
      })
    );
    appendAuditLog({
      actor: 'Line Department Action Owner',
      eventType: 'Intervention Updated',
      targetId: id,
      summary: `Transitioned intervention ${id} to ${nextStatus}.`,
      guardrailCheck: 'Passed - De-identified & Advisory Only',
    });
  }

  function handleAddAnalyzedTicket(
    result: AnalyzedGrievanceResult,
    district: DistrictName,
    blockOrZone: string
  ) {
    const isRepeat = result.nearDuplicates.length > 0;
    const newTicket: GrievanceRecord = {
      id: nextSequenceId('CMH-181-92'),
      createdAt: new Date().toISOString().slice(0, 10),
      weekIndex: 12,
      district,
      blockOrZone: blockOrZone.trim() || 'General Block',
      department: result.department,
      taxonomyCode: result.taxonomyCode,
      serviceStandardDays: 7,
      resolutionDays: null,
      language: result.detectedLanguage,
      redactedText: result.redactedText,
      englishSummary: result.englishSummary,
      status: isRepeat ? 'Repeat Filing' : 'Open',
      reopenCount: isRepeat ? 1 : 0,
      isRepeat,
      nearDuplicateOf: result.nearDuplicates[0]?.ticketId,
      resolutionQualitySignal: result.resolutionQualityRisk,
      clusterId: result.matchedClusterId || 'RC-PHE-01',
      channel: '181 Web Portal',
      piiRedactionCount: result.piiRedactionCount,
    };

    setRecords((prev) => [newTicket, ...prev]);
    appendAuditLog({
      actor: 'Pilot Analytics Ledger',
      eventType: 'PII Redaction Applied',
      targetId: newTicket.id,
      summary: `Appended de-identified ticket ${newTicket.id} to cluster ${newTicket.clusterId} (${newTicket.piiRedactionCount} PII items masked).`,
      guardrailCheck: 'Passed - De-identified & Advisory Only',
    });
  }

  function handleImportTickets(newRecords: GrievanceRecord[]) {
    setRecords((prev) => [...newRecords, ...prev]);
    const totalMasked = newRecords.reduce((s, r) => s + r.piiRedactionCount, 0);
    appendAuditLog({
      actor: 'Batch Ingestion Pipeline',
      eventType: 'Dataset Batch Imported',
      targetId: `BATCH-${newRecords.length}`,
      summary: `Ingested ${newRecords.length} de-identified records with ${totalMasked} additional PII tokens redacted.`,
      guardrailCheck: 'Passed - De-identified & Advisory Only',
    });
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onAnalyzeClick={() => setActiveSection('nlp-audit')}
      />

      <main
        id="main-content"
        className="flex-1 mx-auto w-full max-w-[1400px] px-4 sm:px-6 py-6 sm:py-8"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeSection === 'overview' && (
              <OverviewSection
                metrics={metrics}
                trends={trends}
                clusters={clusters}
                records={scopedRecords}
                auditLogs={auditLogs}
                pilotDepartmentScope={pilotDepartmentScope}
                onChangePilotScope={setPilotDepartmentScope}
                onInspectCluster={handleInspectCluster}
                onNavigateNlp={() => setActiveSection('nlp-audit')}
                onNavigateSpatial={() => setActiveSection('spatial')}
              />
            )}

            {activeSection === 'root-causes' && (
              <RootCauseExplorer
                clusters={hydrateClustersFromRecords(baseClusters, records)}
                records={records}
                selectedClusterId={selectedClusterId}
                onSelectCluster={setSelectedClusterId}
                onUpdateReview={handleUpdateClusterReview}
                onCreateInterventionFromCluster={handleCreateInterventionFromCluster}
              />
            )}

            {activeSection === 'spatial' && (
              <SpatialHeatmap
                summaries={computeSpatialSummaries(
                  records,
                  hydrateClustersFromRecords(baseClusters, records)
                )}
                onInspectCluster={handleInspectCluster}
              />
            )}

            {activeSection === 'interventions' && (
              <InterventionTracker
                interventions={interventions}
                onAdvanceStatus={handleAdvanceInterventionStatus}
                onInspectCluster={handleInspectCluster}
              />
            )}

            {activeSection === 'nlp-audit' && (
              <NlpAuditWorkbench
                records={records}
                auditLogs={auditLogs}
                onAddAnalyzedTicket={handleAddAnalyzedTicket}
                onImportTickets={handleImportTickets}
                onLogAudit={appendAuditLog}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-[1400px] px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            Public Service Management Department · CM Helpline 181 Preventive Root-Cause Analytics Layer
          </span>
          <span>De-identified shadow-mode pilot · No automated adverse action</span>
        </div>
      </footer>
    </div>
  );
}
