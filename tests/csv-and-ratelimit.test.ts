import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseBatchGrievanceUpload, serializeRedactedRecordsToCsv } from '../lib/csv.ts';
import { checkRateLimit, resetRateLimitStore } from '../lib/rate-limit.ts';
import { PILOT_GRIEVANCES_SEED } from '../lib/pilot-data.ts';

describe('CSV/JSON Batch Ingestion & Rate Limiting', () => {
  it('parses CSV batch rows and masks PII automatically on ingest', () => {
    const csv = [
      'id,district,blockOrZone,department,text,isRepeat,reopenCount',
      'CSV-101,Bhopal,Kolar Ward 81,Public Health Engineering (PHE),"My name is Mohan Lal phone 9876543210 no water supply in ward",true,1',
    ].join('\n');

    const records = parseBatchGrievanceUpload(csv, 'csv');
    assert.equal(records.length, 1);
    assert.equal(records[0].id, 'CSV-101');
    assert.equal(records[0].redactedText.includes('9876543210'), false);
    assert.equal(records[0].redactedText.includes('Mohan Lal'), false);
    assert.equal(records[0].isRepeat, true);
    assert.ok(records[0].piiRedactionCount >= 2);
  });

  it('parses JSON batch rows and rejects non-array JSON payloads', () => {
    assert.throws(() => parseBatchGrievanceUpload('{"invalid":true}', 'json'));

    const json = JSON.stringify([
      {
        district: 'Indore',
        blockOrZone: 'Sanwer Block',
        department: 'Energy & Discom',
        text: 'Transformer tripped again in Sanwer feeder after temporary patch.',
        isRepeat: true,
      },
    ]);
    const records = parseBatchGrievanceUpload(json, 'json');
    assert.equal(records.length, 1);
    assert.equal(records[0].district, 'Indore');
  });

  it('serializes redacted grievance records to formula-safe CSV', () => {
    const csv = serializeRedactedRecordsToCsv(PILOT_GRIEVANCES_SEED.slice(0, 2));
    const lines = csv.split('\n');
    assert.equal(lines.length, 3);
    assert.ok(lines[0].includes('"TicketID"'));
    assert.ok(lines[1].includes('CMH-181-90412'));
  });

  it('enforces sliding-window rate limits per key', () => {
    resetRateLimitStore();
    const r1 = checkRateLimit('test-ip', 2, 60_000);
    const r2 = checkRateLimit('test-ip', 2, 60_000);
    const r3 = checkRateLimit('test-ip', 2, 60_000);

    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
    assert.equal(r3.allowed, false);
    assert.equal(r3.remaining, 0);
    assert.ok(r3.retryAfterSeconds >= 1);
  });
});
