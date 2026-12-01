import type { GrievanceLanguage, GrievanceRecord, SimilarityMatch } from './types';

const STOPWORDS = new Set([
  'the', 'is', 'in', 'at', 'of', 'on', 'and', 'or', 'to', 'for', 'with', 'a', 'an',
  'from', 'by', 'this', 'that', 'not', 'are', 'was', 'has', 'have', 'been', 'will',
  'no', 'still', 'issue', 'problem', 'complaint', 'grievance', 'since', 'days', 'week',
  'redacted_phone', 'redacted_uid', 'redacted_name', 'redacted_email', 'redacted_account_id',
  'redacted_house_no',
  // Hindi & Hinglish common stopwords
  'है', 'हैं', 'में', 'के', 'की', 'का', 'को', 'से', 'पर', 'और', 'नहीं', 'हो', 'रहा', 'रही',
  'गया', 'गई', 'कर', 'कि', 'यह', 'भी', 'तक', 'दिन', 'से', 'कोई', 'नही', 'मे', 'hai', 'hain',
  'nahi', 'nahin', 'ke', 'ki', 'ka', 'ko', 'se', 'me', 'mein', 'par', 'aur', 'raha', 'rahi',
]);

export function detectLanguageScript(text: string): GrievanceLanguage {
  const devanagariMatches = text.match(/[\u0900-\u097F]/g)?.length ?? 0;
  const latinMatches = text.match(/[A-Za-z]/g)?.length ?? 0;

  if (devanagariMatches > 8 && latinMatches <= 10) return 'Hindi';
  if (devanagariMatches > 4 && latinMatches > 10) return 'Hinglish';

  const hinglishCues = /\b(nahi|nahin|paani|bijli|sadak|kachra|pension|khata|ward|tehsil|samasya|shikayat|transformer|jal)\b/i;
  if (hinglishCues.test(text) && /\b(hai|hain|raha|rahi|karo|kripya|din)\b/i.test(text)) {
    return 'Hinglish';
  }
  return 'English';
}

export function tokenizeBilingual(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/\[redacted_[a-z_]+\]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ');

  return cleaned
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

function buildCharTrigrams(text: string): Set<string> {
  const normalized = text
    .toLowerCase()
    .replace(/\[redacted_[a-z_]+\]/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
  const grams = new Set<string>();
  if (normalized.length < 3) {
    if (normalized) grams.add(normalized);
    return grams;
  }
  for (let i = 0; i <= normalized.length - 3; i++) {
    grams.add(normalized.slice(i, i + 3));
  }
  return grams;
}

function jaccardSet(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Computes hybrid token + character trigram similarity between an incoming redacted grievance
 * and existing grievance records, boosting matches within the same district/block.
 */
export function findNearDuplicateMatches(
  queryText: string,
  records: GrievanceRecord[],
  options?: { district?: string; blockOrZone?: string; minScore?: number; limit?: number }
): SimilarityMatch[] {
  const minScore = options?.minScore ?? 0.16;
  const limit = options?.limit ?? 5;

  const queryTokens = new Set(tokenizeBilingual(queryText));
  const queryGrams = buildCharTrigrams(queryText);

  const scored: SimilarityMatch[] = [];

  for (const rec of records) {
    const targetCorpus = `${rec.redactedText} ${rec.englishSummary}`;
    const targetTokens = new Set(tokenizeBilingual(targetCorpus));
    const targetGrams = buildCharTrigrams(targetCorpus);

    const tokenSim = jaccardSet(queryTokens, targetTokens);
    const gramSim = jaccardSet(queryGrams, targetGrams);

    let geoBoost = 0;
    if (options?.district && rec.district.toLowerCase() === options.district.toLowerCase()) {
      geoBoost += 0.08;
    }
    if (
      options?.blockOrZone &&
      rec.blockOrZone.toLowerCase() === options.blockOrZone.toLowerCase()
    ) {
      geoBoost += 0.1;
    }

    const combined = Math.min(0.99, Number((tokenSim * 0.55 + gramSim * 0.45 + geoBoost).toFixed(3)));

    if (combined >= minScore) {
      const matchedTerms: string[] = [];
      for (const tok of queryTokens) {
        if (targetTokens.has(tok) && matchedTerms.length < 5) {
          matchedTerms.push(tok);
        }
      }

      scored.push({
        ticketId: rec.id,
        clusterId: rec.clusterId,
        district: rec.district,
        blockOrZone: rec.blockOrZone,
        similarityScore: combined,
        matchedTerms,
        redactedExcerpt:
          rec.redactedText.length > 130
            ? `${rec.redactedText.slice(0, 127)}...`
            : rec.redactedText,
      });
    }
  }

  return scored.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, limit);
}
