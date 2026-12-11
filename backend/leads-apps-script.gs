/**
 * Apricus Labs — website lead capture
 * ------------------------------------
 * Receives every demo, datasheet, capability-deck and contact request from
 * apricuslabs.io and saves it as a row in the Google Sheet this script is
 * attached to. The sheet stays private: only people it is shared with (the
 * Apricus Labs team) can see the leads. The website can add rows through this
 * script but can never read them back.
 *
 * Set-up (about five minutes, done once by someone at Apricus Labs):
 *   1. Create a Google Sheet named "Apricus Labs website leads" in the company
 *      Google account. Share it only with the sales and marketing team.
 *   2. In the sheet: Extensions → Apps Script. Delete the sample code, paste
 *      this whole file, and save.
 *   3. Deploy → New deployment → type "Web app".
 *        Execute as: Me        Who has access: Anyone
 *      ("Anyone" lets the website send leads in; it does not let anyone read
 *      the sheet.) Approve the permissions Google asks for.
 *   4. Copy the Web app URL (it ends in /exec) and set it as LEADS_ENDPOINT
 *      in js/script.js, then publish the website.
 *
 * Each new lead is also emailed to NOTIFY_EMAIL so sales hears about it at once.
 */

var SHEET_NAME = 'Leads';
var NOTIFY_EMAIL = 'info@apricuslabs.in'; // '' turns the email alert off
var TIME_ZONE = 'Asia/Kolkata';

// Form field name → column heading. Order here is the column order in the sheet.
var COLUMNS = [
  ['name', 'Name'],
  ['phone', 'Phone'],
  ['email', 'Work email'],
  ['organisation', 'Organisation'],
  ['job_title', 'Job title'],
  ['product', 'Product'],
  ['module', 'Module'],
  ['interest', 'Request type'],
  ['sector', 'Sector'],
  ['state', 'State'],
  ['message', 'Message'],
  ['cta', 'Button clicked'],
  ['page', 'Page'],
  ['utm_source', 'UTM source'],
  ['utm_medium', 'UTM medium'],
  ['utm_campaign', 'UTM campaign'],
  ['consent', 'Consent'],
];
var TEAM_COLUMNS = ['Status', 'Owner', 'Follow-up notes']; // filled in by the sales team

function doPost(e) {
  var p = (e && e.parameter) || {};

  // Spam trap: bots fill the hidden field. Pretend it worked and store nothing.
  if (p.botcheck) return json_({ ok: true });

  var lead = {};
  COLUMNS.forEach(function (c) { lead[c[0]] = clean_(p[c[0]], c[0] === 'message' ? 2000 : 200); });

  var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email);
  if (!lead.name || !lead.organisation || !emailOk) return json_({ ok: false, error: 'missing-fields' });

  // Ignore an identical repeat from the same email within two minutes (double clicks).
  var cache = CacheService.getScriptCache();
  var key = 'lead:' + Utilities.base64Encode(Utilities.computeDigest(
    Utilities.DigestAlgorithm.MD5, (lead.email + '|' + lead.interest + '|' + lead.module).toLowerCase()));
  if (cache.get(key)) return json_({ ok: true, duplicate: true });

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = leadsSheet_();
    var received = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd HH:mm');
    var row = [received].concat(COLUMNS.map(function (c) { return lead[c[0]]; })).concat(['New', '', '']);
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  cache.put(key, '1', 120);

  if (NOTIFY_EMAIL) {
    try {
      MailApp.sendEmail({
        to: NOTIFY_EMAIL,
        replyTo: lead.email,
        subject: 'New website lead: ' + (lead.interest || 'Enquiry') + ' — ' + lead.organisation,
        body: COLUMNS.filter(function (c) { return lead[c[0]]; })
          .map(function (c) { return c[1] + ': ' + lead[c[0]].replace(/^'/, ''); })
          .join('\n') + '\n\nAll leads: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
      });
    } catch (err) {
      // The lead is already saved; a failed alert email must not lose it.
    }
  }
  return json_({ ok: true });
}

// Opening the Web app URL in a browser shows this, which confirms it is deployed.
function doGet() {
  return ContentService.createTextOutput('Apricus Labs lead capture is running.');
}

function leadsSheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    var headings = ['Received (IST)'].concat(COLUMNS.map(function (c) { return c[1]; })).concat(TEAM_COLUMNS);
    sheet.appendRow(headings);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headings.length).setFontWeight('bold').setBackground('#E6F0EE');
  }
  return sheet;
}

// Trim, cap the length, and stop a value from being run as a spreadsheet formula.
function clean_(value, max) {
  var v = String(value == null ? '' : value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
  if (/^[=+\-@]/.test(v)) v = "'" + v;
  return v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
