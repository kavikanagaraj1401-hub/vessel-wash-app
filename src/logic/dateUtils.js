/**
 * Date Utilities for Vessel Washing App
 * Dynamically resolves current date, formats dates, and ensures day coverage.
 */

/**
 * Returns today's date formatted as YYYY-MM-DD in local time.
 * @returns {string} e.g. '2026-09-23'
 */
export function getTodayDateStr() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Formats a YYYY-MM-DD date into full readable header string.
 * e.g. '2026-09-23' -> 'Wednesday, 23 September 2026'
 * @param {string} dateStr
 * @returns {string}
 */
export function formatHeaderDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Formats a YYYY-MM-DD date into short format.
 * e.g. '2026-09-23' -> '23 Sep 2026'
 * @param {string} dateStr
 * @returns {string}
 */
export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats day and month for compact tags.
 * e.g. '2026-09-23' -> '23 Sep'
 * @param {string} dateStr
 * @returns {string}
 */
export function formatDayMonth(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
  });
}

/**
 * Ensures daysConfig includes all days from 2026-09-01 continuously up to the target date.
 * If target date is beyond existing config, dynamically appends missing days.
 * @param {Array<any>} existingDays
 * @param {string} targetDateStr
 * @returns {Array<any>}
 */
export function ensureDaysCoverDate(existingDays = [], targetDateStr) {
  if (!targetDateStr || !Array.isArray(existingDays)) return existingDays;

  const existingDates = new Set(existingDays.map(d => d.date));
  const startDateStr = '2026-09-01';
  const updated = [...existingDays];

  let curr = new Date(`${startDateStr}T00:00:00`);
  const end = new Date(`${targetDateStr}T00:00:00`);

  let added = false;
  while (curr <= end) {
    const y = curr.getFullYear();
    const m = String(curr.getMonth() + 1).padStart(2, '0');
    const d = String(curr.getDate()).padStart(2, '0');
    const dStr = `${y}-${m}-${d}`;

    if (!existingDates.has(dStr)) {
      updated.push({
        date: dStr,
        dayNumber: curr.getDate(),
        dayOfWeek: curr.toLocaleDateString('en-US', { weekday: 'short' }),
        lunchProvided: false,
        lunchWashers: 1,
        dinnerProvided: false,
        lunchEaters: [],
        dinnerEaters: [],
      });
      existingDates.add(dStr);
      added = true;
    }
    curr.setDate(curr.getDate() + 1);
  }

  if (added) {
    updated.sort((a, b) => a.date.localeCompare(b.date));
  }
  return updated;
}

/**
 * Ensures daysConfig covers from September 2026 continuously across the rest of the year
 * and into future years (e.g. 2027, 2028).
 * @param {Array<any>} existingDays
 * @param {string} targetDateStr
 * @returns {Array<any>}
 */
