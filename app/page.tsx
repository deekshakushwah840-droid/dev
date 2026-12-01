import React from 'react';
import DashboardClient from '@/components/DashboardClient';
import {
  PILOT_AUDIT_LOG_SEED,
  PILOT_CLUSTERS_SEED,
  PILOT_GRIEVANCES_SEED,
  PILOT_INTERVENTIONS_SEED,
} from '@/lib/pilot-data';

export default function HomePage() {
  return (
    <DashboardClient
      initialRecords={PILOT_GRIEVANCES_SEED}
      initialClusters={PILOT_CLUSTERS_SEED}
      initialInterventions={PILOT_INTERVENTIONS_SEED}
      initialAuditLogs={PILOT_AUDIT_LOG_SEED}
    />
  );
}
