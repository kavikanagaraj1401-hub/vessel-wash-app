import { jsPDF } from 'jspdf';
import { getCanonicalMemberKey, resolveMemberUuid } from './authUtils.js';

const A4_PAGE_WIDTH = 595.28;
const A4_PAGE_HEIGHT = 841.89;
const PAGE_MARGIN_X = 34;
const RECEIPT_WIDTH = 226;
const RECEIPT_X = (A4_PAGE_WIDTH - RECEIPT_WIDTH) / 2;

const COLOR_DARK = [17, 24, 39];
const COLOR_BODY = [55, 65, 81];
const COLOR_MUTED = [107, 114, 128];
const COLOR_BORDER = [229, 231, 235];
const COLOR_STRONG_RULE = [17, 24, 39];

const RUPEE_GLYPH_CACHE = new Map();

/**
 * Renders a crisp high-DPI PNG of the Indian Rupee symbol (₹) when running in a browser
 * so jsPDF never outputs broken WinAnsi glyphs, with a clean vector fallback for non-DOM contexts.
 */
function getRupeeGlyphDataUrl(fontSize = 12, bold = true, rgb = COLOR_DARK) {
  const cacheKey = `${Math.round(fontSize * 10)}_${bold ? 'b' : 'n'}_${rgb.join(',')}`;
  if (RUPEE_GLYPH_CACHE.has(cacheKey)) {
    return RUPEE_GLYPH_CACHE.get(cacheKey);
  }
  if (typeof document === 'undefined') return null;

  try {
    const scale = 4;
    const widthPt = fontSize * 0.62;
    const heightPt = fontSize * 1.05;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(widthPt * scale);
    canvas.height = Math.ceil(heightPt * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.scale(scale, scale);
    ctx.fillStyle = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
    ctx.font = `${bold ? '700' : '400'} ${fontSize}px "Segoe UI", "Roboto", "Helvetica Neue", Arial, sans-serif`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('\u20B9', 0, fontSize * 0.86);

    const entry = {
      dataUrl: canvas.toDataURL('image/png'),
      widthPt,
      heightPt,
    };
    RUPEE_GLYPH_CACHE.set(cacheKey, entry);
    return entry;
  } catch {
    return null;
  }
}

/**
 * Draws the Indian Rupee symbol (₹) cleanly in jsPDF via high-DPI glyph PNG or crisp vector strokes.
 * Returns the advance width in pt.
 */
function drawRupeeSymbol(doc, x, baselineY, fontSize = 12, bold = true, rgb = COLOR_DARK) {
  const glyph = getRupeeGlyphDataUrl(fontSize, bold, rgb);
  if (glyph?.dataUrl) {
    doc.addImage(glyph.dataUrl, 'PNG', x, baselineY - fontSize * 0.86, glyph.widthPt, glyph.heightPt);
    return fontSize * 0.56;
  }

  // Vector fallback for non-DOM environments (clean geometric ₹)
  const w = fontSize * 0.46;
  const h = fontSize * 0.68;
  const topY = baselineY - h;
  const midY = baselineY - h * 0.58;
  const [r, g, b] = rgb;
  doc.setDrawColor(r, g, b);
  doc.setLineWidth(bold ? Math.max(0.95, fontSize * 0.085) : Math.max(0.7, fontSize * 0.065));

  // Top & middle horizontal bars
  doc.line(x, topY, x + w, topY);
  doc.line(x, midY, x + w, midY);
  // Top loop + curve + diagonal leg
  doc.line(x + w * 0.38, topY, x + w * 0.58, topY + (midY - topY) * 0.5);
  doc.line(x + w * 0.58, topY + (midY - topY) * 0.5, x + w * 0.52, midY);
  doc.line(x + w * 0.52, midY, x + w * 0.08, baselineY - h * 0.34);
  doc.line(x + w * 0.08, baselineY - h * 0.34, x + w * 0.72, baselineY);

  return fontSize * 0.56;
}

/**
 * Measures width of text containing optional '₹' symbols for exact layout & right-alignment.
 */
function measureMixedTextWidth(doc, text, fontSize, bold = false) {
  doc.setFont('helvetica', bold ? 'bold' : 'normal');
  doc.setFontSize(fontSize);
  const str = String(text || '');
  if (!str.includes('\u20B9')) return doc.getTextWidth(str);

  let total = 0;
  const parts = str.split('\u20B9');
  parts.forEach((part, idx) => {
    if (part) total += doc.getTextWidth(part);
    if (idx < parts.length - 1) total += fontSize * 0.56;
  });
  return total;
}

/**
 * Draws text containing optional '₹' symbols with support for left/right alignment.
 */
function drawMixedText(doc, text, x, y, fontSize, { bold = false, rgb = COLOR_DARK, align = 'left' } = {}) {
  const str = String(text || '');
  doc.setFont('helvetica', bold ? 'bold' : 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);

  if (!str.includes('\u20B9')) {
    doc.text(str, x, y, { align });
    return;
  }

  let cursorX = x;
  if (align === 'right') {
    cursorX = x - measureMixedTextWidth(doc, str, fontSize, bold);
  } else if (align === 'center') {
    cursorX = x - measureMixedTextWidth(doc, str, fontSize, bold) / 2;
  }

  const parts = str.split('\u20B9');
  parts.forEach((part, idx) => {
    if (part) {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(fontSize);
      doc.setTextColor(rgb[0], rgb[1], rgb[2]);
      doc.text(part, cursorX, y);
      cursorX += doc.getTextWidth(part);
    }
    if (idx < parts.length - 1) {
      const symW = drawRupeeSymbol(doc, cursorX, y, fontSize, bold, rgb);
      cursorX += symW;
    }
  });
}

/**
 * Converts a date input or ISO timestamp into DD/MM/YYYY format matching "01/10/2026".
 */
export function formatDateDDMMYYYY(value) {
  if (!value) return '';
  const raw = String(value).trim();
  const ymd = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymd) {
    return `${ymd[3]}/${ymd[2]}/${ymd[1]}`;
  }
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = String(d.getFullYear());
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Formats YYYY-MM-DD from any bill date field.
 */
export function extractYmdFromBill(bill) {
  const raw = bill?.bill_date || bill?.billDateTime || bill?.createdAt || '';
  if (!raw) return '';
  const ymd = String(raw).trim().match(/^(\d{4}-\d{2}-\d{2})/);
  if (ymd) return ymd[1];
  const d = new Date(raw);
  if (isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Formats receipt timestamp matching sample style ("25 Sept 2026, 03:26 pm").
 */
export function formatReceiptDateTime(dateTimeStr) {
  if (!dateTimeStr) return 'N/A';
  try {
    const d = new Date(dateTimeStr);
    if (isNaN(d.getTime())) return String(dateTimeStr);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
    const day = String(d.getDate()).padStart(2, '0');
    const mon = months[d.getMonth()] || 'Jan';
    const year = d.getFullYear();
    let hours = d.getHours();
    const mins = String(d.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12 || 12;
    return `${day} ${mon} ${year}, ${String(hours).padStart(2, '0')}:${mins} ${ampm}`;
  } catch {
    return String(dateTimeStr);
  }
}

/**
 * Formats currency number without trailing .00 if integer for Breakdown formula.
 */
export function formatCompactAmount(num) {
  const n = Number(num || 0);
  if (Number.isInteger(n)) {
    return n.toLocaleString('en-IN');
  }
  return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Formats full currency amount with 2 decimal places ("520.00").
 */
export function formatFixedAmount(num) {
  return Number(num || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Strict initiator check: returns true ONLY when the bill was created/initiated by `currentMember`.
 */
export function isBillInitiatedByMember(bill, currentMember, membersList = []) {
  if (!bill || !currentMember) return false;

  const memberUuid = resolveMemberUuid(currentMember, membersList);
  const memberIdLower = String(currentMember.id || '').toLowerCase().trim();
  const memberKey = getCanonicalMemberKey(currentMember);

  const billCreatorUuid = bill.created_by_member_id
    ? String(bill.created_by_member_id).toLowerCase().trim()
    : '';

  if (billCreatorUuid) {
    if (memberUuid && billCreatorUuid === memberUuid.toLowerCase()) return true;
    if (memberIdLower && billCreatorUuid === memberIdLower) return true;
    const billCreatorKey = getCanonicalMemberKey(billCreatorUuid);
    if (memberKey && billCreatorKey && memberKey === billCreatorKey) return true;
    // Strict isolation: when created_by_member_id is present and does not match the member, reject.
    return false;
  }

  // Fallback for legacy pre-DB metadata records lacking created_by_member_id
  const legacyId = String(bill.createdBy || bill.paidByMemberId || '').toLowerCase().trim();
  if (legacyId && memberIdLower && legacyId === memberIdLower) return true;
  if (legacyId && memberUuid && legacyId === memberUuid.toLowerCase()) return true;

  const legacyKey =
    getCanonicalMemberKey(bill.createdBy) ||
    getCanonicalMemberKey(bill.creatorEmail) ||
    getCanonicalMemberKey(bill.paidByMemberId) ||
    getCanonicalMemberKey(bill.paidByMemberCode);
  if (memberKey && legacyKey && memberKey === legacyKey) return true;

  const curEmail = String(currentMember.email || '').toLowerCase().trim();
  const billEmail = String(bill.creatorEmail || '').toLowerCase().trim();
  if (curEmail && billEmail && curEmail === billEmail) return true;

  return false;
}

/**
 * Measures the exact vertical height (in pt) required for one receipt slot
 * ("Receipt N : #XXXXX" label + centered thermal receipt slip).
 */
function measureReceiptBlockHeight(doc, bill) {
  const rx = RECEIPT_X;
  const rw = RECEIPT_WIDTH;

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  const expType = String(bill.expenseType || bill.title || 'General Expense');
  const paidByStr = `${bill.paidByMemberName || 'Member'}${bill.paidByMemberCode ? ` (${bill.paidByMemberCode})` : ''}`;
  const creatorStr = String(bill.creatorName || bill.paidByMemberName || 'User');

  const expLines = doc.splitTextToSize(expType, 108);
  const paidByLines = doc.splitTextToSize(paidByStr, 108);
  const creatorLines = doc.splitTextToSize(creatorStr, 96);

  const leftMetaH = 9 + expLines.length * 9 + 7 + 9 + paidByLines.length * 9;
  const rightMetaH = 9 + 9 + 7 + 9 + creatorLines.length * 9;
  const metaH = Math.max(leftMetaH, rightMetaH);

  const items = Array.isArray(bill.lineItems) && bill.lineItems.length > 0
    ? bill.lineItems
    : [{ sNo: 1, particular: expType, amount: Number(bill.totalAmount ?? bill.amount ?? 0) }];

  let rowsH = 0;
  items.forEach((item) => {
    const descLines = doc.splitTextToSize(String(item.particular || expType), 114);
    rowsH += Math.max(1, descLines.length) * 9.5 + 4;
  });

  // Breakdown of heights:
  // "Receipt N : #..." title + gap to receipt: 28
  // Receipt header (asterisks + * EXPENSE RECEIPT * + RECEIPT NO + asterisks + gap): 56
  // Meta block + gap + divider: metaH + 14
  // Table header + underline: 18
  // Rows + divider: rowsH + 10
  // Summary lines (ITEMS COUNT, SUBTOTAL, TAX) + double-ruled TOTAL AMOUNT: 66
  return 28 + 56 + metaH + 14 + 18 + rowsH + 10 + 66;
}

/**
 * Renders one receipt block matching `Bill Expense report Sample.pdf` exact styling.
 */
function renderSampleReceiptBlock(doc, bill, receiptIndex, topY) {
  const receiptNo = `#${String(receiptIndex + 1).padStart(5, '0')}`;
  const centerX = A4_PAGE_WIDTH / 2;
  const rx = RECEIPT_X;
  const rw = RECEIPT_WIDTH;

  // Section heading above receipt ("Receipt 1 : #00001")
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text(`Receipt ${receiptIndex + 1} : ${receiptNo}`, 42, topY + 12);

  let y = topY + 34;

  // Thermal slip dotted top line
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text('\u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7', centerX, y, { align: 'center' });
  y += 14;

  // * EXPENSE RECEIPT *
  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text('*  E X P E N S E   R E C E I P T  *', centerX, y, { align: 'center' });
  y += 13;

  // RECEIPT NO: #00001
  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(COLOR_BODY[0], COLOR_BODY[1], COLOR_BODY[2]);
  doc.text(`RECEIPT NO: ${receiptNo}`, centerX, y, { align: 'center' });
  y += 11;

  // Thermal slip dotted bottom header line
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text('\u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7 \u00B7', centerX, y, { align: 'center' });
  y += 14;

  // Metadata 2 columns
  const expType = String(bill.expenseType || bill.title || 'General Expense');
  const paidByStr = `${bill.paidByMemberName || 'Member'}${bill.paidByMemberCode ? ` (${bill.paidByMemberCode})` : ''}`;
  const creatorStr = String(bill.creatorName || bill.paidByMemberName || 'User');
  const dtStr = formatReceiptDateTime(bill.billDateTime || bill.bill_date || bill.createdAt);

  // Left column
  let leftY = y;
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text('EXPENSE TYPE', rx, leftY);
  leftY += 9;

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const expLines = doc.splitTextToSize(expType, 108);
  doc.text(expLines, rx, leftY);
  leftY += expLines.length * 9 + 6;

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text('PAID BY', rx, leftY);
  leftY += 9;

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const paidByLines = doc.splitTextToSize(paidByStr, 108);
  doc.text(paidByLines, rx, leftY);
  leftY += paidByLines.length * 9;

  // Right column
  let rightY = y;
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text('DATE & TIME', rx + rw, rightY, { align: 'right' });
  rightY += 9;

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text(dtStr, rx + rw, rightY, { align: 'right' });
  rightY += 15;

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text('RECORDED BY', rx + rw, rightY, { align: 'right' });
  rightY += 9;

  doc.setFont('courier', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  const creatorLines = doc.splitTextToSize(creatorStr, 96);
  doc.text(creatorLines, rx + rw, rightY, { align: 'right' });
  rightY += creatorLines.length * 9;

  y = Math.max(leftY, rightY) + 8;

  // Subtle dashed horizontal separator above items table
  doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
  doc.setLineWidth(0.6);
  doc.setLineDashPattern([1.8, 2.2], 0);
  doc.line(rx, y, rx + rw, y);
  doc.setLineDashPattern([], 0);
  y += 12;

  // Line Items Table Header
  doc.setFont('courier', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text('S.NO', rx, y);
  doc.text('DESCRIPTION', rx + 36, y);
  doc.text('PRICE(INR)', rx + rw, y, { align: 'right' });
  y += 5;

  doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
  doc.setLineWidth(0.5);
  doc.line(rx, y, rx + rw, y);
  y += 10;

  // Line Item Rows
  const items =
    Array.isArray(bill.lineItems) && bill.lineItems.length > 0
      ? bill.lineItems
      : [{ sNo: 1, particular: expType, amount: Number(bill.totalAmount ?? bill.amount ?? 0) }];

  items.forEach((item, i) => {
    const sNoLabel = `#${item.sNo || i + 1}`;
    const descLines = doc.splitTextToSize(String(item.particular || expType), 114);
    const priceLabel = formatFixedAmount(item.amount);

    doc.setFont('courier', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
    doc.text(sNoLabel, rx, y);

    doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
    doc.text(descLines, rx + 36, y);
    doc.text(priceLabel, rx + rw, y, { align: 'right' });

    y += Math.max(1, descLines.length) * 9.5 + 4;
  });

  // Subtle dashed separator above totals
  y += 2;
  doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
  doc.setLineWidth(0.6);
  doc.setLineDashPattern([1.8, 2.2], 0);
  doc.line(rx, y, rx + rw, y);
  doc.setLineDashPattern([], 0);
  y += 12;

  const totalAmount = Number(bill.totalAmount ?? bill.amount ?? 0) || 0;
  const totalFixed = formatFixedAmount(totalAmount);

  // ITEMS COUNT
  doc.setFont('courier', 'bold');
  doc.setFontSize(7.3);
  doc.setTextColor(COLOR_BODY[0], COLOR_BODY[1], COLOR_BODY[2]);
  doc.text('ITEMS COUNT:', rx, y);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text(String(items.length), rx + rw, y, { align: 'right' });
  y += 11;

  // SUBTOTAL
  doc.setTextColor(COLOR_BODY[0], COLOR_BODY[1], COLOR_BODY[2]);
  doc.text('SUBTOTAL:', rx, y);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text(`INR ${totalFixed}`, rx + rw, y, { align: 'right' });
  y += 11;

  // TAX / DEDUCTION (0%)
  doc.setTextColor(COLOR_BODY[0], COLOR_BODY[1], COLOR_BODY[2]);
  doc.text('TAX / DEDUCTION (0%):', rx, y);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text('INR 0.00', rx + rw, y, { align: 'right' });
  y += 8;

  // Top rule for TOTAL AMOUNT
  doc.setDrawColor(156, 163, 175);
  doc.setLineWidth(0.7);
  doc.line(rx, y, rx + rw, y);
  y += 13;

  // TOTAL AMOUNT row
  doc.setFont('courier', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(COLOR_STRONG_RULE[0], COLOR_STRONG_RULE[1], COLOR_STRONG_RULE[2]);
  doc.text('TOTAL AMOUNT:', rx, y);
  doc.text(`INR ${totalFixed}`, rx + rw, y, { align: 'right' });
  y += 5;

  // Bottom strong rule for TOTAL AMOUNT
  doc.setDrawColor(COLOR_STRONG_RULE[0], COLOR_STRONG_RULE[1], COLOR_STRONG_RULE[2]);
  doc.setLineWidth(1.2);
  doc.line(rx, y, rx + rw, y);

  return y + 8;
}

/**
 * Shared view-model for both on-screen Consolidate Bill Report UI preview and PDF export.
 * Enforces strict initiator scoping and sequential receipt numbering (#00001, #00002, ...).
 */
export function buildReportViewModel({
  bills = [],
  currentMember = null,
  startDateStr = '',
  endDateStr = '',
  members = [],
}) {
  const scopedBills = (Array.isArray(bills) ? bills : []).filter((b) => {
    if (!isBillInitiatedByMember(b, currentMember, members)) return false;
    const bYmd = extractYmdFromBill(b);
    if (!bYmd) return true;
    if (startDateStr && bYmd < startDateStr) return false;
    if (endDateStr && bYmd > endDateStr) return false;
    return true;
  });

  let effectiveStart = startDateStr;
  let effectiveEnd = endDateStr;
  if ((!effectiveStart || !effectiveEnd) && scopedBills.length > 0) {
    const dates = scopedBills.map(extractYmdFromBill).filter(Boolean).sort();
    if (!effectiveStart) effectiveStart = dates[0] || '';
    if (!effectiveEnd) effectiveEnd = dates[dates.length - 1] || effectiveStart;
  }

  const todayYmd = new Date().toISOString().split('T')[0];
  const displayStart = formatDateDDMMYYYY(effectiveStart || effectiveEnd || todayYmd);
  const displayEnd = formatDateDDMMYYYY(effectiveEnd || effectiveStart || todayYmd);
  const dateRangeText = `Date Range : ${displayStart} - ${displayEnd}`;

  const totalReceipts = scopedBills.length;
  const grandTotal = scopedBills.reduce((sum, b) => sum + (Number(b.totalAmount ?? b.amount ?? 0) || 0), 0);

  const memberNameOnly = String(currentMember?.name || 'Member').trim();

  let formulaStr = '\u20B90 = 0';
  if (scopedBills.length === 1) {
    const amt = formatCompactAmount(scopedBills[0].totalAmount ?? scopedBills[0].amount ?? 0);
    formulaStr = `\u20B9${amt} = ${amt}`;
  } else if (scopedBills.length > 1) {
    const terms = scopedBills.map((b) => `\u20B9${formatCompactAmount(b.totalAmount ?? b.amount ?? 0)}`).join(' + ');
    formulaStr = `${terms} = ${formatCompactAmount(grandTotal)}`;
  }

  const receipts = scopedBills.map((bill, idx) => {
    const seqNo = `#${String(idx + 1).padStart(5, '0')}`;
    const expType = String(bill.expenseType || bill.title || 'General Expense');
    const items =
      Array.isArray(bill.lineItems) && bill.lineItems.length > 0
        ? bill.lineItems
        : [{ id: `item-${idx + 1}-1`, sNo: 1, particular: expType, amount: Number(bill.totalAmount ?? bill.amount ?? 0) }];
    const amountNum = Number(bill.totalAmount ?? bill.amount ?? 0) || 0;
    return {
      ...bill,
      seqIndex: idx + 1,
      seqReceiptNo: seqNo,
      expenseTypeDisplay: expType,
      paidByDisplay: `${bill.paidByMemberName || currentMember?.name || 'Member'}${bill.paidByMemberCode || currentMember?.code ? ` (${bill.paidByMemberCode || currentMember?.code})` : ''}`,
      recordedByDisplay: String(bill.creatorName || bill.paidByMemberName || currentMember?.name || 'User'),
      dateTimeDisplay: formatReceiptDateTime(bill.billDateTime || bill.bill_date || bill.createdAt),
      normalizedItems: items,
      totalFixed: formatFixedAmount(amountNum),
    };
  });

  return {
    title: 'Consolidate Bill Report',
    dateRangeValue: `${displayStart} - ${displayEnd}`,
    dateRangeText,
    paidByDisplay: memberNameOnly,
    totalReceipts,
    totalReceiptsLabel: `${totalReceipts} ${totalReceipts === 1 ? 'Receipt' : 'Receipts'}`,
    grandTotal,
    grandTotalFixed: formatFixedAmount(grandTotal),
    breakdownLabel: 'Consolidated Sum calculation (Breakdown)',
    breakdownFormula: formulaStr,
    receipts,
  };
}

/**
 * Generates the Consolidate Bill Report PDF matching `Bill Expense report Sample image.png`
 * and `Bill Expense report Sample image 2.png` exact layout.
 * Strictly scopes to `bills` belonging to `currentMember` and selected date range.
 */
export function generateConsolidateBillReportPdf({
  bills = [],
  currentMember = null,
  startDateStr = '',
  endDateStr = '',
  members = [],
}) {
  const model = buildReportViewModel({
    bills,
    currentMember,
    startDateStr,
    endDateStr,
    members,
  });

  const doc = new jsPDF({
    unit: 'pt',
    format: 'a4',
    orientation: 'portrait',
  });

  const centerX = A4_PAGE_WIDTH / 2;

  // 1. Main Title ("Consolidate Bill Report")
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18.5);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text(model.title, centerX, 54, { align: 'center' });

  // 2. Date Range ("Date Range : DD/MM/YYYY - DD/MM/YYYY")
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(COLOR_BODY[0], COLOR_BODY[1], COLOR_BODY[2]);
  doc.text(model.dateRangeText, centerX, 78, { align: 'center' });

  // 3. Three-Column Summary Row (Paid By left | Total Receipts centered | Grand Total right)
  const labelY = 122;
  const valueY = 141;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text('Paid By', PAGE_MARGIN_X, labelY);
  doc.text('Total Receipts', centerX, labelY, { align: 'center' });
  doc.text('Grand Total', A4_PAGE_WIDTH - PAGE_MARGIN_X, labelY, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(COLOR_DARK[0], COLOR_DARK[1], COLOR_DARK[2]);
  doc.text(model.paidByDisplay, PAGE_MARGIN_X, valueY);
  doc.text(model.totalReceiptsLabel, centerX, valueY, { align: 'center' });
  drawMixedText(doc, `\u20B9${model.grandTotalFixed}`, A4_PAGE_WIDTH - PAGE_MARGIN_X, valueY, 11, {
    bold: true,
    rgb: COLOR_DARK,
    align: 'right',
  });

  // 4. Consolidated Sum calculation (Breakdown)
  const breakdownLabelY = 178;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(COLOR_MUTED[0], COLOR_MUTED[1], COLOR_MUTED[2]);
  doc.text(model.breakdownLabel, PAGE_MARGIN_X, breakdownLabelY);

  // Word-wrap the breakdown formula cleanly across tokens if multi-day exports contain many bills
  const maxFormulaWidth = A4_PAGE_WIDTH - PAGE_MARGIN_X * 2;
  const formulaFontSize = 13.5;
  const tokens = model.breakdownFormula.split(' ');
  const wrappedLines = [];
  let currentLine = '';

  tokens.forEach((tok) => {
    const candidate = currentLine ? `${currentLine} ${tok}` : tok;
    if (measureMixedTextWidth(doc, candidate, formulaFontSize, true) > maxFormulaWidth && currentLine) {
      wrappedLines.push(currentLine);
      currentLine = tok;
    } else {
      currentLine = candidate;
    }
  });
  if (currentLine) wrappedLines.push(currentLine);

  let formulaY = 204;
  wrappedLines.forEach((line) => {
    drawMixedText(doc, line, PAGE_MARGIN_X, formulaY, formulaFontSize, {
      bold: true,
      rgb: COLOR_DARK,
      align: 'left',
    });
    formulaY += 18;
  });

  // Subtle horizontal divider after top summary
  let cursorY = Math.max(228, formulaY + 12);
  doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
  doc.setLineWidth(0.7);
  doc.line(PAGE_MARGIN_X, cursorY, A4_PAGE_WIDTH - PAGE_MARGIN_X, cursorY);
  cursorY += 22;

  // 5. Render each receipt slot matching sample layout (1st receipt on Page 1, up to 2 per subsequent page)
  const bottomLimit = A4_PAGE_HEIGHT - 36;
  let slotsOnCurrentPage = 0;

  model.receipts.forEach((bill, idx) => {
    const neededHeight = measureReceiptBlockHeight(doc, bill);
    const isPageOne = idx === 0;
    const fitsHere = cursorY + neededHeight <= bottomLimit;

    if (!isPageOne && (!fitsHere || slotsOnCurrentPage >= 2)) {
      doc.addPage('a4', 'portrait');
      doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
      doc.setLineWidth(0.7);
      doc.line(PAGE_MARGIN_X, 34, A4_PAGE_WIDTH - PAGE_MARGIN_X, 34);
      cursorY = 52;
      slotsOnCurrentPage = 0;
    } else if (!isPageOne && slotsOnCurrentPage === 1) {
      // Mid-page subtle divider between first and second receipt on page (Sample Image 2 style)
      const midDividerY = Math.max(cursorY + 10, 412);
      if (midDividerY + 20 + neededHeight <= bottomLimit) {
        doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
        doc.setLineWidth(0.7);
        doc.line(PAGE_MARGIN_X, midDividerY, A4_PAGE_WIDTH - PAGE_MARGIN_X, midDividerY);
        cursorY = midDividerY + 24;
      } else {
        doc.addPage('a4', 'portrait');
        doc.setDrawColor(COLOR_BORDER[0], COLOR_BORDER[1], COLOR_BORDER[2]);
        doc.setLineWidth(0.7);
        doc.line(PAGE_MARGIN_X, 34, A4_PAGE_WIDTH - PAGE_MARGIN_X, 34);
        cursorY = 52;
        slotsOnCurrentPage = 0;
      }
    }

    const endY = renderSampleReceiptBlock(doc, bill, idx, cursorY);
    cursorY = endY + 12;
    slotsOnCurrentPage += 1;
  });

  return doc;
}
