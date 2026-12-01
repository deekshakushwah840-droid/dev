import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeCsvCell, redactGrievancePii } from '../lib/redaction.ts';

describe('PII Redaction & CSV Safety', () => {
  it('masks Indian mobile numbers, Aadhaar UIDs, emails, and Samagra/Account IDs', () => {
    const raw =
      'My name is Ramesh Sharma, phone 9876543210, Aadhaar 1234 5678 9012, email ramesh.sharma@example.in, SAMAGRA: MP8829102.';
    const res = redactGrievancePii(raw);

    assert.equal(res.redactedText.includes('9876543210'), false);
    assert.equal(res.redactedText.includes('1234 5678 9012'), false);
    assert.equal(res.redactedText.includes('ramesh.sharma@example.in'), false);
    assert.equal(res.redactedText.includes('MP8829102'), false);
    assert.equal(res.redactedText.includes('Ramesh Sharma'), false);
    assert.ok(res.redactionCount >= 5);
  });

  it('masks Hindi complainant names and house numbers while preserving grievance meaning', () => {
    const raw = 'मेरा नाम सुरेश वर्मा है, मकान नंबर 42/B कोलार वार्ड में पानी नहीं आ रहा।';
    const res = redactGrievancePii(raw);

    assert.equal(res.redactedText.includes('सुरेश वर्मा'), false);
    assert.equal(res.redactedText.includes('42/B'), false);
    assert.ok(res.redactedText.includes('[REDACTED_NAME]'));
    assert.ok(res.redactedText.includes('पानी नहीं आ रहा'));
  });

  it('neutralizes CSV spreadsheet formula injection payloads', () => {
    assert.equal(escapeCsvCell('=CMD|calc'), `"'=CMD|calc"`);
    assert.equal(escapeCsvCell('+SUM(A1:A2)'), `"'+SUM(A1:A2)"`);
    assert.equal(escapeCsvCell('Normal "quoted" text'), `"Normal ""quoted"" text"`);
  });
});
