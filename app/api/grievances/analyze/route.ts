import { NextRequest, NextResponse } from 'next/server';
import { AnalyzeGrievanceSchema } from '@/lib/validation';
import { redactGrievancePii } from '@/lib/redaction';
import { findNearDuplicateMatches } from '@/lib/similarity';
import { PILOT_CLUSTERS_SEED, PILOT_GRIEVANCES_SEED } from '@/lib/pilot-data';
import { analyzeRedactedGrievanceWithGemini } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = AnalyzeGrievanceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? 'Invalid grievance input.',
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const { grievanceText, district, blockOrZone, departmentHint } = parsed.data;

  // Step 1: Mandatory server-side PII redaction prior to similarity matching or AI inference
  const redaction = redactGrievancePii(grievanceText);

  // Step 2: Deterministic bilingual near-duplicate detection against pilot dataset
  const nearDuplicates = findNearDuplicateMatches(redaction.redactedText, PILOT_GRIEVANCES_SEED, {
    district,
    blockOrZone,
    minScore: 0.16,
    limit: 4,
  });

  // Step 3: Server-side Gemini NLP taxonomy & systemic root-cause diagnosis
  try {
    const analysis = await analyzeRedactedGrievanceWithGemini({
      redactedText: redaction.redactedText,
      redactionFindings: redaction.findings,
      piiRedactionCount: redaction.redactionCount,
      district,
      blockOrZone,
      departmentHint,
      clusters: PILOT_CLUSTERS_SEED,
      nearDuplicates,
    });

    return NextResponse.json({ analysis }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to analyze grievance at this time.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
