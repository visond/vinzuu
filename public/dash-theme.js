/* Loaded in the <head> of the admin and Sellers & Garages dashboards, before anything is drawn,
   so a person who chose dark mode never sees a white flash. The choice is kept on this device. */
(() => {
  let theme = null;
  try { theme = localStorage.getItem('vz.dash.theme'); } catch (e) { /* private mode */ }
  document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
})();
