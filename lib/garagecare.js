'use strict';
/**
 * Looking after a car once it is in "My garage":
 *   - the service schedule (what wears out, and how often), used for the reminders and for the
 *     service records an owner keeps ("I changed the oil on 3 May at 42,000 km");
 *   - service packages: the part (or parts) for one job plus a garage's fitting price, as one total;
 *   - booking times: which hours a garage is open, and which of them are still free.
 * Pure functions only, so they are easy to test. Times are Kigali time (UTC+2, no summer time).
 */

// Usual intervals from the makers' owner's manuals for normal driving. category links an item to
// the part that is replaced, so a finished garage job can be written into the car's record.
const SERVICE_ITEMS = [
  { key: 'engine_oil', name: 'Engine oil', km: 10000, months: 12, category: 'Engine Oil' },
  { key: 'oil_filter', name: 'Oil filter', km: 10000, months: 12, category: 'Oil Filter' },
  { key: 'front_brake_pads', name: 'Front brake pads', km: 30000, months: 24, category: 'Front Brake Pad' },
  { key: 'rear_brake_pads', name: 'Rear brake pads', km: 40000, months: 36, category: 'Rear Brake Pad' },
  { key: 'air_filter', name: 'Air filter', km: 20000, months: 24, category: 'Air Filter' },
  { key: 'battery', name: 'Battery', km: null, months: 36, category: 'Battery' },
  { key: 'wiper_blades', name: 'Wiper blades', km: null, months: 12, category: 'Wiper Blade' },
];
const ITEM_KEYS = new Set(SERVICE_ITEMS.map((i) => i.key));

// One job a garage does, priced as a whole: the parts it needs (from the cheapest shop that has
// a part that fits this car) plus the garage's fitting price for labour_for. Grouped by how often
// the job comes round, the way an owner thinks about it.
const PACKAGES = [
  { key: 'oil_service', name: 'Oil service', parts: ['Engine Oil', 'Oil Filter'], labour_for: 'Oil Filter',
    items: ['engine_oil', 'oil_filter'], when: 'yearly', about: 'New engine oil and oil filter.' },
  { key: 'wipers', name: 'New wiper blades', parts: ['Wiper Blade'], labour_for: 'Wiper Blade',
    items: ['wiper_blades'], when: 'yearly', about: 'New blades in the size your car takes.' },
  { key: 'air_filter', name: 'Air filter change', parts: ['Air Filter'], labour_for: 'Air Filter',
    items: ['air_filter'], when: 'two_years', about: 'Keeps dust out of the engine.' },
  { key: 'front_brakes', name: 'Front brake pads', parts: ['Front Brake Pad'], labour_for: 'Front Brake Pad',
    items: ['front_brake_pads'], when: 'two_years', about: 'Pads for both front wheels, fitted and tested.' },
  { key: 'rear_brakes', name: 'Rear brake pads', parts: ['Rear Brake Pad'], labour_for: 'Rear Brake Pad',
    items: ['rear_brake_pads'], when: 'three_years', about: 'Pads for both rear wheels, fitted and tested.' },
  { key: 'battery', name: 'New battery', parts: ['Battery'], labour_for: 'Battery',
    items: ['battery'], when: 'three_years', about: 'Fitted, and the charging checked.' },
];
const PACKAGE_GROUPS = [
  { key: 'yearly', name: 'Every year', sub: 'or about every 10,000 km' },
  { key: 'two_years', name: 'Every 2 years', sub: 'or about every 20,000 to 30,000 km' },
  { key: 'three_years', name: 'Every 3 years', sub: 'or about every 40,000 km' },
];

// When a garage has not written its hours in a form we can read.
const DEFAULT_HOURS = { days: [1, 2, 3, 4, 5, 6], from: 8, to: 17, assumed: true };
const DAY_NAMES = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const KIGALI_OFFSET_MIN = 120;

/**
 * Reads opening hours written the usual ways ("Mon-Sat 8:00-18:00", "Monday to Friday 7am - 5pm",
 * "8:00-17:00 daily"). Whole hours only: a booking slot is one hour. Anything it can't read gives
 * the usual Monday to Saturday, 8:00 to 17:00, marked assumed so the page can say so.
 */
