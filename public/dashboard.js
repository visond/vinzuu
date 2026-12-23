/* The dashboard frame shared by the admin page and Vinzuu Sellers & Garages: a sidebar with the
   sections (a drawer on phones), a top bar with the section title, light/dark switch and account
   menu, and stat tiles with an icon. Loaded after common.js and before admin.js / business.js.
   Icons are static, trusted SVG strings (no user data). */
'use strict';

const Dash = (() => {
  const P = (d) => `<path d="${d}"/>`;
  const svgWrap = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  const ICON_PARTS = {
    overview: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>',
    inbox: P('M3.5 13.5 6 5.5a1.5 1.5 0 0 1 1.4-1h9.2a1.5 1.5 0 0 1 1.4 1l2.5 8') + P('M3.5 13.5V18a1.5 1.5 0 0 0 1.5 1.5h14a1.5 1.5 0 0 0 1.5-1.5v-4.5h-5l-1.5 2.5h-4L8.5 13.5z'),
    flag: P('M5 21V4') + P('M5 4.5h11.5l-2 4 2 4H5'),
    box: P('M12 3 20 7.5v9L12 21l-8-4.5v-9z') + P('M4 7.5 12 12l8-4.5M12 12v9'),
    store: P('M4 9h16l-1.2-4.2A1 1 0 0 0 17.8 4H6.2a1 1 0 0 0-1 .8L4 9z') + P('M5 9v10h14V9M9 19v-5h6v5'),
    wrench: P('M14.7 6.3a4 4 0 0 0-5.4 5.4L3.5 17.5a1.8 1.8 0 0 0 2.5 2.5l5.8-5.8a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.5-.5-2.4 2.6-2.6z'),
    users: '<circle cx="9" cy="8.5" r="3.5"/>' + P('M2.5 20a6.5 6.5 0 0 1 13 0') + P('M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.5a6.5 6.5 0 0 1 3.5 5.5'),
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/>' + P('M3.5 10h17M8 3v4M16 3v4'),
    star: P('m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z'),
    hash: P('M9 3.5 7 20.5M17 3.5l-2 17M4 8.5h16.5M3.5 15.5H20'),
    search: '<circle cx="11" cy="11" r="6.5"/>' + P('m16 16 4.5 4.5'),
    missing: '<circle cx="11" cy="11" r="6.5"/>' + P('m16 16 4.5 4.5M8.8 8.8l4.4 4.4M13.2 8.8l-4.4 4.4'),
    car: P('M3 16v-3.5l2-5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5l2 5V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z') + P('M3.5 12.5h17') + '<circle cx="7.5" cy="17" r="1.6"/><circle cx="16.5" cy="17" r="1.6"/>',
    log: '<rect x="5" y="4" width="14" height="17" rx="2"/>' + P('M9 4V2.8h6V4M8.5 10h7M8.5 14h7M8.5 18h4'),
    tag: P('M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.7 6.7a1.4 1.4 0 0 1-2 0z') + '<circle cx="8" cy="8" r="1.4"/>',
    plus: '<circle cx="12" cy="12" r="8.5"/>' + P('M12 8v8M8 12h8'),
    user: '<circle cx="12" cy="8" r="4"/>' + P('M4 21a8 8 0 0 1 16 0'),
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/>' + P('M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M3 12.5h18'),
    coins: '<ellipse cx="12" cy="6.5" rx="7" ry="3"/>' + P('M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5'),
    alert: P('M12 3.5 2.8 19.5h18.4z') + P('M12 10v4.5M12 17.2v.1'),
    pause: '<circle cx="12" cy="12" r="8.5"/>' + P('M10 9v6M14 9v6'),
    check: '<circle cx="12" cy="12" r="8.5"/>' + P('m8.3 12.3 2.6 2.6 4.8-5.3'),
    clock: '<circle cx="12" cy="12" r="8.5"/>' + P('M12 7.5V12l3 2'),
    help: '<circle cx="12" cy="12" r="8.5"/>' + P('M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.6v.2'),
    sun: '<circle cx="12" cy="12" r="4"/>' + P('M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4'),
    moon: P('M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'),
    menu: P('M4 6.5h16M4 12h16M4 17.5h16'),
    close: P('M6 6l12 12M18 6 6 18'),
    logout: P('M14 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4') + P('M10 16.5 5.5 12 10 7.5M5.5 12H15'),
  };

  function icon(name) {
    const t = document.createElement('template');
    t.innerHTML = svgWrap(ICON_PARTS[name] || ICON_PARTS.overview);
    return t.content.firstElementChild;
  }

  const $ = (id) => document.getElementById(id);
  const phone = () => window.matchMedia('(max-width: 960px)').matches;

  function setDrawer(open) {
    document.body.classList.toggle('dash-drawer-open', open);
    const b = $('dash-burger');
    if (b) b.setAttribute('aria-expanded', String(open));
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('vz.dash.theme', theme); } catch (e) { /* private mode */ }
    const b = $('dash-theme');
    if (!b) return;
    const dark = theme === 'dark';
    b.replaceChildren(icon(dark ? 'sun' : 'moon'));
    b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    b.title = dark ? 'Light mode' : 'Dark mode';
  }

  /** Wire the burger, the scrim behind the drawer and the light/dark switch. Call once. */
  function init() {
    const burger = $('dash-burger');
    if (burger) {
      burger.replaceChildren(icon('menu'));
      burger.addEventListener('click', () => setDrawer(!document.body.classList.contains('dash-drawer-open')));
    }
    const closeBtn = $('dash-close');
    if (closeBtn) { closeBtn.replaceChildren(icon('close')); closeBtn.addEventListener('click', () => { setDrawer(false); if (burger) burger.focus(); }); }
    const scrim = $('dash-scrim');
    if (scrim) scrim.addEventListener('click', () => setDrawer(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('dash-drawer-open')) { setDrawer(false); if (burger) burger.focus(); }
    });
    const themeBtn = $('dash-theme');
    if (themeBtn) {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
      themeBtn.addEventListener('click', () => setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));
    }
    document.querySelectorAll('[data-dash-icon]').forEach((el) => el.prepend(icon(el.dataset.dashIcon)));
  }

  /** Show or hide the frame: the sidebar is only there once someone is signed in to a dashboard. */
  function on(yes = true) {
    document.body.classList.toggle('dash-ready', yes);
    if (!yes) setDrawer(false);
  }

  /** groups: [{ label, items: [[key, label, iconName]] }]. Buttons keep the id "tab-<key>" and
   *  role "tab", so the pages' own showTab() marks the current one with aria-selected. */
  function nav(groups, onPick) {
    const out = [];
    for (const g of groups) {
      if (g.label) out.push(h('p', { class: 'dash-nav-label', role: 'presentation', text: g.label }));
      for (const [key, label, iconName] of g.items) {
        out.push(h('button', { type: 'button', role: 'tab', id: `tab-${key}`, class: 'dash-nav-item', onclick: () => onPick(key) },
          icon(iconName), h('span', { class: 'dash-nav-text', text: label }), h('span', { class: 'dash-badge', id: `badge-${key}`, hidden: true })));
      }
    }
    $('tabs').replaceChildren(...out);
  }

  /** The section now open: its name goes in the top bar and the tab title, and the drawer closes on a phone. */
  let lastKey = null;
  function active(label, key) {
    const t = $('dash-title');
    if (t) t.textContent = label;
    document.title = `${label} | ${document.title.split(' | ').pop()}`;
    if (phone()) setDrawer(false);
    // A new section starts at the top; re-drawing the same one after a save keeps the place.
    if (key !== lastKey) window.scrollTo({ top: 0 });
    lastKey = key;
  }

  /** A small count beside a section name, e.g. applications waiting. Zero hides it. */
  function badge(key, n, tone = 'new') {
    const b = $(`badge-${key}`);
    if (!b) return;
    b.hidden = !n;
    b.textContent = n > 99 ? '99+' : String(n || '');
    b.className = `dash-badge dash-badge-${tone}`;
    b.setAttribute('aria-label', `${n} waiting`);
  }

  /** A stat tile: icon, big number, label. tone 'new' or 'warn' tints it when it needs a look. */
  function stat(n, [one, many], tone, iconName) {
    return h('div', { class: `stat${tone ? ` stat-${tone}` : ''}` },
      h('span', { class: 'stat-icon' }, icon(iconName || 'overview')),
      h('span', { class: 'stat-body' }, h('b', { text: String(n) }), h('span', { text: n === 1 ? one : many })));
  }

  return { init, on, nav, active, badge, stat, icon };
})();
