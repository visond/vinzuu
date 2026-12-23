'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const care = require('../lib/garagecare');

test('opening hours are read the usual ways, and unreadable ones fall back to Mon-Sat 8-17', () => {
  assert.deepEqual(care.parseOpeningHours('Mon-Sat 8:00-18:00'), { days: [1, 2, 3, 4, 5, 6], from: 8, to: 18, assumed: false });
  assert.deepEqual(care.parseOpeningHours('Monday to Friday 7am - 5pm'), { days: [1, 2, 3, 4, 5], from: 7, to: 17, assumed: false });
  assert.deepEqual(care.parseOpeningHours('8-5 daily'), { days: [0, 1, 2, 3, 4, 5, 6], from: 8, to: 17, assumed: false });
  assert.deepEqual(care.parseOpeningHours('Sat, Sun 9:00 to 13:00'), { days: [0, 6], from: 9, to: 13, assumed: false });
  assert.equal(care.parseOpeningHours('').assumed, true);
  assert.equal(care.parseOpeningHours('call us').assumed, true);
});

test('slots: closed days have none, past hours today are left out, taken hours are not free', () => {
  // 2026-12-23 07:30 UTC is 09:30 in Kigali, a Wednesday.
  const now = new Date('2026-12-23T07:30:00Z');
  const hours = care.parseOpeningHours('Mon-Sat 8:00-17:00');
  const days = care.slotDays(hours, { days: 5, now, taken: ['2026-12-24 10:00', '2026-12-24 10:00'] });
  assert.equal(days[0].date, '2026-12-23');
  assert.deepEqual(days[0].slots.map((s) => s.time).slice(0, 2), ['11:00', '12:00']); // 9:30 now: 10:00 is too soon
  assert.equal(days[1].slots.find((s) => s.time === '10:00').free, false);
  assert.equal(days[1].slots.find((s) => s.time === '11:00').free, true);
  const sunday = days.find((d) => d.weekday === 0);
  assert.equal(sunday.open, false);
  assert.equal(sunday.slots.length, 0);
  assert.equal(care.isFreeSlot(days, '2026-12-24 11:00'), true);
  assert.equal(care.isFreeSlot(days, '2026-12-24 10:00'), false);
  assert.equal(care.isFreeSlot(days, '2026-12-23 09:00'), false);
  assert.equal(care.isFreeSlot(days, 'tomorrow'), false);
});

test('every package names schedule items and groups that exist', () => {
  const groups = new Set(care.PACKAGE_GROUPS.map((g) => g.key));
  for (const p of care.PACKAGES) {
    assert.ok(groups.has(p.when), p.key);
    assert.ok(p.parts.includes(p.labour_for), p.key);
    for (const i of p.items) assert.ok(care.ITEM_KEYS.has(i), `${p.key}: ${i}`);
  }
});
