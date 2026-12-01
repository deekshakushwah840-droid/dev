import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  prepareConsentedAudioInput,
  prepareGrievanceAnalysisInput,
} from '../lib/intake-pipeline.ts';
import { PILOT_GRIEVANCES_SEED } from '../lib/pilot-data.ts';
import { resetRateLimitStore } from '../lib/rate-limit.ts';

describe('API Intake Pipeline Security & Governance Guards', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it('rejects short grievance text with 400 and redacts PII + matches duplicates on valid input', () => {
    const shortRes = prepareGrievanceAnalysisInput(
      { grievanceText: 'short' },
      'client-1',
      PILOT_GRIEVANCES_SEED
    );
    assert.equal(shortRes.ok, false);
    if (!shortRes.ok) assert.equal(shortRes.status, 400);

    const validRes = prepareGrievanceAnalysisInput(
      {
        grievanceText:
          'कोलार वार्ड 81 में नल जल का पानी नहीं आ रहा। फोन 9876543210 पर संपर्क करें।',
        district: 'Bhopal',
        blockOrZone: 'Kolar Ward 81',
      },
      'client-1',
      PILOT_GRIEVANCES_SEED
    );
    assert.equal(validRes.ok, true);
    if (validRes.ok) {
      assert.equal(validRes.redactedText.includes('9876543210'), false);
      assert.ok(validRes.redactionCount >= 1);
      assert.ok(validRes.nearDuplicates.length >= 1);
      assert.equal(validRes.nearDuplicates[0].clusterId, 'RC-PHE-01');
    }
  });

  it('enforces 403 when consentVerified is false and 400 for invalid base64 on audio intake', () => {
    const unconsented = prepareConsentedAudioInput(
      {
        consentVerified: false,
        mimeType: 'audio/webm',
        audioBase64: 'UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
      },
      'client-2'
    );
    assert.equal(unconsented.ok, false);
    if (!unconsented.ok) assert.equal(unconsented.status, 403);

    const invalidAudio = prepareConsentedAudioInput(
      {
        consentVerified: true,
        mimeType: 'audio/webm',
        audioBase64: 'not!valid@base64$$$payload',
      },
      'client-2'
    );
    assert.equal(invalidAudio.ok, false);
    if (!invalidAudio.ok) assert.equal(invalidAudio.status, 400);
  });

  it('returns 429 with Retry-After header when rate limit is exceeded', () => {
    for (let i = 0; i < 15; i++) {
      prepareConsentedAudioInput(
        {
          consentVerified: true,
          mimeType: 'audio/webm',
          audioBase64: 'UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
        },
        'burst-client'
      );
    }
    const blocked = prepareConsentedAudioInput(
      {
        consentVerified: true,
        mimeType: 'audio/webm',
        audioBase64: 'UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=',
      },
      'burst-client'
    );
    assert.equal(blocked.ok, false);
    if (!blocked.ok) {
      assert.equal(blocked.status, 429);
      assert.ok(blocked.headers?.['Retry-After']);
    }
  });
});
