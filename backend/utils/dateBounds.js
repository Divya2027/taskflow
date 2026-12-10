/**
 * Shared Date-Only Due Date & Deadline Semantics for TaskFlow
 *
 * 1. Storage: Date-only inputs ("YYYY-MM-DD" from <input type="date">) are stored as
 *    UTC midnight (YYYY-MM-DDT00:00:00.000Z) and serialized back as "YYYY-MM-DD".
 * 2. Deadline Semantics: A date-only task due on "YYYY-MM-DD" remains open until the
 *    end of that calendar day (23:59:59.999) in the user's calendar date.
 * 3. Client Calendar Alignment: When the frontend sends `X-Client-Date: YYYY-MM-DD`,
 *    the backend evaluates `todayISO` in the user's local calendar date rather than
 *    the hosting server's timezone (e.g. UTC on Render vs client timezone).
 *    When absent, `todayISO` defaults to the server's local calendar date.
 * 4. Overdue vs Due Soon (next ~24h / current & next calendar day window):
 *    - Overdue: incomplete task with dueISO < todayISO
 *    - Due Soon: incomplete task with todayISO <= dueISO <= tomorrowISO
 */

function formatLocalISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T12:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function getReferenceDateISO(req) {
  const headerDate = req?.headers?.['x-client-date'];
  if (isValidISODate(headerDate)) {
    return headerDate;
  }
  return formatLocalISODate(new Date());
}

function addDaysISO(baseISO, days) {
  const dt = new Date(`${baseISO}T12:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function getDueWindowBounds(req) {
  const todayISO = getReferenceDateISO(req);
  const tomorrowISO = addDaysISO(todayISO, 1);
  return {
    todayISO,
    tomorrowISO,
    todayStartUTC: new Date(`${todayISO}T00:00:00.000Z`),
    tomorrowEndUTC: new Date(`${tomorrowISO}T23:59:59.999Z`),
  };
}

module.exports = {
  formatLocalISODate,
  isValidISODate,
  getReferenceDateISO,
  addDaysISO,
  getDueWindowBounds,
};
