import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AnalyzedGrievanceResult,
  DepartmentName,
  GrievanceLanguage,
  ResolutionQualityFlag,
  RootCauseCluster,
  SimilarityMatch,
} from './types';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured in server secrets. Please configure it in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const VALID_DEPARTMENTS: DepartmentName[] = [
  'Public Health Engineering (PHE)',
  'Energy & Discom',
  'Urban Administration & Sanitation',
  'Revenue & Land Records',
  'Social Justice & Pensions',
];

const VALID_QUALITY_FLAGS: ResolutionQualityFlag[] = [
  'Nominal Resolution',
  'Premature Closure Signal',
  '72h Relapse After Patch Fix',
  'SLA Standard Breach',
  'Callback Dissatisfaction',
];

const VALID_LANGUAGES: GrievanceLanguage[] = ['Hindi', 'English', 'Hinglish'];

export async function analyzeRedactedGrievanceWithGemini(params: {
  redactedText: string;
  redactionFindings: string[];
  piiRedactionCount: number;
  district?: string;
  blockOrZone?: string;
  departmentHint?: string;
  clusters: RootCauseCluster[];
  nearDuplicates: SimilarityMatch[];
}): Promise<AnalyzedGrievanceResult> {
  const ai = getGeminiClient();

  const clusterCatalog = params.clusters.map((c) => ({
    id: c.id,
    title: c.title,
    department: c.department,
    taxonomyCode: c.taxonomyCode,
    likelyRootCause: c.likelyRootCause,
  }));

  const systemInstruction = [
    'You are an analytical decision-support engine for the Public Service Management Department (CM Helpline 181, Madhya Pradesh).',
    'Your role is strictly systemic root-cause identification and preventive service-delivery recommendations.',
    'GOVERNANCE GUARDRAIL: Never recommend punitive, disciplinary, or adverse action against any complainant or individual officer. Focus strictly on infrastructure, process, roster, or digital-sync root causes.',
    'Input text is already de-identified. Never invent personal names or contact details.',
    'Be concise, evidence-grounded, and bilingual-aware (Hindi Devanagari, English, and Hinglish).',
  ].join(' ');

  const prompt = JSON.stringify({
    redactedGrievanceText: params.redactedText,
    districtContext: params.district ?? 'Unspecified Pilot District',
    blockOrZoneContext: params.blockOrZone ?? 'Unspecified Block/Ward',
    departmentHint: params.departmentHint ?? 'Auto-detect',
    nearDuplicateMatches: params.nearDuplicates.map((m) => ({
      ticketId: m.ticketId,
      clusterId: m.clusterId,
      similarityScore: m.similarityScore,
      matchedTerms: m.matchedTerms,
    })),
    existingRootCauseClusters: clusterCatalog,
  });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedLanguage: {
            type: Type.STRING,
            description: 'One of: Hindi, English, Hinglish',
          },
          department: {
            type: Type.STRING,
            description:
              'One of: Public Health Engineering (PHE), Energy & Discom, Urban Administration & Sanitation, Revenue & Land Records, Social Justice & Pensions',
          },
          taxonomyCode: {
            type: Type.STRING,
            description: 'Short standardized service taxonomy code e.g. PHE-NWS-104',
          },
          englishSummary: {
            type: Type.STRING,
            description: '1-sentence neutral English summary of the de-identified grievance.',
          },
          likelyRootCause: {
            type: Type.STRING,
            description:
              'Systemic operational or infrastructure root cause (never blaming an individual).',
          },
          resolutionQualityRisk: {
            type: Type.STRING,
            description:
              'One of: Nominal Resolution, Premature Closure Signal, 72h Relapse After Patch Fix, SLA Standard Breach, Callback Dissatisfaction',
          },
          explainableReasoning: {
            type: Type.STRING,
            description:
              'Brief explanation referencing text signals, bilingual terms, and near-duplicate links.',
          },
          recommendedIntervention: {
            type: Type.STRING,
            description:
              'Concrete preventive departmental intervention to stop repeat filings.',
          },
          matchedClusterId: {
            type: Type.STRING,
            description:
              'Matching cluster id from existingRootCauseClusters (e.g. RC-PHE-01) or NONE if novel.',
          },
          confidenceScore: {
            type: Type.NUMBER,
            description: 'Confidence score between 0.5 and 0.99.',
          },
        },
        required: [
          'detectedLanguage',
          'department',
          'taxonomyCode',
          'englishSummary',
          'likelyRootCause',
          'resolutionQualityRisk',
          'explainableReasoning',
          'recommendedIntervention',
          'matchedClusterId',
          'confidenceScore',
        ],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  let parsed: {
    detectedLanguage?: string;
    department?: string;
    taxonomyCode?: string;
    englishSummary?: string;
    likelyRootCause?: string;
    resolutionQualityRisk?: string;
    explainableReasoning?: string;
    recommendedIntervention?: string;
    matchedClusterId?: string;
    confidenceScore?: number;
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Model returned an invalid structured response. Please retry analysis.');
  }

  const detectedLanguage: GrievanceLanguage = VALID_LANGUAGES.includes(
    parsed.detectedLanguage as GrievanceLanguage
  )
    ? (parsed.detectedLanguage as GrievanceLanguage)
    : 'English';

  const department: DepartmentName = VALID_DEPARTMENTS.includes(
    parsed.department as DepartmentName
  )
    ? (parsed.department as DepartmentName)
    : 'Public Health Engineering (PHE)';

  const resolutionQualityRisk: ResolutionQualityFlag = VALID_QUALITY_FLAGS.includes(
    parsed.resolutionQualityRisk as ResolutionQualityFlag
  )
    ? (parsed.resolutionQualityRisk as ResolutionQualityFlag)
    : 'Nominal Resolution';

  const matchedClusterId =
    parsed.matchedClusterId &&
    parsed.matchedClusterId !== 'NONE' &&
    params.clusters.some((c) => c.id === parsed.matchedClusterId)
      ? parsed.matchedClusterId
      : params.nearDuplicates[0]?.clusterId ?? null;

  return {
    redactedText: params.redactedText,
    redactionFindings: params.redactionFindings,
    piiRedactionCount: params.piiRedactionCount,
    detectedLanguage,
    department,
    taxonomyCode: parsed.taxonomyCode || 'PSM-GEN-100',
    englishSummary: parsed.englishSummary || params.redactedText,
    likelyRootCause:
      parsed.likelyRootCause ||
      'Systemic service delivery bottleneck requiring departmental field verification.',
    resolutionQualityRisk,
    explainableReasoning:
      parsed.explainableReasoning ||
      'Mapped via bilingual terminology and historical cluster overlap.',
    recommendedIntervention:
      parsed.recommendedIntervention ||
      'Conduct targeted preventive inspection and verify closure with citizen callback.',
    matchedClusterId,
    nearDuplicates: params.nearDuplicates,
    confidenceScore:
      typeof parsed.confidenceScore === 'number'
        ? Math.min(0.99, Math.max(0.5, Number(parsed.confidenceScore.toFixed(2))))
        : 0.84,
    guardrailNotice:
      'Advisory decision-support only. De-identified prior to model inference; no automated adverse action permitted.',
  };
}

export async function transcribeConsentedAudioWithGemini(params: {
  audioBase64: string;
  mimeType: string;
}): Promise<string> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: params.mimeType,
            data: params.audioBase64,
          },
        },
        {
          text: 'Transcribe this consented CM Helpline 181 citizen grievance audio accurately in its original Hindi, English, or Hinglish.',
        },
      ],
    },
  });

  const transcript = response.text?.trim();
  if (!transcript) {
    throw new Error('Transcription returned empty output.');
  }
  return transcript;
}
