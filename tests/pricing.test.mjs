// Tests the MatchMaker against the brief's price list, written out again here independently,
// in the brief's own words, so a mistake in the engine can't hide behind the same mistake here.
// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import pricing from '../js/pricing.js';
const { quote, DAYS, formatGBP } = pricing;

// --- The brief, copied as written -------------------------------------------------------------
// | Exclusive use, full day | Nov to Mar | Apr, May, Oct | Jun to Sep |
// | Monday to Thursday      | £4,500     | £5,500        | £6,500     |
// | Friday or Sunday        | £6,000     | £7,500        | £9,000     |
// | Saturday                | £8,000     | £10,000       | £12,000    |
const TABLE = {
  'Monday to Thursday': [4500, 5500, 6500],
  'Friday or Sunday': [6000, 7500, 9000],
  Saturday: [8000, 10000, 12000],
};
const COLUMN = {
  Nov: 0,
  Dec: 0,
  Jan: 0,
  Feb: 0,
  Mar: 0,
  Apr: 1,
  May: 1,
  Oct: 1,
  Jun: 2,
  Jul: 2,
  Aug: 2,
  Sep: 2,
};
const MONTH_ABBR = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const ROW = {
  Monday: 'Monday to Thursday',
  Tuesday: 'Monday to Thursday',
  Wednesday: 'Monday to Thursday',
  Thursday: 'Monday to Thursday',
  Friday: 'Friday or Sunday',
  Sunday: 'Friday or Sunday',
  Saturday: 'Saturday',
};

function expected({ month, dayLabel, dayGuests, eveningGuests, garden, dressing }) {
  const hire = TABLE[ROW[dayLabel]][COLUMN[MONTH_ABBR[month - 1]]];
  const extra = dayGuests > 50 ? (dayGuests - 50) * 95 : 0; // venue hire includes 50 guests
  return hire + extra + eveningGuests * 45 + (garden ? 750 : 0) + (dressing ? 400 : 0);
}

// --- Every month × every day × every day-guest count, with and without each add-on -----------
test('every combination agrees with the price list', () => {
  let checked = 0;
  for (let month = 1; month <= 12; month++) {
    for (const d of DAYS) {
      for (let dayGuests = 1; dayGuests <= 100; dayGuests++) {
        // evening guests from none up to the most allowed alongside this many day guests (100 in total)
        const eveningOptions = [...new Set([0, 1, 100 - dayGuests])].filter(
          (e) => e >= 0 && e <= 100 - dayGuests,
        );
        for (const eveningGuests of eveningOptions) {
          for (const garden of [false, true]) {
            for (const dressing of [false, true]) {
              const q = quote({
                month,
                day: d.id,
                dayGuests,
                eveningGuests,
                gardenCeremony: garden,
                dressingRoom: dressing,
              });
              const want = expected({
                month,
                dayLabel: d.label,
                dayGuests,
                eveningGuests,
                garden,
                dressing,
              });
              assert.equal(
                q.ok,
                true,
                `rejected a valid booking: ${JSON.stringify({ month, day: d.id, dayGuests, eveningGuests })}`,
              );
              assert.equal(
                q.total,
                want,
                `${d.label} ${MONTH_ABBR[month - 1]}, ${dayGuests} day + ${eveningGuests} evening, garden ${garden}, dressing ${dressing}`,
              );
              // the itemised lines must add up to the total, in whole pounds
              assert.equal(
                q.lines.reduce((s, l) => s + l.amount, 0),
                q.total,
              );
              assert.ok(q.lines.every((l) => Number.isInteger(l.amount) && l.amount > 0));
              checked++;
            }
          }
        }
      }
    }
  }
  console.log(`  checked ${checked.toLocaleString('en-GB')} combinations`);
});

// --- Worked examples, by hand ---------------------------------------------------------------
test('worked examples', () => {
  // Saturday in July, 80 day + 20 evening, garden ceremony: 12,000 + 2,850 + 900 + 750
  assert.equal(
    quote({ month: 7, day: 'sat', dayGuests: 80, eveningGuests: 20, gardenCeremony: true }).total,
    16500,
  );
  // Tuesday in February, 40 guests: no discount below 50
  assert.equal(quote({ month: 2, day: 'tue', dayGuests: 40 }).total, 4500);
  // Sunday in October, 100 guests, dressing room: 7,500 + 4,750 + 400
  assert.equal(quote({ month: 10, day: 'sun', dayGuests: 100, dressingRoom: true }).total, 12650);
});

// --- The edges the brief sets -----------------------------------------------------------------
test('guest edges', () => {
  assert.equal(quote({ month: 6, day: 'mon', dayGuests: 50 }).total, 6500); // 50 included
  assert.equal(quote({ month: 6, day: 'mon', dayGuests: 51 }).total, 6500 + 95); // the 51st is the first extra
  assert.equal(quote({ month: 6, day: 'mon', dayGuests: 100 }).total, 6500 + 4750); // the maximum
});

test('season boundaries, including across New Year', () => {
  const sat = (m) => quote({ month: m, day: 'sat' }).total;
  assert.deepEqual(
    [3, 4, 5, 6, 9, 10, 11, 12, 1].map(sat),
    [8000, 10000, 10000, 12000, 12000, 10000, 8000, 8000, 8000],
  );
});

test('Friday and Sunday share a price; Monday to Thursday share a price', () => {
  for (let m = 1; m <= 12; m++) {
    assert.equal(quote({ month: m, day: 'fri' }).total, quote({ month: m, day: 'sun' }).total);
    const midweek = ['mon', 'tue', 'wed', 'thu'].map((day) => quote({ month: m, day }).total);
    assert.equal(new Set(midweek).size, 1);
  }
});

test('anything outside the price list is refused, not guessed', () => {
  assert.equal(quote({ month: 7, day: 'sat', dayGuests: 101 }).ok, false); // over the maximum
  assert.equal(quote({ month: 7, day: 'sat', dayGuests: 0 }).ok, false); // nobody coming
  assert.equal(quote({ month: 7, day: 'sat', dayGuests: 80, eveningGuests: 21 }).ok, false); // over 100 in total
  assert.equal(quote({ month: 7, day: 'sat', dayGuests: 60.5 }).ok, false); // part of a guest
  assert.equal(quote({ month: 13, day: 'sat' }).ok, false);
  assert.equal(quote({ month: 7, day: 'holiday' }).ok, false);
  assert.equal(quote({ month: 7 }).ok, false); // no day chosen
});

test('formatting', () => {
  assert.equal(formatGBP(16500), '£16,500');
  assert.equal(formatGBP(4500), '£4,500');
  assert.equal(formatGBP(12000), '£12,000');
});
