// Martini Scan feedback -> Google Sheet
// Paste this into Extensions > Apps Script of the Google Sheet that should collect feedback.
const SHEET_NAME = 'Feedback';
const HEADERS = ['เวลา', 'ประเภท', 'ข้อความ', 'ติดต่อกลับ', 'เวอร์ชัน', 'เครื่อง', 'เปิดจาก'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.tryLock(5000);
  try {
    const d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (d.website) return reply('ok'); // filled by bots only
    const message = clean(d.message, 2000);
    if (message.length < 3) return reply('empty');
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    }
    sheet.appendRow([new Date(), clean(d.type, 30), message, clean(d.contact, 120),
                     clean(d.version, 20), clean(d.device, 320), clean(d.where, 40)]);
    return reply('ok');
  } catch (err) {
    return reply('error');
  } finally {
    lock.releaseLock();
  }
}

// Text only, length-limited. A leading = + - @ would make Sheets treat the text as a formula.
function clean(value, max) {
  const s = String(value == null ? '' : value).slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function reply(text) {
  return ContentService.createTextOutput(text);
}