export function ensureMultiYearCoverage(existingDays = [], targetDateStr) {
  const targetYear = targetDateStr ? parseInt(targetDateStr.split('-')[0], 10) : new Date().getFullYear();
  const startYear = Math.min(targetYear, 2026);
  const endYear = Math.max(targetYear + 3, 2030);

  const existingDates = new Set((existingDays || []).map(d => d.date));
  const updated = Array.isArray(existingDays) ? [...existingDays] : [];

  for (let year = startYear; year <= endYear; year++) {
    const firstMonth = (year === 2026) ? 9 : 1;
    for (let month = firstMonth; month <= 12; month++) {
      const daysInMonth = new Date(year, month, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const mStr = String(month).padStart(2, '0');
        const dStr = String(day).padStart(2, '0');
        const dateKey = `${year}-${mStr}-${dStr}`;

        if (!existingDates.has(dateKey)) {
          const dateObj = new Date(year, month - 1, day);
          updated.push({
            date: dateKey,
            dayNumber: day,
            dayOfWeek: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
            lunchProvided: false,
            lunchWashers: 1,
            dinnerProvided: false,
            lunchEaters: [],
            dinnerEaters: [],
          });
          existingDates.add(dateKey);
        }
      }
    }
  }

  // Ensure Pause Period (September 23 through November 17, 2026) has NO washes or meal provisions
  updated.forEach(d => {
    if (d.date >= '2026-09-23' && d.date <= '2026-11-17') {
      d.lunchProvided = false;
      d.dinnerProvided = false;
      d.lunchEaters = [];
      d.dinnerEaters = [];
    }
  });

  const allEaters = ['m1', 'm2', 'm3', 'm4', 'm5'];

  // Ensure Nov 23, 2026 has dinner marked available (Perumal M5)
  const nov23 = updated.find(d => d.date === '2026-11-23');
  if (nov23) {
    nov23.dinnerProvided = true;
    if (!nov23.dinnerEaters || nov23.dinnerEaters.length === 0) {
      nov23.dinnerEaters = allEaters;
    }
  }

  // Nov 24, 2026: No meal provided, no washer assigned
  const nov24 = updated.find(d => d.date === '2026-11-24');
  if (nov24) {
    nov24.lunchProvided = false;
    nov24.dinnerProvided = false;
    nov24.lunchEaters = [];
    nov24.dinnerEaters = [];
  }

  // Nov 25, 2026: Ponneelan (M4) washed dinner
  const nov25 = updated.find(d => d.date === '2026-11-25');
  if (nov25 && targetDateStr && targetDateStr > '2026-11-25') {
    nov25.dinnerProvided = true;
    if (!nov25.dinnerEaters || nov25.dinnerEaters.length === 0) {
      nov25.dinnerEaters = allEaters;
    }
  }

  // Nov 26, 2026: Suryakumar (M3) washed dinner, completing the prior rotation cycle
  const nov26 = updated.find(d => d.date === '2026-11-26');
  if (nov26 && targetDateStr && targetDateStr > '2026-11-26') {
    nov26.dinnerProvided = true;
    if (!nov26.dinnerEaters || nov26.dinnerEaters.length === 0) {
      nov26.dinnerEaters = allEaters;
    }
  }

  // Friday, Nov 27, 2026 (Start of Current Cycle): Kavipriyan (M1) unavailable, Marudhu (M2) washed alone
  const nov27 = updated.find(d => d.date === '2026-11-27');
  if (nov27 && targetDateStr && targetDateStr > '2026-11-27') {
    nov27.lunchProvided = false;
    nov27.lunchEaters = [];
    nov27.dinnerProvided = true;
    nov27.dinnerEaters = ['m2', 'm3', 'm4', 'm5'];
  }

  // Nov 28, 2026: No meal provided
  const nov28 = updated.find(d => d.date === '2026-11-28');
  if (nov28 && targetDateStr && targetDateStr > '2026-11-28') {
    nov28.lunchProvided = false;
    nov28.dinnerProvided = false;
    nov28.lunchEaters = [];
    nov28.dinnerEaters = [];
  }

  // Nov 29, 2026: Only 2 members ate (Lunch only: Perumal M5 & Ponneelan M4; Dinner had no food), and Perumal (M5) washed for Lunch
  const nov29 = updated.find(d => d.date === '2026-11-29');
  if (nov29 && targetDateStr && targetDateStr > '2026-11-29') {
    nov29.lunchProvided = true;
    nov29.lunchWashers = 1;
    nov29.lunchEaters = ['m4', 'm5'];
    nov29.dinnerProvided = false;
    nov29.dinnerEaters = [];
  }

  // Monday, Nov 30, 2026: Kavipriyan (M1) became available and washed in the current cycle
  const nov30 = updated.find(d => d.date === '2026-11-30');
  if (nov30 && targetDateStr && targetDateStr > '2026-11-30') {
    nov30.lunchProvided = false;
    nov30.lunchEaters = [];
    nov30.dinnerProvided = true;
    nov30.dinnerEaters = ['m1', 'm2', 'm3', 'm4', 'm5'];
  }

  // Monday, Dec 7, 2026: Kavipriyan (M1) washed dinner
  const dec07 = updated.find(d => d.date === '2026-12-07');
  if (dec07 && targetDateStr && targetDateStr > '2026-12-07') {
    dec07.lunchProvided = false;
    dec07.lunchEaters = [];
    dec07.dinnerProvided = true;
    if (!dec07.dinnerEaters || dec07.dinnerEaters.length === 0) {
      dec07.dinnerEaters = ['m1', 'm2', 'm3', 'm4', 'm5'];
    }
  }

  updated.sort((a, b) => a.date.localeCompare(b.date));
  return updated;
}

