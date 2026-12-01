export interface RedactionResult {
  redactedText: string;
  redactionCount: number;
  findings: string[];
}

const REDACTION_PATTERNS: Array<{ label: string; regex: RegExp; replacement: string }> = [
  {
    label: 'Email Address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: '[REDACTED_EMAIL]',
  },
  {
    label: 'Aadhaar / 12-Digit ID',
    regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
    replacement: '[REDACTED_UID]',
  },
  {
    label: 'PAN Identifier',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
    replacement: '[REDACTED_PAN]',
  },
  {
    label: 'IFSC Code',
    regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/g,
    replacement: '[REDACTED_IFSC]',
  },
  {
    label: 'Indian Mobile Number',
    regex: /(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g,
    replacement: '[REDACTED_PHONE]',
  },
  {
    label: 'Samagra / Ration / Account ID',
    regex: /\b(?:SAMAGRA|ACCT|A\/C|UID|RATION|CONSUMER)[\s:#-]*[A-Z0-9-]{6,18}\b/gi,
    replacement: '[REDACTED_ACCOUNT_ID]',
  },
  {
    label: 'Bank Account Number',
    regex: /\b\d{11,18}\b/g,
    replacement: '[REDACTED_BANK_ACCT]',
  },
  {
    label: 'House / Door Address Identifier (EN)',
    regex: /\b(?:H\.?\s*No\.?|House\s*No\.?|Plot\s*No\.?)\s*[:#-]?\s*[A-Za-z0-9\/-]{1,12}/gi,
    replacement: '[REDACTED_HOUSE_NO]',
  },
  {
    label: 'House / Door Address Identifier (HI)',
    regex: /(?:मकान\s*नंबर|मकान\s*नं\.?|प्लॉट\s*नं\.?)\s*[:#-]?\s*[A-Za-z0-9\u0900-\u097F\/-]{1,12}/g,
    replacement: '[REDACTED_HOUSE_NO]',
  },
  {
    label: 'Named Complainant Reference (EN)',
    regex: /\b(?:my name is|complainant|applicant|shri|smt\.?|mr\.?|mrs\.?|ms\.?)\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}/gi,
    replacement: '[REDACTED_NAME]',
  },
  {
    label: 'Named Complainant Reference (HI)',
    regex: /(?:मेरा\s+नाम|शिकायतकर्ता|आवेदक|श्री|श्रीमती)\s+[\u0900-\u097F]{2,20}(?:\s+[\u0900-\u097F]{2,20})?/g,
    replacement: '[REDACTED_NAME]',
  },
];

/**
 * Deterministically strips personally identifiable information (PII) from
 * Hindi, English, and Hinglish grievance text prior to storage, display, or AI inference.
 */
export function redactGrievancePii(input: string): RedactionResult {
  if (!input || typeof input !== 'string') {
    return { redactedText: '', redactionCount: 0, findings: [] };
  }

  let output = input.trim();
  let totalCount = 0;
  const findingsSet = new Set<string>();

  for (const rule of REDACTION_PATTERNS) {
    const matches = output.match(rule.regex);
    if (matches && matches.length > 0) {
      totalCount += matches.length;
      findingsSet.add(`${rule.label} (${matches.length})`);
      output = output.replace(rule.regex, rule.replacement);
    }
  }

  return {
    redactedText: output,
    redactionCount: totalCount,
    findings: Array.from(findingsSet),
  };
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) and quotes CSV cells safely.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = formulaSafe.replace(/"/g, '""');
  return `"${escaped}"`;
}
