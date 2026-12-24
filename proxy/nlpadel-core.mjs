// Host-agnostic nlpadel rekentool client. Runs in a Cloudflare Worker (and in
// Node ≥18) with global fetch — NO Playwright, NO browser. It exists only to
// sidestep the browser's CORS restriction; nlpadel itself needs no
// authentication. Stateless and anonymous.
//
// Mirrors the pure logic in scripts/fetch-core.js — keep the request body,
// response parsing, and scenario list identical.

// The rekentool page (rebuilt in Nuxt, Dec 2026) POSTs JSON here — no form, token or cookies.
const NLPADEL_API = 'https://www.nlpadel.nl/api/clubs/elo/padel';

// Score scenarios — must match scenarios.js (the UI maps deltas by index).
export const WIN_SCENARIOS = [
  { diff: '+12', label: '6-0, 6-0',        sets: [[6,0],[6,0]], superTiebreak: null },
  { diff: '+11', label: '6-0, 6-1',        sets: [[6,0],[6,1]], superTiebreak: null },
  { diff: '+10', label: '6-1, 6-1',        sets: [[6,1],[6,1]], superTiebreak: null },
  { diff: '+9', label: '6-1, 6-2',        sets: [[6,1],[6,2]], superTiebreak: null },
  { diff: '+8', label: '6-2, 6-2',        sets: [[6,2],[6,2]], superTiebreak: null },
  { diff: '+7', label: '6-2, 6-3',        sets: [[6,2],[6,3]], superTiebreak: null },
  { diff: '+6', label: '6-3, 6-3',        sets: [[6,3],[6,3]], superTiebreak: null },
  { diff: '+5', label: '6-3, 6-4',        sets: [[6,3],[6,4]], superTiebreak: null },
  { diff: '+4', label: '6-4, 6-4',        sets: [[6,4],[6,4]], superTiebreak: null },
  { diff: '+3', label: '7-6, 6-4',        sets: [[7,6],[6,4]], superTiebreak: null },
  { diff: '+2', label: '7-6, 7-6',        sets: [[7,6],[7,6]], superTiebreak: null },
  { diff: '+1', label: '6-4, 4-6, 7-6',   sets: [[6,4],[4,6],[7,6]], superTiebreak: null },
  { diff: '≤ 0', label: '7-6, 4-6, 7-6',   sets: [[7,6],[4,6],[7,6]], superTiebreak: null },
];
export const LOSS_SCENARIOS = [
  { diff: '−12', label: '0-6, 0-6',        sets: [[0,6],[0,6]], superTiebreak: null },
  { diff: '−11', label: '0-6, 1-6',        sets: [[0,6],[1,6]], superTiebreak: null },
  { diff: '−10', label: '1-6, 1-6',        sets: [[1,6],[1,6]], superTiebreak: null },
  { diff: '−9', label: '1-6, 2-6',        sets: [[1,6],[2,6]], superTiebreak: null },
  { diff: '−8', label: '2-6, 2-6',        sets: [[2,6],[2,6]], superTiebreak: null },
  { diff: '−7', label: '2-6, 3-6',        sets: [[2,6],[3,6]], superTiebreak: null },
  { diff: '−6', label: '3-6, 3-6',        sets: [[3,6],[3,6]], superTiebreak: null },
  { diff: '−5', label: '3-6, 4-6',        sets: [[3,6],[4,6]], superTiebreak: null },
  { diff: '−4', label: '4-6, 4-6',        sets: [[4,6],[4,6]], superTiebreak: null },
  { diff: '−3', label: '6-7, 4-6',        sets: [[6,7],[4,6]], superTiebreak: null },
  { diff: '−2', label: '6-7, 6-7',        sets: [[6,7],[6,7]], superTiebreak: null },
  { diff: '−1', label: '4-6, 6-4, 6-7',   sets: [[4,6],[6,4],[6,7]], superTiebreak: null },
  { diff: '≥ 0', label: '6-7, 6-4, 6-7',   sets: [[6,7],[6,4],[6,7]], superTiebreak: null },
];

function normalizeGender(s) {
  const t = String(s || '').trim().toLowerCase();
  if (/^(v|f|vrouw|dame|dames|female|w)/.test(t)) return 'female';
  return 'male';
}

// Field names + gender coding (M=0, else 1) taken from nlpadel's own page bundle.
function buildNlpadelBody({ R1, R2, R3, R4, genders, sets, superTiebreak, team1Wins }) {
  const g = (genders || []).map(x => (x === 'female' ? 1 : 0));
  const [s1, s2, s3] = sets;
  const third = superTiebreak || s3;
  return {
    ratingHomePlayer1: R1, genderHomePlayer1: g[0] || 0,
    ratingHomePlayer2: R2, genderHomePlayer2: g[1] || 0,
    ratingVisitorPlayer1: R3, genderVisitorPlayer1: g[2] || 0,
    ratingVisitorPlayer2: R4, genderVisitorPlayer2: g[3] || 0,
    winnerIsHome: !!team1Wins,
    set3TieBreak: !!superTiebreak,
    resultHomeSet1: s1[0], resultVisitorSet1: s1[1],
    resultHomeSet2: s2[0], resultVisitorSet2: s2[1],
    ...(third ? { resultHomeSet3: third[0], resultVisitorSet3: third[1] } : {}),
  };
}

function parseNlpadelResponse(json) {
  const deltaTeam1 = Number(json && json.homeRatingDelta);
  const deltaTeam2 = Number(json && json.visitorRatingDelta);
  // Strictly zero-sum; anything else means the API changed — fail loudly.
  if (!Number.isFinite(deltaTeam1) || Math.abs(deltaTeam1 + deltaTeam2) > 0.001) {
    throw new Error(`onverwachte nlpadel-respons: ${JSON.stringify(json).slice(0, 200)}`);
  }
  return { deltaTeam1, deltaTeam2 };
}

async function fetchScenarioDelta(params, scenario, team1Wins) {
  const body = buildNlpadelBody({ ...params, sets: scenario.sets, superTiebreak: scenario.superTiebreak, team1Wins });
  for (let attempt = 1; ; attempt++) {
    const resp = await fetch(NLPADEL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    if (resp.ok) return parseNlpadelResponse(await resp.json()).deltaTeam1;
    if (attempt >= 3) throw new Error(`nlpadel gaf HTTP ${resp.status} voor ${scenario.label}`);
  }
}

// ── public API ───────────────────────────────────────────────────────────────

// ratings: [R1,R2,R3,R4] numbers; genders: 4× 'm'/'v'/'male'/'female'.
export async function fetchAllDeltas({ ratings, genders }) {
  const [R1, R2, R3, R4] = ratings.map(Number);
  const params = { R1, R2, R3, R4, genders: (genders || []).map(normalizeGender) };
  const [winDeltas, lossDeltas] = await Promise.all([
    Promise.all(WIN_SCENARIOS.map(s => fetchScenarioDelta(params, s, true))),
    Promise.all(LOSS_SCENARIOS.map(s => fetchScenarioDelta(params, s, false))),
  ]);
  return { winDeltas, lossDeltas };
}
