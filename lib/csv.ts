import { escapeCsvCell, redactGrievancePii } from './redaction.ts';
import { detectLanguageScript } from './similarity.ts';
import { ImportedTicketSchema } from './validation.ts';
import type { GrievanceRecord } from './types.ts';

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

/**
 * Parses a de-identified JSON array or CSV upload into validated, PII-redacted GrievanceRecords.
 */
export function parseBatchGrievanceUpload(
  content: string,
  format: 'json' | 'csv'
): GrievanceRecord[] {
  const rawRows: Array<Record<string, unknown>> = [];

  if (format === 'json') {
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) {
      throw new Error('JSON batch must be an array of grievance objects.');
    }
    for (const item of parsed.slice(0, 100)) {
      if (item && typeof item === 'object') {
        rawRows.push(item as Record<string, unknown>);
      }
    }
  } else {
    const lines = content
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new Error('CSV batch must contain a header row and at least one data row.');
    }
    const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
    for (const line of lines.slice(1, 101)) {
      const vals = splitCsvLine(line);
      const row: Record<string, unknown> = {};
      headers.forEach((h, idx) => {
        row[h] = vals[idx] ?? '';
      });
      rawRows.push({
        id: row.id || row.ticketid || undefined,
        district: row.district || 'Bhopal',
        blockOrZone: row.blockorzone || row.block || 'General Block',
        department: row.department || 'Public Health Engineering (PHE)',
        text: row.text || row.redactedtext || row.grievance || '',
        reopenCount: row.reopencount ? Number(row.reopencount) || 0 : 0,
        isRepeat: String(row.isrepeat).toLowerCase() === 'true',
      });
    }
  }

  const validRows: GrievanceRecord[] = [];
  for (let i = 0; i < rawRows.length; i++) {
    const check = ImportedTicketSchema.safeParse(rawRows[i]);
    if (!check.success) continue;

    const redacted = redactGrievancePii(check.data.text);
    const language = detectLanguageScript(redacted.redactedText);
    const suffix = String(i + 1).padStart(3, '0');

    validRows.push({
      id: check.data.id || `IMP-${Date.now().toString().slice(-4)}-${suffix}`,
      createdAt: new Date().toISOString().slice(0, 10),
      weekIndex: 12,
      district: check.data.district,
      blockOrZone: check.data.blockOrZone,
      department: check.data.department,
      taxonomyCode: 'IMP-BATCH-01',
      serviceStandardDays: 7,
      resolutionDays: null,
      language,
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

  return validRows;
}

/**
 * Generates a formula-injection-safe CSV string from redacted grievance records.
 */
export function serializeRedactedRecordsToCsv(records: GrievanceRecord[]): string {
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

  return lines.join('\n');
}
