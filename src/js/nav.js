/**
 * SubAtomic — src/js/nav.js
 * Tab navigation between the four main pages.
 */

/** @type {string} */
let _currentPage = 'sm';

/**
 * Switch the visible page and update nav tab states.
 * Lazily initialises canvas-based pages on first visit.
 * @param {'sm'|'feynman'|'decay'|'lhc'} id
 */
function showPage(id) {
  // Hide current page
  const pages = document.querySelectorAll('.page');
  const tabs  = document.querySelectorAll('.nav-tab');
  pages.forEach(p => p.classList.remove('active'));
  tabs.forEach(t  => {
    t.classList.remove('active');
    t.setAttribute('aria-selected', 'false');
  });

  // Show target
  document.getElementById('page-' + id).classList.add('active');
  const order = ['sm', 'feynman', 'decay', 'lhc'];
  const idx = order.indexOf(id);
  if (idx !== -1) {
    tabs[idx].classList.add('active');
    tabs[idx].setAttribute('aria-selected', 'true');
  }

  _currentPage = id;

  // Lazy canvas init
  if (id === 'feynman') initFeynCanvas();
  if (id === 'decay')   initDecayCanvas();
  if (id === 'lhc')     initLHCCanvas();
}

// Resize canvases when window size changes
window.addEventListener('resize', () => {
  if (_currentPage === 'feynman') {
    const feynCanvas = document.getElementById('feynCanvas');
    const wrap = document.getElementById('feyn-canvas-wrap');
    feynCanvas.width  = wrap.clientWidth;
    feynCanvas.height = wrap.clientHeight;
    if (typeof selectedFeyn !== 'undefined' && selectedFeyn) drawFeynman(selectedFeyn);
  }
  if (_currentPage === 'decay') {
    const decayCanvas = document.getElementById('decayCanvas');
    const wrap = document.getElementById('decay-canvas-wrap');
    decayCanvas.width  = wrap.clientWidth;
    decayCanvas.height = wrap.clientHeight;
    if (typeof selectedDecay !== 'undefined' && selectedDecay) drawDecayTree(selectedDecay);
  }
  if (_currentPage === 'lhc') {
    const lhcCanvas = document.getElementById('lhcCanvas');
    const wrap = document.getElementById('lhc-canvas-wrap');
    lhcCanvas.width  = wrap.clientWidth;
    lhcCanvas.height = wrap.clientHeight;
    if (typeof lhcRunning !== 'undefined' && !lhcRunning) drawLHCBackground();
  }
});
