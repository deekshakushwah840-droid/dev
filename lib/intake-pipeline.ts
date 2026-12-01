import { AnalyzeGrievanceSchema, TranscribeAudioSchema } from './validation.ts';
import { redactGrievancePii } from './redaction.ts';
import { findNearDuplicateMatches } from './similarity.ts';
import { checkRateLimit } from './rate-limit.ts';
import type { GrievanceRecord, SimilarityMatch } from './types.ts';

export interface PipelineError {
  ok: false;
  status: number;
  error: string;
  headers?: Record<string, string>;
}

export interface PreparedGrievancePayload {
  ok: true;
  redactedText: string;
  redactionCount: number;
  redactionFindings: string[];
  district?: string;
  blockOrZone?: string;
  departmentHint?: string;
  nearDuplicates: SimilarityMatch[];
}

export interface PreparedAudioPayload {
  ok: true;
  audioBase64: string;
  mimeType: string;
}

/**
 * Validates, rate-limits, redacts PII, and runs near-duplicate matching for incoming grievances.
 */
export function prepareGrievanceAnalysisInput(
  body: unknown,
  clientKey: string,
  corpus: GrievanceRecord[]
): PreparedGrievancePayload | PipelineError {
  const rate = checkRateLimit(`analyze:${clientKey}`, 30, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      error: 'Rate limit exceeded. Please wait before submitting another grievance.',
      headers: { 'Retry-After': String(rate.retryAfterSeconds) },
    };
  }

  const parsed = AnalyzeGrievanceSchema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: parsed.error.issues[0]?.message ?? 'Invalid grievance input.',
    };
  }

  const { grievanceText, district, blockOrZone, departmentHint } = parsed.data;
  const redaction = redactGrievancePii(grievanceText);
  const nearDuplicates = findNearDuplicateMatches(redaction.redactedText, corpus, {
    district,
    blockOrZone,
    minScore: 0.16,
    limit: 4,
  });

  return {
    ok: true,
    redactedText: redaction.redactedText,
    redactionCount: redaction.redactionCount,
    redactionFindings: redaction.findings,
    district,
    blockOrZone,
    departmentHint,
    nearDuplicates,
  };
}

/**
 * Validates rate limit, explicit complainant consent, MIME type, and base64 integrity for speech-to-text.
 */
export function prepareConsentedAudioInput(
  body: unknown,
  clientKey: string
): PreparedAudioPayload | PipelineError {
  const rate = checkRateLimit(`transcribe:${clientKey}`, 15, 60_000);
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      error: 'Transcription rate limit exceeded. Please retry shortly.',
      headers: { 'Retry-After': String(rate.retryAfterSeconds) },
    };
  }

  const parsed = TranscribeAudioSchema.safeParse(body);
  if (!parsed.success) {
    const isConsentFailure = parsed.error.issues.some((i) => i.path.includes('consentVerified'));
    return {
      ok: false,
      status: isConsentFailure ? 403 : 400,
      error:
        parsed.error.issues[0]?.message ??
        'Audio transcription requires explicit consent and valid audio format.',
    };
  }

  return {
    ok: true,
    audioBase64: parsed.data.audioBase64,
    mimeType: parsed.data.mimeType,
  };
}
