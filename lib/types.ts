export type DepartmentName =
  | 'Public Health Engineering (PHE)'
  | 'Energy & Discom'
  | 'Urban Administration & Sanitation'
  | 'Revenue & Land Records'
  | 'Social Justice & Pensions';

export type DistrictName =
  | 'Bhopal'
  | 'Indore'
  | 'Jabalpur'
  | 'Ujjain'
  | 'Gwalior';

export type GrievanceLanguage = 'Hindi' | 'English' | 'Hinglish';

export type TicketStatus =
  | 'Open'
  | 'Closed - Verified'
  | 'Closed - Reopened'
  | 'Escalated L2'
  | 'Repeat Filing';

export type ResolutionQualityFlag =
  | 'Nominal Resolution'
  | 'Premature Closure Signal'
  | '72h Relapse After Patch Fix'
  | 'SLA Standard Breach'
  | 'Callback Dissatisfaction';

export type ReviewStatus = 'Pending Review' | 'Accepted' | 'Modified' | 'Dismissed';

export type InterventionStatus = 'Proposed' | 'In Progress' | 'Verified Closed';

export interface GrievanceRecord {
  id: string;
  createdAt: string; // ISO date YYYY-MM-DD
  weekIndex: number; // 1..12
  district: DistrictName;
  blockOrZone: string;
  department: DepartmentName;
  taxonomyCode: string;
  serviceStandardDays: number;
  resolutionDays: number | null;
  language: GrievanceLanguage;
  redactedText: string;
  englishSummary: string;
  status: TicketStatus;
  reopenCount: number;
  isRepeat: boolean;
  nearDuplicateOf?: string;
  resolutionQualitySignal: ResolutionQualityFlag;
  clusterId: string;
  channel: '181 Voice (Consented Transcript)' | '181 Web Portal' | 'CM Jansunwai' | 'Mobile App';
  piiRedactionCount: number;
}

export interface RootCauseCluster {
  id: string;
  title: string;
  department: DepartmentName;
  taxonomyCode: string;
  serviceStandardRule: string;
  likelyRootCause: string;
  explainableEvidence: string[];
  topKeywords: string[];
  primaryDistricts: DistrictName[];
  primaryBlocks: string[];
  ticketCount: number;
  repeatTicketCount: number;
  reopenedCount: number;
  avgResolutionDays: number;
  slaDays: number;
  dominantQualitySignal: ResolutionQualityFlag;
  emergingSeverity: 'Critical Spike' | 'Rising Trend' | 'Monitoring';
  timeToIdentifyHours: number;
  recommendedIntervention: string;
  preventiveOwnerRole: string;
  reviewStatus: ReviewStatus;
  officerNote?: string;
  lastReviewedAt?: string;
}

export interface PreventiveIntervention {
  id: string;
  clusterId: string;
  title: string;
  department: DepartmentName;
  targetArea: string;
  actionType: 'Infrastructure Repair' | 'Process & Roster Fix' | 'Automated Sync / Audit' | 'Field Camp';
  status: InterventionStatus;
  assignedUnit: string;
  targetDate: string;
  baselineRepeatRate: number;
  currentRepeatRate: number;
  createdAt: string;
  verifiedAt?: string;
}

export interface WeeklyTrendPoint {
  weekLabel: string;
  weekIndex: number;
  totalGrievances: number;
  repeatGrievances: number;
  reopenedTickets: number;
  interventionsClosed: number;
}

export interface DistrictSpatialSummary {
  district: DistrictName;
  totalTickets: number;
  repeatTickets: number;
  repeatRate: number;
  reopenRate: number;
  slaBreachRate: number;
  dominantDepartment: DepartmentName;
  hotspotBlocks: {
    block: string;
    ticketCount: number;
    repeatRate: number;
    topClusterId: string;
    topClusterTitle: string;
  }[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  eventType:
    | 'PII Redaction Applied'
    | 'NLP Root-Cause Inference'
    | 'Officer Review Decision'
    | 'Intervention Updated'
    | 'Consented Audio Transcribed'
    | 'Dataset Batch Imported';
  targetId: string;
  summary: string;
  guardrailCheck: 'Passed - De-identified & Advisory Only';
}

export interface PilotMetricsSummary {
  totalTickets: number;
  repeatComplaintRate: number;
  baselineRepeatRate: number;
  repeatRateDeltaPoints: number;
  classificationF1: number;
  rootCauseAcceptanceRate: number;
  meanTimeToIdentifyHours: number;
  actionClosureRate: number;
  nearDuplicateSuppressionCount: number;
  totalPiiTokensRedacted: number;
}

export interface SimilarityMatch {
  ticketId: string;
  clusterId: string;
  district: DistrictName;
  blockOrZone: string;
  similarityScore: number;
  matchedTerms: string[];
  redactedExcerpt: string;
}

export interface AnalyzedGrievanceResult {
  redactedText: string;
  redactionFindings: string[];
  piiRedactionCount: number;
  detectedLanguage: GrievanceLanguage;
  department: DepartmentName;
  taxonomyCode: string;
  englishSummary: string;
  likelyRootCause: string;
  resolutionQualityRisk: ResolutionQualityFlag;
  explainableReasoning: string;
  recommendedIntervention: string;
  matchedClusterId: string | null;
  nearDuplicates: SimilarityMatch[];
  confidenceScore: number;
  guardrailNotice: string;
}
