/*
 * Apply the saved font scale and family before the main application boots so
 * a learner does not see a flash of the default typography on reload.
 * This is a classic script (not a module) so it runs before app.js.
 */
(function applyStoredFontScale() {
  try {
    const raw = localStorage.getItem('aie-academy-progress-v1');
    if (!raw) return;
    const progress = JSON.parse(raw);
    const family = progress?.settings?.fontFamily;
    if (['editorial', 'sans', 'serif'].includes(family)) {
      document.documentElement.dataset.fontFamily = family;
    }
    const requested = Number(progress?.settings?.fontScale);
    if (!Number.isFinite(requested)) return;
    const scale = Math.min(1.3, Math.max(0.9, Math.round(requested * 100) / 100));
    document.documentElement.style.setProperty('--font-scale', String(scale));
    document.documentElement.dataset.fontScale = String(scale);
  } catch {
    // A corrupt localStorage entry is handled by app.js; keep the default scale.
  }
})();
