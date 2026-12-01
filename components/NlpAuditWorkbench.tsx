'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileUp,
  Loader2,
  Mic,
  MicOff,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { DEPARTMENT_THEME } from '@/lib/department-theme';
import { escapeCsvCell, redactGrievancePii } from '@/lib/redaction';
import { ImportedTicketSchema } from '@/lib/validation';
import type {
  AnalyzedGrievanceResult,
  AuditLogEntry,
  DepartmentName,
  DistrictName,
  GrievanceRecord,
} from '@/lib/types';

interface NlpAuditWorkbenchProps {
  records: GrievanceRecord[];
  auditLogs: AuditLogEntry[];
  onAddAnalyzedTicket: (
    result: AnalyzedGrievanceResult,
    district: DistrictName,
    blockOrZone: string
  ) => void;
  onImportTickets: (newRecords: GrievanceRecord[]) => void;
  onLogAudit: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
}

const SAMPLE_INPUTS: Array<{
  label: string;
  district: DistrictName;
  block: string;
  text: string;
}> = [
  {
    label: 'Hindi Water Supply (with PII)',
    district: 'Bhopal',
    block: 'Kolar Ward 81',
    text: 'मेरा नाम राजेश तिवारी है, फोन 9826012345, मकान नंबर 14/B कोलार वार्ड 81 में पिछले 5 दिनों से शाम को नल जल में पानी नहीं आ रहा। पंप मोटर बार-बार ट्रिप हो जाती है।',
  },
  {
    label: 'Hinglish Discom Transformer',
    district: 'Indore',
    block: 'Sanwer Block',
    text: 'Sanwer feeder par 63 kVA transformer ka fuse roz ud raha hai, lineman ne sirf wire patch lagaya tha aur complaint close kar di. Contact 9981234567.',
  },
  {
    label: 'English Pension e-KYC Failure',
    district: 'Ujjain',
    block: 'Tarana Block',
    text: 'Applicant Kamla Devi Aadhaar 4512 8890 1123 old age pension stopped for 2 months in Tarana Block due to fingerprint biometric mismatch; no iris camp available.',
  },
];

