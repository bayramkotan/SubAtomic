/**
 * SubAtomic — src/js/main.js
 * Application bootstrap — called after all other scripts load.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Standard Model page
  buildSMTable();

  // Feynman diagram list
  buildFeynList();

  // Decay chain list
  buildDecayList();

  // LHC expected processes default state
  updateExpected();

  console.info(
    '%cSubAtomic v1.0',
    'color:#60a5fa;font-family:monospace;font-size:14px;font-weight:bold',
  );
  console.info(
    '%c17 parçacık · 6 Feynman diyagramı · 6 bozunma zinciri · LHC simülatörü',
    'color:#4a6080;font-family:monospace',
  );
});
