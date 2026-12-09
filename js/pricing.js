// Ashden Manor MatchMaker: the venue's own price list (stage two brief), and the one function
// that prices a wedding from it. Whole pounds only. Nothing is rounded, averaged or added.
//
// Kept free of any page code so it can be tested on its own: see tests/pricing.test.mjs.
// Loads in the browser as window.AshdenPricing, and in Node through require() or import.

(function (root) {
  'use strict';

  const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  const DAYS = [
    { id: 'mon', label: 'Monday', short: 'Mon' },
    { id: 'tue', label: 'Tuesday', short: 'Tue' },
    { id: 'wed', label: 'Wednesday', short: 'Wed' },
    { id: 'thu', label: 'Thursday', short: 'Thu' },
    { id: 'fri', label: 'Friday', short: 'Fri' },
    { id: 'sat', label: 'Saturday', short: 'Sat' },
    { id: 'sun', label: 'Sunday', short: 'Sun' },
  ];

  // Seasons. Note that "Nov to Mar" runs across New Year: November, December, January, February, March.
  const SEASON_BY_MONTH = {
    1: 'nov-mar',
    2: 'nov-mar',
    3: 'nov-mar',
    4: 'apr-may-oct',
    5: 'apr-may-oct',
    6: 'jun-sep',
    7: 'jun-sep',
    8: 'jun-sep',
    9: 'jun-sep',
    10: 'apr-may-oct',
    11: 'nov-mar',
    12: 'nov-mar',
  };
  const SEASON_LABEL = {
    'nov-mar': 'November to March',
    'apr-may-oct': 'April, May and October',
    'jun-sep': 'June to September',
  };

  // Day bands. Friday and Sunday share a price; so do Monday to Thursday.
  const BAND_BY_DAY = {
    mon: 'mon-thu',
    tue: 'mon-thu',
    wed: 'mon-thu',
    thu: 'mon-thu',
    fri: 'fri-sun',
    sat: 'sat',
    sun: 'fri-sun',
  };
  const BAND_LABEL = {
    'mon-thu': 'Monday to Thursday',
    'fri-sun': 'Friday or Sunday',
    sat: 'Saturday',
  };

  // Exclusive use, full day.
  const VENUE_HIRE = {
    'mon-thu': { 'nov-mar': 4500, 'apr-may-oct': 5500, 'jun-sep': 6500 },
    'fri-sun': { 'nov-mar': 6000, 'apr-may-oct': 7500, 'jun-sep': 9000 },
    sat: { 'nov-mar': 8000, 'apr-may-oct': 10000, 'jun-sep': 12000 },
  };

  const INCLUDED_GUESTS = 50; // venue hire includes 50 guests
  const EXTRA_DAY_GUEST = 95; // each additional day guest
  const MAX_GUESTS = 100; // "maximum 100 guests through the day" (day and evening together)
  const EVENING_GUEST = 45; // evening guests, joining from 8 pm
  const GARDEN_CEREMONY = 750; // ceremony in the gardens rather than the ceremony room
  const DRESSING_ROOM = 400; // private dressing room the night before

  /** Most evening guests allowed alongside a given number of day guests. */
  const maxEveningGuests = (dayGuests) => Math.max(0, MAX_GUESTS - dayGuests);

  /**
   * Price a wedding. Returns itemised lines and a total, all in whole pounds.
   * @param {{ month: number, day: string, dayGuests?: number, eveningGuests?: number,
   *           gardenCeremony?: boolean, dressingRoom?: boolean }} answers  month is 1–12
   */
  function quote({
    month,
    day,
    dayGuests = INCLUDED_GUESTS,
    eveningGuests = 0,
    gardenCeremony = false,
    dressingRoom = false,
  }) {
    const errors = [];
    if (!Number.isInteger(month) || month < 1 || month > 12) errors.push('month');
    if (!Object.hasOwn(BAND_BY_DAY, day)) errors.push('day');
    if (!Number.isInteger(dayGuests) || dayGuests < 1 || dayGuests > MAX_GUESTS)
      errors.push('dayGuests');
    if (
      !Number.isInteger(eveningGuests) ||
      eveningGuests < 0 ||
      eveningGuests > maxEveningGuests(dayGuests)
    )
      errors.push('eveningGuests');
    if (errors.length) return { ok: false, errors, lines: [], total: null };

    const season = SEASON_BY_MONTH[month];
    const band = BAND_BY_DAY[day];
    const extraGuests = Math.max(0, dayGuests - INCLUDED_GUESTS);

    const lines = [
      {
        id: 'hire',
        label: `Exclusive use, ${DAYS.find((d) => d.id === day).label} in ${MONTHS[month - 1]}`,
        detail: `The ${BAND_LABEL[band]} price for ${SEASON_LABEL[season]}. Covers the manor, the gardens, the dining room and the ceremony room, and includes ${INCLUDED_GUESTS} guests.`,
        amount: VENUE_HIRE[band][season],
      },
    ];
    if (extraGuests > 0) {
      lines.push({
        id: 'extra',
        label: `${extraGuests} additional day ${extraGuests === 1 ? 'guest' : 'guests'}`,
        detail: `${extraGuests} × £${EXTRA_DAY_GUEST}`,
        amount: extraGuests * EXTRA_DAY_GUEST,
      });
    }
    if (eveningGuests > 0) {
      lines.push({
        id: 'evening',
        label: `${eveningGuests} evening ${eveningGuests === 1 ? 'guest' : 'guests'}`,
        detail: `${eveningGuests} × £${EVENING_GUEST}, joining from 8 pm`,
        amount: eveningGuests * EVENING_GUEST,
      });
    }
    if (gardenCeremony) {
      lines.push({
        id: 'garden',
        label: 'Ceremony in the gardens',
        detail: 'Rather than the ceremony room',
        amount: GARDEN_CEREMONY,
      });
    }
    if (dressingRoom) {
      lines.push({
        id: 'dressing',
        label: 'Private dressing room the night before',
        detail: '',
        amount: DRESSING_ROOM,
      });
    }

    const total = lines.reduce((sum, l) => sum + l.amount, 0);
    return { ok: true, errors, lines, total };
  }

  /** £16,500 style formatting, whole pounds. */
  const formatGBP = (n) => '£' + n.toLocaleString('en-GB', { maximumFractionDigits: 0 });

  const AshdenPricing = {
    MONTHS,
    DAYS,
    SEASON_LABEL,
    BAND_LABEL,
    VENUE_HIRE,
    INCLUDED_GUESTS,
    EXTRA_DAY_GUEST,
    MAX_GUESTS,
    EVENING_GUEST,
    GARDEN_CEREMONY,
    DRESSING_ROOM,
    maxEveningGuests,
    quote,
    formatGBP,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = AshdenPricing;
  else root.AshdenPricing = AshdenPricing;
})(typeof window !== 'undefined' ? window : globalThis);
