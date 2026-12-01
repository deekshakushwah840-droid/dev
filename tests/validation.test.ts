import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AnalyzeGrievanceSchema,
  ImportedTicketSchema,
  TranscribeAudioSchema,
} from '../lib/validation.ts';

describe('API Input & Governance Validation Schemas', () => {
  it('rejects audio transcription requests without explicit consent', () => {
    const unconsented = TranscribeAudioSchema.safeParse({
      consentVerified: false,
      mimeType: 'audio/webm',
      audioBase64: 'UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
    });
    assert.equal(unconsented.success, false);
  });

  it('accepts valid consented audio payloads', () => {
    const consented = TranscribeAudioSchema.safeParse({
      consentVerified: true,
      mimeType: 'audio/webm',
      audioBase64: 'UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
    });
    assert.equal(consented.success, true);
  });

  it('enforces minimum length and valid district/department enums on grievance analysis', () => {
    const tooShort = AnalyzeGrievanceSchema.safeParse({ grievanceText: 'short' });
    assert.equal(tooShort.success, false);

    const valid = AnalyzeGrievanceSchema.safeParse({
      grievanceText: 'Water supply has not reached tail-end houses in Kolar Ward 81 for 4 days.',
      district: 'Bhopal',
      blockOrZone: 'Kolar Ward 81',
    });
    assert.equal(valid.success, true);
  });

  it('validates imported pilot dataset rows safely', () => {
    const invalidDept = ImportedTicketSchema.safeParse({
      district: 'Bhopal',
      department: 'Invalid Department',
      text: 'Sample grievance description for testing.',
    });
    assert.equal(invalidDept.success, false);
  });
});
