import { NextRequest, NextResponse } from 'next/server';
import { TranscribeAudioSchema } from '@/lib/validation';
import { transcribeConsentedAudioWithGemini } from '@/lib/gemini';
import { redactGrievancePii } from '@/lib/redaction';
import { detectLanguageScript } from '@/lib/similarity';

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = TranscribeAudioSchema.safeParse(body);
  if (!parsed.success) {
    const isConsentFailure = parsed.error.issues.some((i) => i.path.includes('consentVerified'));
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          'Audio transcription requires explicit consent and valid audio format.',
      },
      { status: isConsentFailure ? 403 : 400 }
    );
  }

  try {
    const rawTranscript = await transcribeConsentedAudioWithGemini({
      audioBase64: parsed.data.audioBase64,
      mimeType: parsed.data.mimeType,
    });

    // Enforce immediate PII redaction on transcribed speech before returning to client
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
