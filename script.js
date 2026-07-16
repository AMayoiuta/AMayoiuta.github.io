const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// Subtle star twinkle using CSS variables for randomness
(() => {
  const root = document.documentElement;
  function randomize() {
    root.style.setProperty('--twinkle-a', (Math.random() * 0.5 + 0.5).toFixed(2));
    root.style.setProperty('--twinkle-b', (Math.random() * 0.5 + 0.5).toFixed(2));
  }
  randomize();
  setInterval(randomize, 2000);
})();

