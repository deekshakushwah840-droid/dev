import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { detectLanguageScript, findNearDuplicateMatches } from '../lib/similarity.ts';
import {
  computePilotMetrics,
  computeSpatialSummaries,
  computeWeeklyTrends,
  hydrateClustersFromRecords,
} from '../lib/analytics.ts';
import {
  PILOT_CLUSTERS_SEED,
  PILOT_GRIEVANCES_SEED,
  PILOT_INTERVENTIONS_SEED,
} from '../lib/pilot-data.ts';

describe('Bilingual Similarity & Root-Cause Analytics Engine', () => {
  it('accurately detects Hindi, Hinglish, and English scripts', () => {
    assert.equal(
      detectLanguageScript('कोलार वार्ड में पिछले तीन दिनों से नल जल आपूर्ति बंद है।'),
      'Hindi'
    );
    assert.equal(
      detectLanguageScript('Sanwer me bijli transformer kharab hai aur paani nahi aa raha'),
      'Hinglish'
    );
    assert.equal(
      detectLanguageScript('Distribution transformer fuse burned out in Sanwer block.'),
      'English'
    );
  });

  it('identifies near-duplicate grievances in the same district/block', () => {
    const query =
      'कोलार वार्ड 81 में नल जल योजना का पानी शाम को नहीं आ रहा, पंप मोटर ट्रिप हो रही है।';
    const matches = findNearDuplicateMatches(query, PILOT_GRIEVANCES_SEED, {
      district: 'Bhopal',
      blockOrZone: 'Kolar Ward 81',
      minScore: 0.16,
      limit: 3,
    });

    assert.ok(matches.length >= 1);
    assert.equal(matches[0].clusterId, 'RC-PHE-01');
    assert.ok(matches[0].similarityScore >= 0.2);
  });

  it('hydrates clusters, spatial summaries, weekly trends, and pilot KPIs consistently', () => {
    const clusters = hydrateClustersFromRecords(PILOT_CLUSTERS_SEED, PILOT_GRIEVANCES_SEED);
    const spatial = computeSpatialSummaries(PILOT_GRIEVANCES_SEED, clusters);
    const trends = computeWeeklyTrends(PILOT_GRIEVANCES_SEED, PILOT_INTERVENTIONS_SEED);
    const metrics = computePilotMetrics(
      PILOT_GRIEVANCES_SEED,
      clusters,
      PILOT_INTERVENTIONS_SEED
    );

    assert.equal(clusters.length, 5);
    assert.equal(spatial.length, 5);
    assert.equal(trends.length, 12);
    assert.equal(metrics.totalTickets, PILOT_GRIEVANCES_SEED.length);
    assert.ok(metrics.repeatComplaintRate > 0 && metrics.repeatComplaintRate < 100);
    assert.ok(metrics.meanTimeToIdentifyHours > 0);
  });
});
