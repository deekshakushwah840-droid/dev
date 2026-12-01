import { NextRequest, NextResponse } from 'next/server';
import { transcribeConsentedAudioWithGemini } from '@/lib/gemini';
import { redactGrievancePii } from '@/lib/redaction';
import { detectLanguageScript } from '@/lib/similarity';
import { prepareConsentedAudioInput } from '@/lib/intake-pipeline';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const clientIp = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const prepared = prepareConsentedAudioInput(body, clientIp);
  if (!prepared.ok) {
    return NextResponse.json(
      { error: prepared.error },
      { status: prepared.status, headers: prepared.headers }
    );
  }

  try {
    const rawTranscript = await transcribeConsentedAudioWithGemini({
      audioBase64: prepared.audioBase64,
      mimeType: prepared.mimeType,
    });

    const redaction = redactGrievancePii(rawTranscript);
    const detectedLanguage = detectLanguageScript(redaction.redactedText);

    return NextResponse.json(
      {
        redactedTranscript: redaction.redactedText,
        piiRedactionCount: redaction.redactionCount,
        redactionFindings: redaction.findings,
        detectedLanguage,
        consentLogged: true,
      },
      { status: 200 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Speech-to-text transcription failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
