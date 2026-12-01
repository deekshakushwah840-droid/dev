import { NextRequest, NextResponse } from 'next/server';
import { PILOT_CLUSTERS_SEED, PILOT_GRIEVANCES_SEED } from '@/lib/pilot-data';
import { analyzeRedactedGrievanceWithGemini } from '@/lib/gemini';
import { prepareGrievanceAnalysisInput } from '@/lib/intake-pipeline';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const prepared = prepareGrievanceAnalysisInput(body, clientIp, PILOT_GRIEVANCES_SEED);
  if (!prepared.ok) {
    return NextResponse.json(
      { error: prepared.error },
      { status: prepared.status, headers: prepared.headers }
    );
  }

  try {
    const analysis = await analyzeRedactedGrievanceWithGemini({
      redactedText: prepared.redactedText,
      redactionFindings: prepared.redactionFindings,
      piiRedactionCount: prepared.redactionCount,
      district: prepared.district,
      blockOrZone: prepared.blockOrZone,
      departmentHint: prepared.departmentHint,
      clusters: PILOT_CLUSTERS_SEED,
      nearDuplicates: prepared.nearDuplicates,
    });

    return NextResponse.json({ analysis }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to analyze grievance at this time.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