function renderHighlightedRedaction(text: string): React.ReactNode {
  if (!text) return 'Enter text to preview automatic PII masking.';
  const segments = text.split(/(\[REDACTED_[A-Z_]+\])/g);
  return segments.map((part, idx) => {
    if (/^\[REDACTED_[A-Z_]+\]$/.test(part)) {
      return (
        <span
          key={idx}
          className="mx-0.5 rounded bg-amber-200/80 px-1 py-0.5 font-mono text-[11px] font-semibold text-amber-950"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function NlpAuditWorkbench({
  records,
  auditLogs,
  onAddAnalyzedTicket,
  onImportTickets,
  onLogAudit,
}: NlpAuditWorkbenchProps) {
  const [grievanceText, setGrievanceText] = useState(SAMPLE_INPUTS[0].text);
  const [district, setDistrict] = useState<DistrictName>('Bhopal');
  const [blockOrZone, setBlockOrZone] = useState('Kolar Ward 81');
  const [departmentHint, setDepartmentHint] = useState<'' | DepartmentName>('');

  const [consentVerified, setConsentVerified] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalyzedGrievanceResult | null>(null);
  const [addedToLedger, setAddedToLedger] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const liveRedactionPreview = useMemo(() => redactGrievancePii(grievanceText), [grievanceText]);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setAddedToLedger(false);

    if (grievanceText.trim().length < 10) {
      setErrorMessage('Please enter at least 10 characters of grievance text.');
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/grievances/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grievanceText,
          district,
          blockOrZone: blockOrZone.trim() || 'General Block',
          departmentHint: departmentHint || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze grievance.');
      }
      setAnalysisResult(data.analysis);
      onLogAudit({
        actor: 'Bilingual NLP Root-Cause Engine',
        eventType: 'NLP Root-Cause Inference',
        targetId: data.analysis.matchedClusterId || 'NOVEL-PATTERN',
        summary: `Analyzed de-identified ${data.analysis.detectedLanguage} grievance (${data.analysis.piiRedactionCount} PII tokens masked) -> ${data.analysis.department}.`,
        guardrailCheck: 'Passed - De-identified & Advisory Only',
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unexpected analysis error.');
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function sendAudioForTranscription(blob: Blob, mimeType: string) {
    setIsTranscribing(true);
    setErrorMessage(null);
    try {
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const audioBase64 = btoa(binary);

      const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          consentVerified,
          mimeType,
          audioBase64,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Transcription failed.');
      }

      setGrievanceText(data.redactedTranscript);
      onLogAudit({
        actor: 'Consented Speech-to-Text Pipeline',
        eventType: 'Consented Audio Transcribed',
        targetId: 'AUDIO-INTAKE',
        summary: `Transcribed consented audio (${data.detectedLanguage}) with ${data.piiRedactionCount} PII identifiers immediately redacted.`,
        guardrailCheck: 'Passed - De-identified & Advisory Only',
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Audio transcription error.');
    } finally {
      setIsTranscribing(false);
    }
  }

  async function toggleMicRecording() {
    if (!consentVerified) {
      setErrorMessage('Verify explicit complainant consent before recording audio.');
      return;
    }
    setErrorMessage(null);

    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        void sendAudioForTranscription(audioBlob, 'audio/webm');
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setErrorMessage('Microphone access was denied or is unavailable in this browser.');
    }
  }

  function handleAudioUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!consentVerified) {
      setErrorMessage('Explicit complainant consent must be checked before uploading audio.');
      return;
    }
    const allowed = ['audio/webm', 'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/ogg'];
    const mime = allowed.includes(file.type) ? file.type : 'audio/mp3';
    void sendAudioForTranscription(file, mime);
  }

  function handleJsonImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportFeedback(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsedJson = JSON.parse(String(reader.result));
        if (!Array.isArray(parsedJson)) {
          setImportFeedback('JSON import must be an array of grievance records.');
          return;
        }
        const validRows: GrievanceRecord[] = [];
        for (const row of parsedJson.slice(0, 100)) {
          const check = ImportedTicketSchema.safeParse(row);
          if (!check.success) continue;
          const redacted = redactGrievancePii(check.data.text);
          validRows.push({
            id: check.data.id || `IMP-${Math.floor(10000 + Math.random() * 89999)}`,
            createdAt: '2026-11-28',
            weekIndex: 12,
            district: check.data.district,
            blockOrZone: check.data.blockOrZone,
            department: check.data.department,
            taxonomyCode: 'IMP-BATCH-01',
            serviceStandardDays: 7,
            resolutionDays: null,
            language: 'Hindi',
            redactedText: redacted.redactedText,
            englishSummary: redacted.redactedText.slice(0, 140),
            status: check.data.isRepeat ? 'Repeat Filing' : 'Open',
            reopenCount: check.data.reopenCount ?? 0,
            isRepeat: Boolean(check.data.isRepeat),
            resolutionQualitySignal: check.data.isRepeat
              ? 'Premature Closure Signal'
              : 'Nominal Resolution',
            clusterId: 'RC-PHE-01',
            channel: '181 Web Portal',
            piiRedactionCount: redacted.redactionCount,
          });
        }
        if (validRows.length === 0) {
          setImportFeedback('No valid rows matched the de-identified schema.');
          return;
        }
        onImportTickets(validRows);
        setImportFeedback(`Imported and redacted ${validRows.length} records safely.`);
      } catch {
        setImportFeedback('Unable to parse JSON file.');
      }
    };
    reader.readAsText(file);
  }

  function handleExportRedactedCsv() {
    const headers = [
      'TicketID',
      'Date',
      'District',
      'BlockOrZone',
      'Department',
      'TaxonomyCode',
      'Language',
      'Status',
      'IsRepeat',
      'ReopenCount',
      'QualitySignal',
      'ClusterID',
      'RedactedText',
    ];
    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...records.map((r) =>
        [
          r.id,
          r.createdAt,
          r.district,
          r.blockOrZone,
          r.department,
          r.taxonomyCode,
          r.language,
          r.status,
          r.isRepeat,
          r.reopenCount,
          r.resolutionQualitySignal,
          r.clusterId,
          r.redactedText,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cm-helpline-181-redacted-pilot.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  const resultTheme = analysisResult ? DEPARTMENT_THEME[analysisResult.department] : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Bilingual Intake, Consent-Gated Audio, & Live PII Redaction */}
        <section
          aria-labelledby="nlp-intake-title"
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden"
        >
          <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500" />
          <div className="p-6 space-y-5">
            <div>
              <h2 id="nlp-intake-title" className="font-display text-xl font-bold text-slate-900">
                Bilingual Grievance Analyzer & PII Redaction Gate
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tests Hindi, English, and Hinglish text with real-time identity masking, near-duplicate matching, and root-cause diagnosis
              </p>
            </div>

            {/* Sample presets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Sample cases:</span>
              {SAMPLE_INPUTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setGrievanceText(sample.text);
                    setDistrict(sample.district);
                    setBlockOrZone(sample.block);
                    setAnalysisResult(null);
                    setErrorMessage(null);
                  }}
                  className="rounded-md border border-indigo-200 bg-indigo-50/70 px-2.5 py-1 text-xs font-medium text-indigo-800 hover:bg-indigo-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleAnalyze} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="intake-district" className="block text-xs font-medium text-slate-700 mb-1">
                    District
                  </label>
                  <select
                    id="intake-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value as DistrictName)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  >
                    {(['Bhopal', 'Indore', 'Jabalpur', 'Ujjain', 'Gwalior'] as DistrictName[]).map(
                      (d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label htmlFor="intake-block" className="block text-xs font-medium text-slate-700 mb-1">
                    Block / Ward
                  </label>
                  <input
                    id="intake-block"
                    type="text"
                    value={blockOrZone}
                    onChange={(e) => setBlockOrZone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>
                <div>
                  <label htmlFor="intake-dept" className="block text-xs font-medium text-slate-700 mb-1">
                    Department (Optional)
                  </label>
                  <select
                    id="intake-dept"
                    value={departmentHint}
                    onChange={(e) => setDepartmentHint(e.target.value as '' | DepartmentName)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  >
                    <option value="">Auto-detect via NLP</option>
                    <option value="Public Health Engineering (PHE)">Public Health Engineering (PHE)</option>
                    <option value="Energy & Discom">Energy & Discom</option>
                    <option value="Urban Administration & Sanitation">Urban Administration & Sanitation</option>
                    <option value="Revenue & Land Records">Revenue & Land Records</option>
                    <option value="Social Justice & Pensions">Social Justice & Pensions</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="grievance-input" className="block text-xs font-medium text-slate-700 mb-1">
                  Raw Citizen Grievance Text (Hindi, English, or Hinglish)
                </label>
                <textarea
                  id="grievance-input"
                  rows={4}
                  value={grievanceText}
                  onChange={(e) => setGrievanceText(e.target.value)}
                  placeholder="Enter grievance text or use consented speech-to-text below..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                />
              </div>

              {/* Color-Highlighted Live Pre-Inference PII Redaction Preview */}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    De-Identified Payload Preview (Sent to Analytics)
                  </span>
                  <span className="font-mono font-semibold text-emerald-800 tabular-nums">
                    {liveRedactionPreview.redactionCount} PII tokens masked
                  </span>
                </div>
                <p className="text-xs text-slate-800 leading-relaxed">
                  {renderHighlightedRedaction(liveRedactionPreview.redactedText)}
                </p>
                {liveRedactionPreview.findings.length > 0 && (
                  <p className="text-[11px] text-emerald-900/80">
                    Redacted categories: {liveRedactionPreview.findings.join(' · ')}
                  </p>
                )}
              </div>

              {/* Consented Speech-to-Text Controls */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="flex items-start gap-2.5">
                  <input
                    id="consent-checkbox"
                    type="checkbox"
                    checked={consentVerified}
                    onChange={(e) => setConsentVerified(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
                  />
                  <label htmlFor="consent-checkbox" className="text-xs text-slate-700 leading-relaxed">
                    <strong>Complainant Speech-to-Text Consent Verified:</strong> Explicit verbal or
                    documented consent obtained for voice transcription under governance policy.
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={!consentVerified || isTranscribing}
                    onClick={toggleMicRecording}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                        Stop Recording
                      </>
                    ) : (
                      <>
                        <Mic className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                        Record Consented Audio
                      </>
                    )}
                  </button>

                  <label
                    className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors ${
                      consentVerified && !isTranscribing
                        ? 'cursor-pointer hover:bg-slate-50'
                        : 'opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                    <span>{isTranscribing ? 'Transcribing...' : 'Upload Audio File'}</span>
                    <input
                      type="file"
                      accept="audio/*"
                      disabled={!consentVerified || isTranscribing}
                      onChange={handleAudioUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <span className="text-xs text-slate-500">
                  Server-side PII redaction enforced prior to Gemini inference
                </span>
                <button
                  type="submit"
                  disabled={isAnalyzing}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-700 to-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:from-indigo-800 hover:to-blue-800 disabled:opacity-60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 min-h-[40px]"
                >
                  {isAnalyzing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {isAnalyzing ? 'Analyzing Root Cause...' : 'Run Root-Cause & Duplicate Analysis'}
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Right: Explainable Diagnosis Output + Dataset Batch Import/Export */}
        <div className="lg:col-span-5 space-y-6">
          <section
            aria-live="polite"
            aria-label="Root-cause inference result"
            className="rounded-xl border border-slate-200 bg-white overflow-hidden"
          >
            {resultTheme && <div className={`h-1.5 w-full ${resultTheme.barClass}`} />}
            <div className="p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Explainable Model Output & Near-Duplicate Matches
              </h3>

              {!analysisResult ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-600 leading-relaxed">
                  Submit a bilingual grievance on the left to inspect taxonomy mapping,
                  near-duplicate similarity matches, systemic root-cause hypothesis, and
                  recommended preventive intervention.
                </div>
              ) : (
                <div className="space-y-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 border-b border-slate-100 pb-3">
                    <span className={`font-semibold ${resultTheme?.textClass ?? 'text-slate-900'}`}>
                      {analysisResult.department}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{analysisResult.taxonomyCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{analysisResult.detectedLanguage}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                      {Math.round(analysisResult.confidenceScore * 100)}% confidence
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Likely Systemic Root Cause
                    </div>
                    <p className="mt-1 text-slate-900 font-semibold">
                      {analysisResult.likelyRootCause}
                    </p>
                  </div>

                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Explainable Evidence
                    </div>
                    <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                      {analysisResult.explainableReasoning}
                    </p>
                  </div>

                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 space-y-1">
                    <div className="text-xs font-semibold text-amber-900 inline-flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                      Quality Risk: {analysisResult.resolutionQualityRisk}
                    </div>
                    <p className="text-xs text-slate-800">
                      <strong>Preventive Action:</strong> {analysisResult.recommendedIntervention}
                    </p>
                  </div>

                  {analysisResult.nearDuplicates.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Near-Duplicate Historical Tickets ({analysisResult.nearDuplicates.length})
                      </div>
                      <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                        {analysisResult.nearDuplicates.map((match) => (
                          <li key={match.ticketId} className="p-2.5 text-xs space-y-1">
                            <div className="flex items-center justify-between font-mono text-slate-700">
                              <span>
                                {match.ticketId} · {match.clusterId}
                              </span>
                              <span className="font-semibold text-indigo-700 tabular-nums">
                                {Math.round(match.similarityScore * 100)}% match
                              </span>
                            </div>
                            <div className="h-1 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                style={{ width: `${Math.round(match.similarityScore * 100)}%` }}
                                className="h-full bg-indigo-600 rounded-full"
                              />
                            </div>
                            <div className="text-slate-600">{match.redactedExcerpt}</div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-3">
                    <span className="text-[11px] text-slate-500">
                      {analysisResult.guardrailNotice}
                    </span>
                    {!addedToLedger ? (
                      <button
                        type="button"
                        onClick={() => {
                          onAddAnalyzedTicket(analysisResult, district, blockOrZone);
                          setAddedToLedger(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
                      >
                        <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Add to Pilot Ledger
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Added to Ledger
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Batch Dataset Import & Redacted CSV Export */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Pilot Dataset Controls (De-Identified Only)
            </h3>
            <p className="text-xs text-slate-500">
              Import historical JSON batches (auto-redacted on ingest) or export the current
              de-identified grievance ledger as CSV.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer">
                <FileUp className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                Import JSON Batch
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleJsonImport}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={handleExportRedactedCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                <Download className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                Export Redacted CSV
              </button>
            </div>
            {importFeedback && (
              <p className="text-xs font-medium text-indigo-700">{importFeedback}</p>
            )}
          </section>
        </div>
      </div>

      {/* Model & Governance Audit Log */}
      <section aria-labelledby="audit-log-heading" className="rounded-xl border border-slate-200 bg-white p-6">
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
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-medium">Timestamp</th>
                <th className="py-2 pr-3 font-medium">Event Type</th>
                <th className="py-2 pr-3 font-medium">Actor</th>
                <th className="py-2 pr-3 font-medium">Audit Summary</th>
                <th className="py-2 font-medium text-right">Guardrail Check</th>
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
                  <td className="py-2.5 pr-3 text-slate-600 whitespace-nowrap">
                    {entry.actor}
                  </td>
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
    </div>
  );
}
