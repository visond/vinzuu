// "Ask Vinzuu": the floating car help chat on the customer pages.
// Talks to POST /api/chat (lib/chat.js). Builds its own markup, so a page only needs
// <script src="/chat.js" defer></script>. All text is set with textContent (never as HTML).
(function () {
  'use strict';
  if (document.getElementById('vz-chat')) return;

  const STORE = 'vinzuu-chat-v1';
  const SUGGESTIONS = [
    'When should I change the oil in a Toyota Corolla?',
    'My Hyundai brakes squeak. Is that dangerous?',
    'What does the battery light mean?',
    'Kia Sportage: which parts wear out first?',
  ];
  const WELCOME = "Hi! I'm the Vinzuu car help assistant. Ask me about Kia, Hyundai and Toyota cars, or a simple mechanics question.";
  const UNAVAILABLE = "The car help assistant isn't switched on yet. You can still find parts by your VIN, or book a garage and ask a mechanic.";

  let history = load();
  let available = null; // unknown until /api/chat/status answers
  let busy = false;

  function load() {
    try { const v = JSON.parse(sessionStorage.getItem(STORE) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
  }
  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-30))); } catch { /* private mode: keep it in memory */ }
  }
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function svg(markup) {
    const t = document.createElement('template');
    t.innerHTML = markup.trim(); // fixed icons only, never visitor text
    return t.content.firstChild;
  }

  // ---- markup ----
  const root = el('div', 'vz-chat');
  root.id = 'vz-chat';

  const launcher = el('button', 'vz-chat-launcher');
  launcher.type = 'button';
  launcher.setAttribute('aria-expanded', 'false');
  launcher.setAttribute('aria-controls', 'vz-chat-panel');
  launcher.append(
    svg('<svg viewBox="0 0 24 24" aria-hidden="true" class="vz-chat-ico"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.5.4-1.3.1-1.3-.6V16A2.5 2.5 0 0 1 4 13.5z" fill="currentColor"/><circle cx="8.5" cy="9.5" r="1.2" fill="#F5B700"/><circle cx="12" cy="9.5" r="1.2" fill="#F5B700"/><circle cx="15.5" cy="9.5" r="1.2" fill="#F5B700"/></svg>'),
    el('span', 'vz-chat-launcher-label', 'Ask Vinzuu'),
  );
  launcher.setAttribute('aria-label', 'Open car help chat');

  const panel = el('section', 'vz-chat-panel');
  panel.id = 'vz-chat-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Ask Vinzuu car help chat');

  const head = el('header', 'vz-chat-head');
  const avatar = svg('<svg class="vz-chat-avatar" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#10283B" stroke="#F5B700" stroke-width="2"/><g transform="translate(3.5,11.5) scale(0.4)"><path d="M3 18 Q3 10 13 9 L19 9 Q23 3 33 3 L41 9 L53 9 Q59 9 59 15 L59 18 Z" fill="#fff"/><circle cx="15" cy="19" r="4" fill="#0A1420"/><circle cx="47" cy="19" r="4" fill="#0A1420"/><rect x="57" y="12" width="3" height="3" rx="1" fill="#F5B700"/></g></svg>');
  const titles = el('div', 'vz-chat-titles');
  titles.append(el('h2', 'vz-chat-title', 'Ask Vinzuu'), el('p', 'vz-chat-sub', 'Car help · Kia, Hyundai, Toyota'));
  const newBtn = el('button', 'vz-chat-iconbtn', null);
  newBtn.type = 'button';
  newBtn.title = 'New chat';
  newBtn.setAttribute('aria-label', 'Start a new chat');
  newBtn.append(svg('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'));
  const closeBtn = el('button', 'vz-chat-iconbtn', null);
  closeBtn.type = 'button';
  closeBtn.title = 'Close';
  closeBtn.setAttribute('aria-label', 'Close chat');
  closeBtn.append(svg('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'));
  head.append(avatar, titles, newBtn, closeBtn);

  const log = el('div', 'vz-chat-log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');

  const form = el('form', 'vz-chat-form');
  const label = el('label', 'sr-only', 'Your question');
  label.htmlFor = 'vz-chat-input';
  const input = el('textarea', 'vz-chat-input');
  input.id = 'vz-chat-input';
  input.rows = 1;
  input.maxLength = 1200;
  input.placeholder = 'Ask about your car…';
  const send = el('button', 'vz-chat-send');
  send.type = 'submit';
  send.setAttribute('aria-label', 'Send');
  send.append(svg('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l15-7-5 15-2.5-6.2z" fill="currentColor"/></svg>'));
  form.append(label, input, send);

  const note = el('p', 'vz-chat-note', 'AI answers can be wrong. For brakes, steering or anything unsafe, ');
  const garageLink = el('a', null, 'book a garage');
  garageLink.href = '/#garages';
  note.append(garageLink, document.createTextNode('.'));

  panel.append(head, log, form, note);
  root.append(panel, launcher);
  document.body.append(root);

  // ---- rendering ----
  function bubble(role, text, extraCls) {
    const row = el('div', 'vz-msg vz-msg-' + role + (extraCls ? ' ' + extraCls : ''));
    row.append(el('div', 'vz-bubble', text));
    log.append(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  function render() {
    log.replaceChildren();
    bubble('assistant', WELCOME);
    if (available === false) {
      const row = bubble('assistant', UNAVAILABLE, 'vz-msg-notice');
      const links = el('div', 'vz-chat-links');
      const a1 = el('a', 'vz-chip', 'Find parts by VIN'); a1.href = '/index.html';
      const a2 = el('a', 'vz-chip', 'Book a garage'); a2.href = '/#garages';
      const a3 = el('a', 'vz-chip', 'Contact us'); a3.href = '/contact.html';
      links.append(a1, a2, a3);
      row.append(links);
    } else {
      history.forEach((m) => bubble(m.role, m.content, m.error ? 'vz-msg-error' : ''));
      if (!history.length) {
        const chips = el('div', 'vz-chat-suggest');
        SUGGESTIONS.forEach((q) => {
          const b = el('button', 'vz-chip', q);
          b.type = 'button';
          b.addEventListener('click', () => ask(q));
          chips.append(b);
        });
        log.append(chips);
      }
    }
    const off = available === false;
    input.disabled = off;
    send.disabled = off || busy;
    input.placeholder = off ? 'Assistant not available yet' : 'Ask about your car…';
  }

  function grow() {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
  }

  async function ask(text) {
    const q = String(text || '').trim();
    if (!q || busy || available === false) return;
    busy = true;
    history.push({ role: 'user', content: q });
    save();
    render();
    input.value = '';
    grow();
    const typing = bubble('assistant', '', 'vz-typing');
    typing.firstChild.append(el('span'), el('span'), el('span'));
    typing.firstChild.setAttribute('aria-label', 'Assistant is typing');
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.filter((m) => !m.error).map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.unavailable) {
        history.pop(); // keep the question out of the saved chat
        available = false;
      } else if (!res.ok || !data.reply) {
        history.push({ role: 'assistant', content: data.error || 'The assistant could not answer just now. Please try again.', error: true });
      } else {
        history.push({ role: 'assistant', content: data.reply });
      }
    } catch {
      history.push({ role: 'assistant', content: 'No connection. Check your internet and try again.', error: true });
    }
    // A failed answer is shown once, then dropped so the next question can be sent cleanly.
    busy = false;
    save();
    render();
    history = history.filter((m) => !m.error);
    save();
    if (available !== false) input.focus();
  }

  // ---- behaviour ----
  function open() {
    panel.hidden = false;
    root.classList.add('is-open');
    launcher.setAttribute('aria-expanded', 'true');
    launcher.setAttribute('aria-label', 'Close car help chat');
    render();
    if (available !== false) input.focus();
  }
  function close() {
    panel.hidden = true;
    root.classList.remove('is-open');
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-label', 'Open car help chat');
    launcher.focus();
  }

  // Any button marked data-open-chat (for example in the footer) opens the chat too.
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[data-open-chat]')) { e.preventDefault(); open(); }
  });
  launcher.addEventListener('click', () => (panel.hidden ? open() : close()));
  closeBtn.addEventListener('click', close);
  newBtn.addEventListener('click', () => { history = []; save(); render(); input.focus(); });
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  input.addEventListener('input', grow);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); }
  });

  fetch('/api/chat/status')
    .then((r) => r.json())
    .then((d) => { available = Boolean(d.available); })
    .catch(() => { available = false; })
    .finally(() => { if (!panel.hidden) render(); });
})();
