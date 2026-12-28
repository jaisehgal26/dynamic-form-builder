// Inline script string that runs before React hydrates, so the first paint
// already has the right brightness. Reads the saved choice from localStorage
// and sets data-mode on <html>, which the UI Kit reads.
//
// Public form pages (/f/...) always render light because form creators
// control their own colors.

export const THEME_STORAGE_KEY = "ff-theme";

export const themeScript = `(function(){
  var root = document.documentElement;
  try {
    var mode = 'light';
    if (location.pathname.indexOf('/f/') !== 0) {
      mode = localStorage.getItem('${THEME_STORAGE_KEY}') || 'system';
      if (mode === 'system') {
        mode = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
    }
    root.dataset.mode = mode;
  } catch (e) {}
})();`;
