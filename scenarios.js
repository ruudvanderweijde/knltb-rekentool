// Score scenarios shown in the calculator's delta tables: one per team-1 game
// difference. nlpadel's delta depends only on the winner and the total game
// difference (super tiebreak = 1 game), clamped at 0 for the winner (verified
// against the live API, Dec 2026) — so 13 rows per side cover every result.
// `label` is just one example score with that difference.
// Shared between the browser UI and the Node fetcher — order is significant
// (URL-encoded delta lists assume this ordering).

const WIN_SCENARIOS = [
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

const LOSS_SCENARIOS = [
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

if (typeof module !== 'undefined') {
  module.exports = { WIN_SCENARIOS, LOSS_SCENARIOS };
}
