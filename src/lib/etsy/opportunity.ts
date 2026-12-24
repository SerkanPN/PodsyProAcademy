export type OpportunityTier = 'golden' | 'rising' | 'balanced' | 'saturated';

export interface OpportunityScoreInput {
  etsyTotalCount: number;
  avgViews: number;
  avgFavorers: number;
  deltaAvgViews?: number;
  deltaAvgFavorers?: number;
  deltaTotalCount?: number;
  fetchedCount?: number;
  qualifiedCount?: number;
}

export interface OpportunityScoreResult {
  score: number;
  tier: OpportunityTier;
  label: string;
  demandScore: number;
  competitionScore: number;
  momentumScore: number;
}

export function computeKeywordOpportunityScore(
  input: OpportunityScoreInput
): OpportunityScoreResult {
  const totalCount = Math.max(0, Number(input.etsyTotalCount || 0));
  const avgViews = Math.max(0, Number(input.avgViews || 0));
  const avgFavs = Math.max(0, Number(input.avgFavorers || 0));
  const deltaViews = Number(input.deltaAvgViews || 0);
  const deltaFavs = Number(input.deltaAvgFavorers || 0);
  const deltaTotal = Number(input.deltaTotalCount || 0);
  const fetched = Math.max(0, Number(input.fetchedCount || 0));
  const qualified = Math.max(0, Number(input.qualifiedCount || 0));

  // 1. Demand (0 - 44 pts)
  const favPts = Math.min(22, Math.round(Math.log10(avgFavs + 1) * 9.5));
  const viewPts = Math.min(14, Math.round(Math.log10(avgViews + 1) * 4.5));
  const qualRatio = fetched > 0 ? Math.min(1, qualified / fetched) : 0.4;
  const qualPts = Math.round(qualRatio * 8);
  const demandScore = favPts + viewPts + qualPts;

  // 2. Blue-ocean / Low Competition (0 - 36 pts)
  let compBase = 4;
  if (totalCount === 0) compBase = 16;
  else if (totalCount <= 2500) compBase = 30;
  else if (totalCount <= 10000) compBase = 26;
  else if (totalCount <= 35000) compBase = 20;
  else if (totalCount <= 100000) compBase = 14;
  else if (totalCount <= 350000) compBase = 8;
  const compDeltaBonus = deltaTotal <= 0 ? 6 : deltaTotal < 100 ? 3 : 0;
  const competitionScore = Math.min(36, compBase + compDeltaBonus);

  // 3. Velocity / Daily Momentum (0 - 20 pts)
  const momViews = deltaViews > 0 ? Math.min(10, Math.round(Math.log10(deltaViews + 1) * 4.5)) : 0;
  const momFavs = deltaFavs > 0 ? Math.min(10, Math.round(Math.log10(deltaFavs + 1) * 6)) : 0;
  const momentumScore = momViews + momFavs;

  const score = Math.max(5, Math.min(99, demandScore + competitionScore + momentumScore));

  let tier: OpportunityTier = 'balanced';
  let label = 'Dengeli';
  if (score >= 70) {
    tier = 'golden';
    label = 'Altın Fırsat';
  } else if (score >= 52) {
    tier = 'rising';
    label = 'Yükselen Niş';
  } else if (score < 36) {
    tier = 'saturated';
    label = 'Doygun';
  }

  return {
    score,
    tier,
    label,
    demandScore,
    competitionScore,
    momentumScore,
  };
}
