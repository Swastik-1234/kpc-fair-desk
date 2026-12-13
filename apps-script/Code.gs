/**
 * Expo Aftermath: Google bridge (Sheets mirror + Calendar).
 *
 * Deploy (one time, ~3 minutes), from the Google account whose Sheet and Calendar the team uses:
 *   1. script.google.com -> New project -> paste this file as Code.gs.
 *   2. Pick the function "setup" in the toolbar and press Run (allow the permissions Google asks for).
 *      It creates a random BRIDGE_SECRET inside Google and prints it once in the Execution log:
 *      copy it into .env.local as GOOGLE_BRIDGE_SECRET. It also creates the mirror Sheet.
 *   3. Deploy -> New deployment -> Web app -> Execute as: Me - Who has access: Anyone.
 *      ("Anyone" only means the URL is reachable; every call must carry BRIDGE_SECRET.)
 *   4. Copy the /exec URL into .env.local as GOOGLE_BRIDGE_URL.
 *
 * Actions (POST JSON {secret, action, ...}):
 *   ping                                   -> { ok, sheetUrl }
 *   syncLeads   { leads: [][], promises: [][] }        -> overwrite the "Leads" and "Promises" tabs (a mirror, not the source of truth)
 *   freeSlots   { from, days, durationMin, startHour, endHour, max }  -> free slots on the default calendar, IST working hours
 *   createEvent { idempotencyKey, title, start, end, description, guests[], sendInvites } -> event id + link (once per key)
 */

var TZ = 'Asia/Kolkata';

/** Run once from the editor: makes the shared secret (never typed anywhere) and the mirror Sheet. */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('BRIDGE_SECRET');
  if (!secret) {
    secret = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    props.setProperty('BRIDGE_SECRET', secret);
  }
  var ss = sheet_();
  CalendarApp.getDefaultCalendar(); // asks for Calendar permission now, not on the first booking
  Logger.log('GOOGLE_BRIDGE_SECRET=' + secret);
  Logger.log('Mirror sheet: ' + ss.getUrl());
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'bad json' }); }
  var secret = PropertiesService.getScriptProperties().getProperty('BRIDGE_SECRET');
  if (!secret || !req || !safeEqual(String(req.secret || ''), secret)) return out({ ok: false, error: 'unauthorised' });
  try {
    switch (req.action) {
      case 'ping': return out({ ok: true, sheetUrl: sheet_().getUrl(), calendar: CalendarApp.getDefaultCalendar().getName() });
      case 'syncLeads': return out(syncLeads_(req));
      case 'freeSlots': return out(freeSlots_(req));
      case 'createEvent': return out(createEvent_(req));
      default: return out({ ok: false, error: 'unknown action ' + req.action });
    }
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  var d = 0;
  for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.create('Fair Desk: lead book mirror');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}

function writeTab_(ss, name, rows) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clearContents();
  if (!rows || !rows.length) return 0;
  var width = rows.reduce(function (m, r) { return Math.max(m, r.length); }, 0);
  var grid = rows.map(function (r) { var c = r.slice(); while (c.length < width) c.push(''); return c; });
  // Phone numbers and ids stay text: no leading-zero or +91 mangling.
  sh.getRange(1, 1, grid.length, width).setNumberFormat('@').setValues(grid);
  sh.getRange(1, 1, 1, width).setFontWeight('bold');
  sh.setFrozenRows(1);
  return grid.length - 1;
}

function syncLeads_(req) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = sheet_();
    var n = writeTab_(ss, 'Leads', req.leads);
    var p = writeTab_(ss, 'Promises', req.promises);
    var info = ss.getSheetByName('About') || ss.insertSheet('About');
    info.clearContents();
    info.getRange(1, 1, 3, 2).setValues([
      ['Mirror of the Fair Desk lead book', 'Edits here are overwritten on the next sync. Change leads through the agent.'],
      ['Last synced (IST)', Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm')],
      ['Rows', n + ' leads, ' + p + ' promises'],
    ]);
    return { ok: true, leads: n, promises: p, sheetUrl: ss.getUrl() };
  } finally {
    lock.releaseLock();
  }
}

function freeSlots_(req) {
  var durMin = Math.max(15, Math.min(240, Number(req.durationMin) || 30));
  var days = Math.max(1, Math.min(21, Number(req.days) || 5));
  var startHour = Number(req.startHour) || 10, endHour = Number(req.endHour) || 18;
  var max = Math.max(1, Math.min(20, Number(req.max) || 6));
  var from = req.from ? new Date(req.from) : new Date();
  var until = new Date(from.getTime() + days * 86400000);
  var busy = CalendarApp.getDefaultCalendar().getEvents(from, until)
    .filter(function (ev) { return !ev.isAllDayEvent() && ev.getMyStatus() !== CalendarApp.GuestStatus.NO; })
    .map(function (ev) { return [ev.getStartTime().getTime(), ev.getEndTime().getTime()]; });
  var slots = [];
  for (var d = 0; d < days && slots.length < max; d++) {
    var day = new Date(from.getTime() + d * 86400000);
    var ymd = Utilities.formatDate(day, TZ, 'yyyy-MM-dd');
    var dow = Number(Utilities.formatDate(day, TZ, 'u')); // 1 = Mon ... 7 = Sun
    if (dow === 7) continue; // Sunday off (Saturday is a working day in Rajkot)
    for (var m = startHour * 60; m + durMin <= endHour * 60 && slots.length < max; m += 30) {
      var s = isoIst_(ymd, m), e = s + durMin * 60000;
      if (s < from.getTime() + 2 * 3600000) continue; // at least 2 h notice
      if (m >= 13 * 60 && m < 14 * 60) continue;       // lunch
      var clash = busy.some(function (b) { return s < b[1] && e > b[0]; });
      if (!clash) slots.push({ start: new Date(s).toISOString(), end: new Date(e).toISOString() });
    }
  }
  return { ok: true, slots: slots, checkedAgainstCalendar: true };
}

function isoIst_(ymd, minutes) {
  var hh = ('0' + Math.floor(minutes / 60)).slice(-2), mm = ('0' + (minutes % 60)).slice(-2);
  return new Date(ymd + 'T' + hh + ':' + mm + ':00+05:30').getTime();
}

function createEvent_(req) {
  if (!req.idempotencyKey) return { ok: false, error: 'idempotencyKey required' };
  var props = PropertiesService.getScriptProperties();
  var seenKey = 'ev_' + req.idempotencyKey;
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var seen = props.getProperty(seenKey);
    if (seen) return JSON.parse(seen); // a retry never creates a second event or a second invite
    var ev = CalendarApp.getDefaultCalendar().createEvent(String(req.title), new Date(req.start), new Date(req.end), {
      description: String(req.description || ''),
      guests: (req.guests || []).join(','),
      sendInvites: !!req.sendInvites,
    });
    var day = Utilities.formatDate(new Date(req.start), TZ, 'yyyy/M/d');
    var res = { ok: true, eventId: ev.getId(), dayLink: 'https://calendar.google.com/calendar/r/day/' + day, deduped: false };
    props.setProperty(seenKey, JSON.stringify({ ok: true, eventId: res.eventId, dayLink: res.dayLink, deduped: true }));
    return res;
  } finally {
    lock.releaseLock();
  }
}