function parseOpeningHours(text) {
  const s = String(text || '').toLowerCase();
  if (!s.trim()) return { ...DEFAULT_HOURS };
  const t = s.match(/(\d{1,2})(?:[:.h](\d{2}))?\s*(am|pm)?\s*(?:-|–|—|to|until)\s*(\d{1,2})(?:[:.h](\d{2}))?\s*(am|pm)?/);
  if (!t) return { ...DEFAULT_HOURS };
  const hour = (hStr, ampm) => {
    let n = Number(hStr);
    if (ampm === 'pm' && n < 12) n += 12;
    if (ampm === 'am' && n === 12) n = 0;
    return n;
  };
  const from = hour(t[1], t[3]);
  let to = hour(t[4], t[6]);
  if (!t[6] && to <= from && to < 12) to += 12; // "8-5" means 8:00 to 17:00
  if (!(from >= 0 && from < 24 && to > from && to <= 24)) return { ...DEFAULT_HOURS };

  let days = null;
  if (/\b(daily|every day|7 days|mon(day)?\s*(?:-|–|to)\s*sun(day)?)\b/.test(s)) days = [0, 1, 2, 3, 4, 5, 6];
  else {
    const range = s.match(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?\s*(?:-|–|—|to|until)\s*(sun|mon|tue|wed|thu|fri|sat)[a-z]*/);
    if (range) {
      const a = DAY_NAMES.indexOf(range[1]);
      const b = DAY_NAMES.indexOf(range[2]);
      days = [];
      for (let d = a; ; d = (d + 1) % 7) { days.push(d); if (d === b) break; }
    } else {
      const named = [...s.matchAll(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*/g)].map((m) => DAY_NAMES.indexOf(m[1]));
      if (named.length) days = [...new Set(named)];
    }
  }
  return { days: (days || DEFAULT_HOURS.days).sort((a, b) => a - b), from, to, assumed: false };
}

/** "now" in Kigali, as { date: 'YYYY-MM-DD', hour, minute }. */
function kigaliNow(now = new Date()) {
  const k = new Date(now.getTime() + KIGALI_OFFSET_MIN * 60_000);
  return { date: k.toISOString().slice(0, 10), hour: k.getUTCHours(), minute: k.getUTCMinutes() };
}
const pad = (n) => String(n).padStart(2, '0');
const addDays = (isoDate, n) => {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const weekday = (isoDate) => new Date(`${isoDate}T00:00:00Z`).getUTCDay();

/**
 * The bookable hours for the next `days` days, starting today. taken holds "YYYY-MM-DD HH:00"
 * strings already promised to someone (accepted jobs and requests still waiting), one per job.
 * An hour that has started, or starts within the next hour, can't be booked any more.
 */
function slotDays(hours, { days = 14, taken = [], now = new Date(), perHour = 1 } = {}) {
  const busy = new Map();
  for (const t of taken) { const k = String(t).slice(0, 13); busy.set(k, (busy.get(k) || 0) + 1); }
  const here = kigaliNow(now);
  const out = [];
  for (let i = 0; i < days; i++) {
    const date = addDays(here.date, i);
    const open = hours.days.includes(weekday(date));
    const slots = [];
    if (open) {
      for (let hr = hours.from; hr < hours.to; hr++) {
        if (i === 0 && hr <= here.hour + 1) continue;
        const key = `${date} ${pad(hr)}`;
        slots.push({ time: `${pad(hr)}:00`, free: (busy.get(key) || 0) < perHour });
      }
    }
    out.push({ date, weekday: weekday(date), open, slots });
  }
  return out;
}

/** True when "YYYY-MM-DD HH:MM" is one of the free slots in days (from slotDays). */
function isFreeSlot(days, when) {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):00$/.exec(String(when || ''));
  if (!m) return false;
  const day = days.find((d) => d.date === m[1]);
  return !!(day && day.slots.some((s) => s.time === `${m[2]}:00` && s.free));
}

module.exports = {
  SERVICE_ITEMS, ITEM_KEYS, PACKAGES, PACKAGE_GROUPS, DEFAULT_HOURS,
  parseOpeningHours, kigaliNow, slotDays, isFreeSlot, addDays,
};
