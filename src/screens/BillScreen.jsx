import React, { useState, useMemo, useRef } from 'react';
import {
  Receipt,
  Plus,
  Trash2,
  Calendar,
  Clock,
  User,
  Tag,
  ChevronDown,
  ChevronUp,
  Download,
  X,
  Search,
  AlertCircle,
  FileText,
  FileSpreadsheet,
  Share2,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import {
  ARUN_MEMBER_ID,
  isArun,
  isArunEmail,
  isTestMember,
  isInactiveMember,
  getCanonicalMemberKey,
  resolveMemberUuid,
} from '../logic/authUtils';
import {
  generateConsolidateBillReportPdf,
  buildReportViewModel,
  formatFixedAmount,
  isBillInitiatedByMember,
  extractYmdFromBill,
} from '../logic/billReportPdf';

/**
 * Format date-time for datetime-local input (YYYY-MM-DDTHH:mm)
 */
function getLocalDateTimeString(dateObj = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const y = dateObj.getFullYear();
  const m = pad(dateObj.getMonth() + 1);
  const d = pad(dateObj.getDate());
  const h = pad(dateObj.getHours());
  const min = pad(dateObj.getMinutes());
  return `${y}-${m}-${d}T${h}:${min}`;
}

/**
 * Format date for display (e.g., "25 Sep 2026, 02:30 PM")
 */
function formatBillDisplayDate(dateTimeStr) {
  if (!dateTimeStr) return 'N/A';
  try {
    const d = new Date(dateTimeStr);
    if (isNaN(d.getTime())) return dateTimeStr;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return dateTimeStr;
  }
}

/**
 * Format short date (e.g., "25 Sep 2026")
 */
function formatShortDate(dateTimeStr) {
  if (!dateTimeStr) return 'N/A';
  try {
    const d = new Date(dateTimeStr);
    if (isNaN(d.getTime())) return dateTimeStr;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateTimeStr;
  }
}

/**
 * Extract Year-Month string (e.g. "2026-09")
 */
function getYearMonthKey(dateTimeStr) {
  if (!dateTimeStr) return 'Unknown';
  try {
    const d = new Date(dateTimeStr);
    if (isNaN(d.getTime())) return 'Unknown';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  } catch {
    return 'Unknown';
  }
}

/**
 * Format Year-Month to readable title (e.g. "September 2026")
 */
function formatMonthTitle(ymKey) {
  if (!ymKey || ymKey === 'all') return 'All Months';
  try {
    const [y, m] = ymKey.split('-');
    const date = new Date(Number(y), Number(m) - 1, 1);
    return date.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  } catch {
    return ymKey;
  }
}

/**
 * Convert Date to YYYY-MM-DD for date input
 */
function toDateInputString(dateObj = new Date()) {
  try {
    const d = new Date(dateObj);
    if (isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch {
    return '';
  }
}

/**
 * On-screen Report Preview matching `Bill Expense report Sample image.png`
 * and `Bill Expense report Sample image 2.png` exact layout & sections.
 */
export function ConsolidateBillReportPreview({ model }) {
  if (!model) return null;

  return (
    <div className="bg-white text-[#111827] rounded-[14px] border border-[#E5E7EB] shadow-xs p-4 sm:p-6 space-y-4">
      {/* Header Title & Date Range */}
      <div className="text-center space-y-1">
        <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#111827]">
          {model.title}
        </h3>
        <p className="text-xs text-[#374151] tabular-nums">
          {model.dateRangeText}
        </p>
      </div>

      {/* 3-Column Summary Row (Paid By left | Total Receipts centered | Grand Total right) */}
      <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
        <div>
          <span className="text-[11px] text-[#6B7280] block">Paid By</span>
          <span className="font-bold text-[#111827] block mt-0.5 break-words">
            {model.paidByDisplay}
          </span>
        </div>
        <div className="text-center">
          <span className="text-[11px] text-[#6B7280] block">Total Receipts</span>
          <span className="font-bold text-[#111827] block mt-0.5 tabular-nums">
            {model.totalReceiptsLabel}
          </span>
        </div>
        <div className="text-right">
          <span className="text-[11px] text-[#6B7280] block">Grand Total</span>
          <span className="font-bold text-[#111827] block mt-0.5 tabular-nums">
            ₹{model.grandTotalFixed}
          </span>
        </div>
      </div>

      {/* Consolidated Sum Calculation Breakdown */}
      <div className="pt-1 space-y-1">
        <span className="text-[11px] text-[#6B7280] block">
          {model.breakdownLabel}
        </span>
        <p className="text-sm sm:text-base font-bold text-[#111827] break-words tabular-nums">
          {model.breakdownFormula}
        </p>
      </div>

      <div className="border-t border-[#E5E7EB]" />

      {/* Sequential Receipt Blocks */}
      {model.receipts.length === 0 ? (
        <div className="py-6 text-center text-xs text-[#6B7280]">
          No bills initiated by {model.paidByDisplay} found in the selected date range.
        </div>
      ) : (
        <div className="space-y-6">
          {model.receipts.map((rec, idx) => (
            <div
              key={rec.id || rec.seqReceiptNo}
              className={idx > 0 ? 'pt-5 border-t border-[#E5E7EB] space-y-3' : 'space-y-3'}
            >
              <div className="text-xs font-bold text-[#111827] tabular-nums">
                Receipt {rec.seqIndex} : {rec.seqReceiptNo}
              </div>

              <div
                className="mx-auto text-[#111827]"
                style={{
                  maxWidth: '280px',
                  fontFamily: "'JetBrains Mono', 'Courier New', Courier, monospace",
                }}
              >
                <div className="text-center space-y-0.5 pb-2">
                  <div className="text-[9px] tracking-widest text-[#6B7280] font-bold overflow-hidden whitespace-nowrap">
                    &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot;
                  </div>
                  <div className="text-xs font-black tracking-wide text-[#111827]">
                    * EXPENSE RECEIPT *
                  </div>
                  <div className="text-[10px] font-bold text-[#374151]">
                    RECEIPT NO: {rec.seqReceiptNo}
                  </div>
                  <div className="text-[9px] tracking-widest text-[#6B7280] font-bold overflow-hidden whitespace-nowrap">
                    &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot; &middot;
                  </div>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-2 text-[10px] leading-tight py-2 border-b border-dashed border-[#D1D5DB]">
                  <div className="space-y-1.5 min-w-0">
                    <div>
                      <span className="text-[8px] uppercase text-[#6B7280] block">EXPENSE TYPE</span>
                      <span className="font-bold text-[#111827] break-words block">
                        {rec.expenseTypeDisplay}
                      </span>
                    </div>
                    <div>
                      <span className="text-[8px] uppercase text-[#6B7280] block">PAID BY</span>
                      <span className="font-bold text-[#111827] break-words block">
                        {rec.paidByDisplay}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-right min-w-0">
                    <div>
                      <span className="text-[8px] uppercase text-[#6B7280] block">DATE &amp; TIME</span>
                      <span className="font-bold text-[#111827] block tabular-nums">
                        {rec.dateTimeDisplay}
                      </span>
                    </div>
                    <div>
                      <span className="text-[8px] uppercase text-[#6B7280] block">RECORDED BY</span>
                      <span className="font-bold text-[#111827] break-words block">
                        {rec.recordedByDisplay}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Line Items Table */}
                <table className="w-full text-[10px] border-collapse my-2">
                  <thead>
                    <tr className="text-[8.5px] font-bold text-[#6B7280] border-b border-[#E5E7EB]">
                      <th className="py-1 text-left w-10">S.NO</th>
                      <th className="py-1 text-left">DESCRIPTION</th>
                      <th className="py-1 text-right w-20">PRICE(INR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rec.normalizedItems.map((it, i) => (
                      <tr key={it.id || i} className="align-top">
                        <td className="py-1 font-bold text-[#6B7280] tabular-nums">
                          #{it.sNo || i + 1}
                        </td>
                        <td className="py-1 font-bold text-[#111827] break-words pr-1">
                          {it.particular || rec.expenseTypeDisplay}
                        </td>
                        <td className="py-1 font-bold text-right text-[#111827] whitespace-nowrap tabular-nums">
                          {formatFixedAmount(it.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Summary Rows */}
                <div className="pt-2 border-t border-dashed border-[#D1D5DB] space-y-0.5 text-[10px] font-bold">
                  <div className="flex justify-between text-[#374151]">
                    <span>ITEMS COUNT:</span>
                    <span className="text-[#111827] tabular-nums">{rec.normalizedItems.length}</span>
                  </div>
                  <div className="flex justify-between text-[#374151]">
                    <span>SUBTOTAL:</span>
                    <span className="text-[#111827] tabular-nums">INR {rec.totalFixed}</span>
                  </div>
                  <div className="flex justify-between text-[#374151] pb-1">
                    <span>TAX / DEDUCTION (0%):</span>
                    <span className="text-[#111827] tabular-nums">INR 0.00</span>
                  </div>
                  <div className="flex justify-between items-center py-1 border-t border-[#9CA3AF] border-b-2 border-b-[#111827] text-[10.5px] font-black text-[#111827]">
                    <span>TOTAL AMOUNT:</span>
                    <span className="tabular-nums">INR {rec.totalFixed}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Scalloped / saw-tooth perforated paper cut edge SVG
 */
export function ThermalSawtoothEdge({ position = 'top' }) {
  return (
    <div className="w-full overflow-hidden leading-none select-none block" style={{ height: '8px', lineHeight: 0 }}>
      <svg
        viewBox="0 0 100 8"
        preserveAspectRatio="none"
        className="w-full h-full text-white fill-current block"
        style={{ display: 'block', width: '100%', height: '8px' }}
      >
        {position === 'top' ? (
          <polygon points="0,8 2.5,0 5,8 7.5,0 10,8 12.5,0 15,8 17.5,0 20,8 22.5,0 25,8 27.5,0 30,8 32.5,0 35,8 37.5,0 40,8 42.5,0 45,8 47.5,0 50,8 52.5,0 55,8 57.5,0 60,8 62.5,0 65,8 67.5,0 70,8 72.5,0 75,8 77.5,0 80,8 82.5,0 85,8 87.5,0 90,8 92.5,0 95,8 97.5,0 100,8" />
        ) : (
          <polygon points="0,0 2.5,8 5,0 7.5,8 10,0 12.5,8 15,0 17.5,8 20,0 22.5,8 25,0 27.5,8 30,0 32.5,8 35,0 37.5,8 40,0 42.5,8 45,0 47.5,8 50,0 52.5,8 55,0 57.5,8 60,0 62.5,8 65,0 67.5,8 70,0 72.5,8 75,0 77.5,8 80,0 82.5,8 85,0 87.5,8 90,0 92.5,8 95,0 97.5,8 100,0" />
        )}
      </svg>
    </div>
  );
}

/**
 * Exact Thermal Cash Receipt UI Component
 * Features:
 *   - Jagged / saw-tooth perforated paper edges (top & bottom)
 *   - Centered shop / store header (* EXPENSE RECEIPT *, RECEIPT NO)
 *   - Asterisk divider lines (* * * * * * * * * *)
 *   - Swapped metadata columns (Left: Expense Type & Paid By, Right: Date & Time & Recorded By)
 *   - HTML table with fixed layout and S.No, DESCRIPTION, PRICE(INR) columns
 *   - Total section with double borders
 *   - Zero barcode, zero footer text, zero "Cash Voucher" label
 */
export function ThermalReceipt({ bill }) {
  if (!bill) return null;
  return (
    <div
      className="mx-auto select-none"
      style={{
        width: '360px',
        maxWidth: '100%',
        boxSizing: 'border-box',
        fontFamily: "'Courier New', Courier, monospace",
      }}
    >
      {/* Jagged Top Perforation */}
      <ThermalSawtoothEdge position="top" />

      {/* Thermal Paper Body */}
      <div
        className="bg-white text-[#111216]"
        style={{
          padding: '16px 18px',
          boxSizing: 'border-box',
        }}
      >
        {/* Centered Store Header */}
        <div className="text-center" style={{ marginBottom: '10px' }}>
          <div
            className="text-[10px] tracking-widest text-[#666] font-bold select-none overflow-hidden"
            style={{ whiteSpace: 'nowrap', marginBottom: '3px' }}
          >
            * * * * * * * * * * * * * * * * * * * *
          </div>
          <h3
            className="text-base font-black tracking-wider uppercase text-[#111216]"
            style={{ margin: '2px 0' }}
          >
            * EXPENSE RECEIPT *
          </h3>
          <div
            className="text-xs font-black tracking-wide text-[#111216]"
            style={{ margin: '3px 0' }}
          >
            RECEIPT NO: {bill.receiptId || '#00001'}
          </div>
          <div
            className="text-[10px] tracking-widest text-[#666] font-bold select-none overflow-hidden"
            style={{ whiteSpace: 'nowrap', marginTop: '3px' }}
          >
            * * * * * * * * * * * * * * * * * * * *
          </div>
        </div>

        {/* Metadata Section - Swapped Columns:
            Left Side: Expense Type & Paid By
            Right Side: Date & Time & Recorded By */}
        <div
          className="pb-2.5 text-left border-b border-dashed border-gray-300"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '12px',
            fontSize: '11px',
            lineHeight: '1.35',
            marginBottom: '8px',
          }}
        >
          <div style={{ flex: '1 1 50%', minWidth: 0 }}>
            <div style={{ marginBottom: '6px' }}>
              <span className="text-[9px] uppercase font-bold text-gray-500 block tracking-wider">
                EXPENSE TYPE
              </span>
              <span className="font-black text-[#111216] block break-words" style={{ fontSize: '11px' }}>
                {bill.expenseType || 'General Expense'}
              </span>
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold text-gray-500 block tracking-wider">
                PAID BY
              </span>
              <span className="font-black text-[#111216] block break-words" style={{ fontSize: '11px' }}>
                {bill.paidByMemberName || 'Member'} {bill.paidByMemberCode ? `(${bill.paidByMemberCode})` : ''}
              </span>
            </div>
          </div>

          <div style={{ flex: '1 1 50%', textAlign: 'right', minWidth: 0 }}>
            <div style={{ marginBottom: '6px' }}>
              <span className="text-[9px] uppercase font-bold text-gray-500 block tracking-wider">
                DATE &amp; TIME
              </span>
              <span className="font-bold text-[#111216] block whitespace-nowrap" style={{ fontSize: '10.5px' }}>
                {formatBillDisplayDate(bill.billDateTime)}
              </span>
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold text-gray-500 block tracking-wider">
                RECORDED BY
              </span>
              <span className="font-bold text-[#111216] block break-words" style={{ fontSize: '11px' }}>
                {bill.creatorName || bill.paidByMemberName || 'User'}
              </span>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div
          className="text-center text-[10px] tracking-widest text-gray-400 select-none overflow-hidden"
          style={{ whiteSpace: 'nowrap', margin: '6px 0' }}
        >
          - - - - - - - - - - - - - - - - - - - -
        </div>

        {/* Line Items Table with S.No Column Header */}
        <div style={{ margin: '6px 0' }}>
          <table
            style={{
              width: '100%',
              tableLayout: 'fixed',
              borderCollapse: 'collapse',
              fontSize: '11px',
            }}
          >
            <thead>
              <tr
                className="text-[10px] font-black uppercase text-gray-600 border-b border-gray-300"
                style={{ lineHeight: '1.4' }}
              >
                <th style={{ width: '18%', textAlign: 'left', paddingBottom: '4px' }}>S.No</th>
                <th style={{ width: '52%', textAlign: 'left', paddingBottom: '4px' }}>DESCRIPTION</th>
                <th style={{ width: '30%', textAlign: 'right', paddingBottom: '4px' }}>PRICE(INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dashed divide-gray-200">
              {(bill.lineItems || []).map((item, idx) => (
                <tr key={item.id || idx}>
                  <td style={{ width: '18%', padding: '4px 0', verticalAlign: 'top', color: '#6b7280', fontWeight: 'bold' }}>
                    #{item.sNo || idx + 1}
                  </td>
                  <td
                    style={{
                      width: '52%',
                      padding: '4px 4px 4px 0',
                      verticalAlign: 'top',
                      fontWeight: 'bold',
                      color: '#111216',
                      wordBreak: 'break-word',
                    }}
                  >
                    {item.particular}
                  </td>
                  <td
                    style={{
                      width: '30%',
                      padding: '4px 0',
                      verticalAlign: 'top',
                      textAlign: 'right',
                      fontWeight: '900',
                      color: '#111216',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {Number(item.amount).toLocaleString('en-IN', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Divider */}
        <div
          className="text-center text-[10px] tracking-widest text-gray-400 select-none overflow-hidden"
          style={{ whiteSpace: 'nowrap', margin: '6px 0' }}
        >
          = = = = = = = = = = = = = = = = = = = =
        </div>

        {/* Total Section with Double Border Style */}
        <div style={{ padding: '4px 0' }}>
          <div
            className="flex justify-between items-center text-xs font-bold text-gray-600"
            style={{ marginBottom: '3px' }}
          >
            <span>ITEMS COUNT:</span>
            <span>{bill.lineItems?.length || 0}</span>
          </div>
          <div
            className="flex justify-between items-center text-xs font-bold text-gray-600"
            style={{ marginBottom: '3px' }}
          >
            <span>SUBTOTAL:</span>
            <span>
              INR {Number(bill.totalAmount || 0).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
          <div
            className="flex justify-between items-center text-xs font-bold text-gray-600"
            style={{ marginBottom: '6px' }}
          >
            <span>TAX / DEDUCTION (0%):</span>
            <span>INR 0.00</span>
          </div>
          <div
            className="pt-2 border-t-2 border-b-2 border-black flex justify-between items-center"
            style={{ padding: '6px 0' }}
          >
            <span className="font-black text-xs uppercase tracking-wide text-black">
              TOTAL AMOUNT:
            </span>
            <span className="font-black text-sm text-black tracking-tight whitespace-nowrap">
              INR {Number(bill.totalAmount || 0).toLocaleString('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Jagged Bottom Perforation */}
      <ThermalSawtoothEdge position="bottom" />
    </div>
  );
}

export function BillScreen({
  bills = [],
  members = [],
  currentMember = null,
  isAdmin = false,
  userEmail = '',
  onSaveBill,
  onDeleteBill,
  todayDateStr = '',
}) {
  // Active household members (excluding inactive/test rows, normalizing Arun M6)
  const activeRosterMembers = useMemo(() => {
    return (Array.isArray(members) ? members : [])
      .filter(m => m && !isTestMember(m) && !isInactiveMember(m))
      .map(m => (isArun(m) ? { ...m, id: ARUN_MEMBER_ID, name: 'Arun', code: 'M6' } : m));
  }, [members]);

  // Resolved logged-in member (guarantees UUID auth_id and canonical code like M1/M6 resolve cleanly)
  const resolvedCurrentMember = useMemo(() => {
    const emailLower = (userEmail || currentMember?.email || '').toLowerCase().trim();
    const curKey = getCanonicalMemberKey(currentMember) || (emailLower ? getCanonicalMemberKey(emailLower) : null);
    const matched = activeRosterMembers.find(
      m =>
        (currentMember?.id && String(m.id).toLowerCase() === String(currentMember.id).toLowerCase()) ||
        (curKey && getCanonicalMemberKey(m) === curKey) ||
        (emailLower && m.email && m.email.toLowerCase() === emailLower)
    );
    const baseMember = matched
      ? matched
      : isArun(currentMember) || isArunEmail(emailLower)
      ? {
          ...(currentMember || {}),
          id: ARUN_MEMBER_ID,
          auth_id: ARUN_MEMBER_ID,
          name: 'Arun',
          code: 'M6',
          email: emailLower || 'arun@vesselwash.app',
        }
      : currentMember;

    if (!baseMember) return null;
    const resolvedUuid = baseMember.auth_id || resolveMemberUuid(baseMember, activeRosterMembers);
    return resolvedUuid ? { ...baseMember, auth_id: resolvedUuid } : baseMember;
  }, [activeRosterMembers, currentMember, userEmail]);

  // Normalize bill initiator & payer metadata against active household roster
  const normalizedBills = useMemo(() => {
    return (Array.isArray(bills) ? bills : []).map(bill => {
      if (!bill) return bill;
      const bKey =
        getCanonicalMemberKey(bill.created_by_member_id) ||
        getCanonicalMemberKey(bill.createdBy) ||
        getCanonicalMemberKey(bill.creatorEmail) ||
        getCanonicalMemberKey(bill.paidByMemberId) ||
        getCanonicalMemberKey(bill.paidByMemberCode) ||
        getCanonicalMemberKey(bill.paidByMemberName);
      const matched = activeRosterMembers.find(
        m =>
          (bill.created_by_member_id &&
            ((m.auth_id && String(m.auth_id).toLowerCase() === String(bill.created_by_member_id).toLowerCase()) ||
              (m.id && String(m.id).toLowerCase() === String(bill.created_by_member_id).toLowerCase()))) ||
          (bill.paidByMemberId && String(m.id).toLowerCase() === String(bill.paidByMemberId).toLowerCase()) ||
          (bKey && getCanonicalMemberKey(m) === bKey)
      );
      if (matched) {
        return {
          ...bill,
          created_by_member_id:
            bill.created_by_member_id || matched.auth_id || resolveMemberUuid(matched, activeRosterMembers),
          paidByMemberId: matched.id,
          paidByMemberName: matched.name || bill.paidByMemberName,
          paidByMemberCode: matched.code || bill.paidByMemberCode,
        };
      }
      if (bKey === 'm6') {
        return {
          ...bill,
          created_by_member_id: bill.created_by_member_id || ARUN_MEMBER_ID,
          paidByMemberId: ARUN_MEMBER_ID,
          paidByMemberName: 'Arun',
          paidByMemberCode: 'M6',
        };
      }
      return bill;
    });
  }, [bills, activeRosterMembers]);

  // 1. Strict Initiator Scoping (Only bills initiated/created by the current member)
  const isCreator = (bill) => {
    if (!bill) return false;
    if (!resolvedCurrentMember && !userEmail) return false;
    return isBillInitiatedByMember(bill, resolvedCurrentMember, activeRosterMembers);
  };

  // Strictly filter bills created by the logged-in user
  const userBills = useMemo(() => {
    return normalizedBills.filter(isCreator);
  }, [normalizedBills, resolvedCurrentMember, userEmail]);

  // 2. Strict LIFO Sorting (newest at top)
  const lifoBills = useMemo(() => {
    return [...userBills].sort((a, b) => {
      const timeA = new Date(a.createdAt || a.billDateTime).getTime();
      const timeB = new Date(b.createdAt || b.billDateTime).getTime();
      return timeB - timeA;
    });
  }, [userBills]);

  // 3. Month Filter & Analytics
  const distinctMonths = useMemo(() => {
    const set = new Set();
    userBills.forEach(b => {
      const ym = getYearMonthKey(b.billDateTime || b.createdAt);
      if (ym && ym !== 'Unknown') set.add(ym);
    });
    const currentYm = getYearMonthKey(todayDateStr || new Date().toISOString());
    if (currentYm && currentYm !== 'Unknown') set.add(currentYm);
    return Array.from(set).sort().reverse();
  }, [userBills, todayDateStr]);

  const [selectedMonth, setSelectedMonth] = useState('all');

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedBillIds, setExpandedBillIds] = useState(() => new Set());

  // Filter by selected month & search query
  const displayedBills = useMemo(() => {
    return lifoBills.filter(bill => {
      if (selectedMonth !== 'all') {
        const billYm = getYearMonthKey(bill.billDateTime || bill.createdAt);
        if (billYm !== selectedMonth) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchReceipt = (bill.receiptId || '').toLowerCase().includes(q);
        const matchExpenseType = (bill.expenseType || '').toLowerCase().includes(q);
        const matchParticulars = (bill.lineItems || []).some(item =>
          (item.particular || '').toLowerCase().includes(q)
        );
        const matchPaidBy = (bill.paidByMemberName || '').toLowerCase().includes(q);
        return matchReceipt || matchExpenseType || matchParticulars || matchPaidBy;
      }
      return true;
    });
  }, [lifoBills, selectedMonth, searchQuery]);

  // Monthly Metrics Calculation
  const monthlyMetrics = useMemo(() => {
    const targetBills = userBills.filter(b => {
      if (selectedMonth === 'all') return true;
      return getYearMonthKey(b.billDateTime || b.createdAt) === selectedMonth;
    });

    const totalAmount = targetBills.reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
    const count = targetBills.length;
    const avg = count > 0 ? totalAmount / count : 0;

    return { totalAmount, count, avg };
  }, [userBills, selectedMonth]);

  // Compute Human-Readable Date Range for Consolidated Export Cover Page
  const computedDateRangeStr = useMemo(() => {
    if (selectedMonth !== 'all') {
      return formatMonthTitle(selectedMonth);
    }
    if (displayedBills.length === 0) return 'All History';

    const dates = displayedBills
      .map(b => new Date(b.billDateTime || b.createdAt).getTime())
      .filter(t => !isNaN(t))
      .sort((a, b) => a - b);

    if (dates.length === 0) return 'All History';
    const firstStr = formatShortDate(new Date(dates[0]).toISOString());
    const lastStr = formatShortDate(new Date(dates[dates.length - 1]).toISOString());
    return firstStr === lastStr ? firstStr : `${firstStr} - ${lastStr}`;
  }, [selectedMonth, displayedBills]);

  // Toggle Line Items Accordion
  const toggleExpand = (billId) => {
    setExpandedBillIds(prev => {
      const next = new Set(prev);
      if (next.has(billId)) {
        next.delete(billId);
      } else {
        next.add(billId);
      }
      return next;
    });
  };

  // ----------------------------------------------------
  // "EXPENSE BILL" FORM MODAL STATE
  // ----------------------------------------------------
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [billDateTime, setBillDateTime] = useState('');
  const [expenseType, setExpenseType] = useState('');
  const [lineItems, setLineItems] = useState([
    { id: 'item-1', sNo: 1, particular: '', amount: '' },
  ]);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Open modal & initialize (Auto-binds Paid By to currently logged-in user)
  const handleOpenNewBill = () => {
    setBillDateTime(getLocalDateTimeString(new Date()));
    setExpenseType('');
    setLineItems([{ id: `item-${Date.now()}`, sNo: 1, particular: '', amount: '' }]);
    setFormError('');
    setIsModalOpen(true);
  };

  // Dynamic Line Item Actions
  const handleAddLineItem = () => {
    setLineItems(prev => [
      ...prev,
      {
        id: `item-${Date.now()}-${prev.length + 1}`,
        sNo: prev.length + 1,
        particular: '',
        amount: '',
      },
    ]);
  };

  const handleRemoveLineItem = (index) => {
    if (lineItems.length <= 1) return;
    setLineItems(prev => {
      const updated = prev.filter((_, idx) => idx !== index);
      return updated.map((item, idx) => ({ ...item, sNo: idx + 1 }));
    });
  };

  const handleLineItemChange = (index, field, value) => {
    setLineItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
    if (formError) setFormError('');
  };

  // Real-time sum calculation
  const calculatedGrandTotal = useMemo(() => {
    return lineItems.reduce((acc, row) => {
      const parsed = parseFloat(row.amount);
      return acc + (isNaN(parsed) || parsed < 0 ? 0 : parsed);
    }, 0);
  }, [lineItems]);

  // Form Submit Handler
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    if (!billDateTime) {
      setFormError('Please select a valid bill date and time.');
      return;
    }

    if (!expenseType.trim()) {
      setFormError('Please specify the Expense Type.');
      return;
    }

    const validItems = lineItems.filter(
      item => item.particular.trim() && !isNaN(parseFloat(item.amount)) && parseFloat(item.amount) > 0
    );

    if (validItems.length === 0) {
      setFormError('Please provide at least one valid item with a description and positive amount.');
      return;
    }

    setSubmitting(true);
    try {
      const formattedItems = validItems.map((item, idx) => ({
        id: item.id || `item-${idx + 1}`,
        sNo: idx + 1,
        particular: item.particular.trim(),
        amount: parseFloat(item.amount),
      }));

      const totalAmount = formattedItems.reduce((acc, item) => acc + item.amount, 0);
      const creatorUuid =
        resolvedCurrentMember?.auth_id ||
        resolveMemberUuid(resolvedCurrentMember, activeRosterMembers);
      const billDateYmd = String(billDateTime).slice(0, 10);
      const billTitle = expenseType.trim();

      // Auto-bound strictly to current logged-in user (saved in public.bills against created_by_member_id)
      if (onSaveBill) {
        await onSaveBill({
          billDateTime,
          bill_date: billDateYmd,
          created_by_member_id: creatorUuid,
          title: billTitle,
          amount: totalAmount,
          paidByMemberId: resolvedCurrentMember?.id || 'm1',
          paidByMemberName: resolvedCurrentMember?.name || 'Member',
          paidByMemberCode: resolvedCurrentMember?.code || 'M1',
          expenseType: billTitle,
          lineItems: formattedItems,
          totalAmount,
        });

        // Ensure newly created bill is instantly visible in LIFO view
        setSelectedMonth('all');
        setSearchQuery('');
      }

      setIsModalOpen(false);
    } catch (err) {
      setFormError(err.message || 'Failed to save bill. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ----------------------------------------------------
  // DOWNLOAD & EXPORT ACTIONS (Thermal PNG & Consolidated Report)
  // ----------------------------------------------------
  const [previewBill, setPreviewBill] = useState(null);
  const [exportingReport, setExportingReport] = useState(false);
  const [exportingBill, setExportingBill] = useState(null);
  const [exportingPng, setExportingPng] = useState(false);
  const offscreenReceiptRef = useRef(null);

  // Date Range Selector & Consolidated Report State
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [activeRangePreset, setActiveRangePreset] = useState('this_month');
  const [exportStartDate, setExportStartDate] = useState(() => {
    const now = new Date();
    return toDateInputString(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [exportEndDate, setExportEndDate] = useState(() => {
    return toDateInputString(new Date());
  });
  const [reportProgress, setReportProgress] = useState({ current: 0, total: 0 });

  // Filter bills strictly by initiating member AND selected date range (YYYY-MM-DD)
  const matchingReportBills = useMemo(() => {
    return normalizedBills
      .filter(bill => {
        if (!isBillInitiatedByMember(bill, resolvedCurrentMember, activeRosterMembers)) {
          return false;
        }
        const bDateStr = extractYmdFromBill(bill);
        if (!bDateStr) return true;
        if (exportStartDate && bDateStr < exportStartDate) return false;
        if (exportEndDate && bDateStr > exportEndDate) return false;
        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.createdAt || a.billDateTime || a.bill_date).getTime();
        const timeB = new Date(b.createdAt || b.billDateTime || b.bill_date).getTime();
        return timeB - timeA; // strict LIFO order
      });
  }, [normalizedBills, resolvedCurrentMember, activeRosterMembers, exportStartDate, exportEndDate]);

  // Total amount of matching report bills
  const reportTotalSum = useMemo(() => {
    return matchingReportBills.reduce((acc, b) => acc + (Number(b.totalAmount) || 0), 0);
  }, [matchingReportBills]);

  // Unified Report View Model shared strictly between on-screen Report UI Preview & PDF Export
  const reportViewModel = useMemo(() => {
    return buildReportViewModel({
      bills: matchingReportBills,
      currentMember: resolvedCurrentMember,
      startDateStr: exportStartDate,
      endDateStr: exportEndDate,
      members: activeRosterMembers,
    });
  }, [matchingReportBills, resolvedCurrentMember, exportStartDate, exportEndDate, activeRosterMembers]);

  const reportDateRangeLabel = reportViewModel.dateRangeValue;

  // Quick preset button handler
  const handleQuickRange = (preset) => {
    setActiveRangePreset(preset);
    const now = new Date();
    if (preset === 'this_month') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      setExportStartDate(toDateInputString(firstDay));
      setExportEndDate(toDateInputString(now));
    } else if (preset === 'last_month') {
      const firstDayLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      setExportStartDate(toDateInputString(firstDayLastMonth));
      setExportEndDate(toDateInputString(lastDayLastMonth));
    } else if (preset === 'last_2_months') {
      const firstDayTwoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      setExportStartDate(toDateInputString(firstDayTwoMonthsAgo));
      setExportEndDate(toDateInputString(now));
    } else if (preset === 'last_30_days') {
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      setExportStartDate(toDateInputString(thirtyDaysAgo));
      setExportEndDate(toDateInputString(now));
    } else if (preset === 'all') {
      setExportStartDate('');
      setExportEndDate(toDateInputString(now));
    }
  };

  // Open Export Modal with current month preset synced
  const handleOpenExportModal = () => {
    if (selectedMonth && selectedMonth !== 'all') {
      try {
        const [y, m] = selectedMonth.split('-');
        const firstDay = new Date(Number(y), Number(m) - 1, 1);
        const lastDay = new Date(Number(y), Number(m), 0);
        setExportStartDate(toDateInputString(firstDay));
        setExportEndDate(toDateInputString(lastDay));
        setActiveRangePreset('custom');
      } catch {
        handleQuickRange('this_month');
      }
    } else {
      handleQuickRange('this_month');
    }
    setIsExportModalOpen(true);
  };

  // Individual Thermal Receipt Download as PNG & Native Share
  const downloadReceiptAsPng = async (bill) => {
    if (!bill) return;
    setExportingPng(true);
    const cleanId = String(bill.receiptId || '00001').replace('#', '').trim();
    const filename = `Expense_Receipt_${cleanId}.png`;

    try {
      setExportingBill(bill);
      // Wait for React to render the dedicated offscreen receipt
      await new Promise(r => setTimeout(r, 120));
      const element = offscreenReceiptRef.current;

      if (!element) {
        console.warn('[Receipt] Could not find thermal receipt element to capture');
        return;
      }

      const canvas = await html2canvas(element, {
        scale: 3,
        useCORS: true,
        backgroundColor: null,
        scrollX: 0,
        scrollY: 0,
        logging: false,
      });

      const pngUrl = canvas.toDataURL('image/png');

      // 1. Direct File Download as PNG
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // 2. Direct Share (Simultaneous) if supported
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        try {
          const file = new File([blob], filename, { type: 'image/png' });
          const shareData = {
            title: `Expense Receipt ${bill.receiptId}`,
            text: `Expense Receipt ${bill.receiptId} • Total: ₹${Number(bill.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} (${bill.expenseType}) - Paid by ${bill.paidByMemberName}`,
          };
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              ...shareData,
              files: [file],
            });
          } else if (navigator.share) {
            await navigator.share(shareData);
          }
        } catch (shareErr) {
          if (shareErr.name !== 'AbortError') {
            console.warn('[Receipt] Share sheet dismissed:', shareErr);
          }
        }
      }, 'image/png');
    } catch (err) {
      console.error('[Receipt] Failed to export thermal PNG:', err);
    } finally {
      setExportingBill(null);
      setExportingPng(false);
    }
  };

  const handleDownloadAndShareReceipt = downloadReceiptAsPng;

  // Consolidated Member-Scoped PDF Export (Strictly single format matching Bill Expense report Sample.pdf)
  const handleGenerateConsolidatedReport = async () => {
    if (matchingReportBills.length === 0) return;
    setExportingReport(true);
    setReportProgress({ current: matchingReportBills.length, total: matchingReportBills.length });

    try {
      const doc = generateConsolidateBillReportPdf({
        bills: matchingReportBills,
        currentMember: resolvedCurrentMember,
        startDateStr: exportStartDate,
        endDateStr: exportEndDate,
        members: activeRosterMembers,
      });

      const filename = `Consolidate_Bill_Report_${exportStartDate || 'Start'}_to_${exportEndDate || 'End'}.pdf`;

      // 1. Direct File Download
      doc.save(filename);

      // 2. Native Share
      try {
        const pdfBlob = doc.output('blob');
        const pdfFile = new File([pdfBlob], filename, { type: 'application/pdf' });
        const shareData = {
          title: `Consolidate Bill Report (${reportDateRangeLabel})`,
          text: `Consolidate Bill Report (${reportDateRangeLabel}) • Total: ₹${Number(reportTotalSum).toLocaleString('en-IN', { minimumFractionDigits: 2 })} (${matchingReportBills.length} receipts) - Paid by ${resolvedCurrentMember?.name}${resolvedCurrentMember?.code ? ` (${resolvedCurrentMember.code})` : ''}`,
        };
        if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
          await navigator.share({ ...shareData, files: [pdfFile] });
        } else if (navigator.share) {
          await navigator.share(shareData);
        }
      } catch (shareErr) {
        if (shareErr.name !== 'AbortError') {
          console.warn('[ConsolidatedExport] Share sheet dismissed:', shareErr);
        }
      }

      setIsExportModalOpen(false);
    } catch (err) {
      console.error('[ConsolidatedExport] Failed to generate consolidated report:', err);
    } finally {
      setExportingReport(false);
    }
  };

  // Delete Handler with prompt (Strictly creator only)
  const [billToDelete, setBillToDelete] = useState(null);
  const handleConfirmDelete = async () => {
    if (!billToDelete || !onDeleteBill) return;
    if (!isCreator(billToDelete)) {
      setBillToDelete(null);
      return;
    }
    await onDeleteBill(billToDelete.id);
    setBillToDelete(null);
  };

  return (
    <div className="relative pb-6 sm:pb-8 px-4 pt-3 space-y-4">
      {/* Hidden Offscreen Thermal Receipt for High-Resolution PNG Capture */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '360px',
          zIndex: -9999,
          opacity: 0,
          pointerEvents: 'none',
        }}
        aria-hidden="true"
      >
        {exportingBill && (
          <div
            ref={offscreenReceiptRef}
            style={{ width: '360px', boxSizing: 'border-box' }}
          >
            <ThermalReceipt bill={exportingBill} />
          </div>
        )}
      </div>

      {/* 1. Monthly Expense Section Header & Metric Cards */}
      <div className="p-5 sm:p-6 rounded-[24px] bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] shadow-[0_4px_16px_rgba(11,30,56,0.04)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_8px_24px_rgba(0,0,0,0.55)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E2E8F0] dark:border-[rgba(148,184,232,0.1)]">
          <div>
            <span className="micro-label text-[#475569] dark:text-[#94A3B8] block">
              EXPENSE LEDGER &bull; LIFO FEED
            </span>
            <h2 className="font-display heading-title text-[28px] sm:text-[32px] font-semibold tracking-[-0.03em] text-[#0F172A] dark:text-[#F8FAFC] leading-tight mt-0.5">
              Monthly Expense
            </h2>
            <p className="text-[13px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
              Personal out-of-pocket expense ledger &bull; Creator-scoped history
            </p>
          </div>

          {/* Desktop/Tablet Docked Action Bar: Responsive FAB & Consolidated Export */}
          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            {/* Consolidated Report Export Button (Opens Date Range Selector Modal) */}
            {userBills.length > 0 && (
              <button
                type="button"
                onClick={handleOpenExportModal}
                disabled={exportingReport}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EBF1F8] dark:bg-[#16243B] hover:bg-[#DCE6F2] dark:hover:bg-[#1B2B44] text-[#0B1E38] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] shadow-[0_2px_4px_rgba(11,30,56,0.06)] dark:shadow-[0_2px_4px_rgba(0,0,0,0.4)] text-xs font-semibold transition-all cursor-pointer active-scale"
                title="Prepare and Export Consolidated Expense Report with Date Range"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{exportingReport ? 'Exporting...' : 'Export Report'}</span>
              </button>
            )}

            {/* Desktop Docked "New Bill" Button */}
            <button
              type="button"
              onClick={handleOpenNewBill}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0B1E38] hover:bg-[#102A4C] text-white border-t border-white/20 shadow-[0_3px_8px_rgba(11,30,56,0.25)] dark:bg-[#F1F5F9] dark:hover:bg-white dark:text-[#0B1E38] dark:border-t dark:border-white dark:shadow-[0_3px_12px_rgba(241,245,249,0.3)] text-xs font-bold active-scale transition-all cursor-pointer select-none"
              title="Create Expense Bill"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New Bill</span>
            </button>
          </div>
        </div>

        {/* 2. Consistent Filter UI Pattern (Search on left, Month Tabs on right) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search receipts by ID, particular, or expense type..."
              className="w-full h-10 pl-9 pr-9 text-xs bg-[#F5F7FA] dark:bg-[#080E1A] rounded-full border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] text-[#0F172A] dark:text-[#F8FAFC] placeholder-[#475569] dark:placeholder-[#94A3B8] focus:outline-none focus:bg-white dark:focus:bg-[#111C2E] focus:border-[#0B1E38] dark:focus:border-[#60A5FA] focus:ring-1 focus:ring-[#0B1E38]/20 shadow-2xs transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] p-0.5 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Month Filter Pills: Deep Navy & Ice-Slate Tabs */}
          <div className="flex items-center gap-1 bg-[#EBF1F8] dark:bg-[#080E1A] p-1 rounded-full border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] overflow-x-auto scrollbar-none shadow-[inset_0_1px_3px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]">
            <button
              type="button"
              onClick={() => setSelectedMonth('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedMonth === 'all'
                  ? 'bg-[#0B1E38] text-white border-t border-white/20 shadow-[0_2px_6px_rgba(11,30,56,0.25)] dark:bg-[#F1F5F9] dark:text-[#0B1E38] dark:shadow-[0_2px_6px_rgba(241,245,249,0.25)]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
              }`}
            >
              All History
            </button>
            {distinctMonths.map(ym => (
              <button
                key={ym}
                type="button"
                onClick={() => setSelectedMonth(ym)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  selectedMonth === ym
                    ? 'bg-[#0B1E38] text-white dark:bg-[#F1F5F9] dark:text-[#0B1E38] shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
              >
                {formatMonthTitle(ym)}
              </button>
            ))}
          </div>
        </div>

        {/* 3. Summary Bento Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
          <div className="p-4 sm:p-5 rounded-[20px] bg-[#F5F7FA] dark:bg-[#16243B] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.12)] dark:border-t-[rgba(148,184,232,0.2)] space-y-1.5 shadow-[0_2px_8px_rgba(11,30,56,0.03)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.04)]">
            <span className="micro-label text-[#475569] dark:text-[#94A3B8] block">
              TOTAL EXPENSE AMOUNT
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-[24px] sm:text-[26px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] tracking-[-0.02em] tabular-nums">
                ₹{monthlyMetrics.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#64748B]">INR</span>
            </div>
            <span className="text-[11px] text-[#475569] dark:text-[#64748B] block">
              Active ledger total
            </span>
          </div>

          <div className="p-4 sm:p-5 rounded-[20px] bg-[#F5F7FA] dark:bg-[#16243B] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.12)] dark:border-t-[rgba(148,184,232,0.2)] space-y-1.5 shadow-[0_2px_8px_rgba(11,30,56,0.03)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.04)]">
            <span className="micro-label text-[#475569] dark:text-[#94A3B8] block">
              TOTAL RECEIPTS
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-[24px] sm:text-[26px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] tracking-[-0.02em] tabular-nums">
                {monthlyMetrics.count}
              </span>
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#64748B]">recorded</span>
            </div>
            <span className="text-[11px] text-[#475569] dark:text-[#64748B] block">
              Receipt entries logged
            </span>
          </div>

          <div className="p-4 sm:p-5 rounded-[20px] bg-[#F5F7FA] dark:bg-[#16243B] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.12)] dark:border-t-[rgba(148,184,232,0.2)] space-y-1.5 shadow-[0_2px_8px_rgba(11,30,56,0.03)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.04)]">
            <span className="micro-label text-[#475569] dark:text-[#94A3B8] block">
              AVERAGE SPENT
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-[24px] sm:text-[26px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] tracking-[-0.02em] tabular-nums">
                ₹{monthlyMetrics.avg.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-[11px] font-medium text-[#475569] dark:text-[#64748B]">avg / receipt</span>
            </div>
            <span className="text-[11px] text-[#475569] dark:text-[#64748B] block">
              Normalized expense
            </span>
          </div>
        </div>
      </div>

      {/* 4. LIFO History Cards Feed */}
      {displayedBills.length === 0 ? (
        <div className="p-8 sm:p-12 text-center rounded-[20px] bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] shadow-[0_4px_16px_rgba(11,30,56,0.04)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_6px_20px_rgba(0,0,0,0.5)] space-y-3">
          <div className="w-14 h-14 rounded-full bg-[#EBF1F8] dark:bg-[#16243B] text-[#0B1E38] dark:text-[#F8FAFC] flex items-center justify-center mx-auto border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] shadow-xs">
            <Receipt className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              No Expense Receipts Found
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] max-w-sm mx-auto mt-1 leading-relaxed">
              {searchQuery
                ? `No receipts matched "${searchQuery}". Clear your search or change the month filter.`
                : 'You have not recorded any expenses for this period. Tap the "New Bill" button below to log your first expense!'}
            </p>
          </div>
          {!searchQuery && (
            <button
              type="button"
              onClick={handleOpenNewBill}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0B1E38] hover:bg-[#102A4C] text-white border-t border-white/20 shadow-[0_3px_8px_rgba(11,30,56,0.25)] dark:bg-[#F1F5F9] dark:hover:bg-white dark:text-[#0B1E38] dark:border-t dark:border-white dark:shadow-[0_3px_12px_rgba(241,245,249,0.3)] text-xs font-bold active-scale transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Record First Expense</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {displayedBills.map((bill) => {
            const isExpanded = expandedBillIds.has(bill.id);
            const userIsCreator = isCreator(bill);

            return (
              <div
                key={bill.id}
                className="rounded-[20px] bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] shadow-[0_4px_16px_rgba(11,30,56,0.04)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] hover:border-[#CBD5E1] dark:hover:border-[rgba(148,184,232,0.3)] transition-all p-5 space-y-3.5"
              >
                {/* Top Row: Primary Heading = Receipt No. + Expense Date & Total Amount */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[rgba(148,184,232,0.1)]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Primary Heading: Receipt No. */}
                      <h3 className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                        {bill.receiptId || '#00001'}
                      </h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EBF1F8] dark:bg-[#16243B] text-[#0B1E38] dark:text-[#94A3B8] text-[11px] font-medium border border-[#DCE6F2] dark:border-[rgba(148,184,232,0.14)]">
                        {bill.expenseType || 'General Expense'}
                      </span>
                    </div>

                    {/* Member Name in Small Text Size */}
                    <p className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                      Paid by{' '}
                      <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {bill.paidByMemberName || resolvedCurrentMember?.name}
                      </span>
                      {(bill.paidByMemberCode || resolvedCurrentMember?.code) ? ` (${bill.paidByMemberCode || resolvedCurrentMember?.code})` : ''}
                    </p>
                  </div>

                  {/* Expense Date and Total Amount */}
                  <div className="text-right shrink-0">
                    <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] flex items-center justify-end gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatBillDisplayDate(bill.billDateTime)}
                    </span>
                    <span className="font-display heading-title text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight block mt-0.5 tabular-nums">
                      ₹{Number(bill.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* Particulars / Line Items Summary */}
                <div className="rounded-[16px] bg-[#F5F7FA] dark:bg-[#16243B] p-3.5 border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.12)] shadow-[0_1px_3px_rgba(0,0,0,0.02)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.04)]">
                  <div
                    onClick={() => toggleExpand(bill.id)}
                    className="flex items-center justify-between cursor-pointer select-none"
                  >
                    <div className="min-w-0 flex-1 pr-3">
                      <span className="micro-label text-[#475569] dark:text-[#94A3B8] block">
                        Particulars Summary
                      </span>
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate mt-0.5">
                        {(bill.lineItems || []).map(it => it.particular).filter(Boolean).join(', ') || 'No line items recorded'}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="text-xs font-semibold text-[#0B1E38] dark:text-[#60A5FA] hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>{isExpanded ? 'Hide' : `View (${bill.lineItems?.length || 0})`}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Expandable itemized table */}
                  {isExpanded && (
                    <div className="mt-3 pt-3 border-t border-[#E2E8F0] dark:border-[rgba(148,184,232,0.1)] animate-fadeIn">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="text-[#475569] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-[rgba(148,184,232,0.1)]">
                            <th className="text-left font-semibold py-1.5 w-12">S.No</th>
                            <th className="text-left font-semibold py-1.5">Particular</th>
                            <th className="text-right font-semibold py-1.5 w-24">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] dark:divide-[rgba(148,184,232,0.08)]">
                          {(bill.lineItems || []).map((item, idx) => (
                            <tr key={item.id || idx} className="text-[#0F172A] dark:text-[#F8FAFC]">
                              <td className="py-1.5 font-medium text-[#475569] dark:text-[#94A3B8] tabular-nums">
                                #{item.sNo || idx + 1}
                              </td>
                              <td className="py-1.5 font-medium">{item.particular}</td>
                              <td className="py-1.5 font-bold text-right text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                                ₹{Number(item.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                            </tr>
                          ))}
                          <tr className="border-t border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] font-bold">
                            <td colSpan={2} className="pt-2 text-right text-[#475569] dark:text-[#94A3B8]">
                              Total:
                            </td>
                            <td className="pt-2 text-right text-sm text-[#0F172A] dark:text-[#F8FAFC] font-bold tabular-nums">
                              ₹{Number(bill.totalAmount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* 5. Action Buttons */}
                <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#E2E8F0] dark:border-[rgba(148,184,232,0.1)] flex-wrap">
                  {/* Delete Button */}
                  {userIsCreator && (
                    <button
                      type="button"
                      onClick={() => setBillToDelete(bill)}
                      className="p-2 rounded-full text-red-500 hover:bg-red-500/10 border border-red-500/20 transition-colors cursor-pointer"
                      title="Delete Receipt"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  {/* View Receipt */}
                  <button
                    type="button"
                    onClick={() => setPreviewBill(bill)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EBF1F8] dark:bg-[#16243B] hover:bg-[#DCE6F2] dark:hover:bg-[#1B2B44] text-[#0B1E38] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] dark:border-t-[rgba(148,184,232,0.25)] text-xs font-semibold transition-all cursor-pointer shadow-2xs"
                    title="View Receipt Preview"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>View Receipt</span>
                  </button>

                  {/* Download Receipt */}
                  {userIsCreator && (
                    <button
                      type="button"
                      onClick={() => downloadReceiptAsPng(bill)}
                      disabled={exportingPng}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B1E38] hover:bg-[#102A4C] text-white border-t border-white/20 shadow-[0_2px_8px_rgba(11,30,56,0.25)] dark:bg-[#F1F5F9] dark:hover:bg-white dark:text-[#0B1E38] dark:border-t dark:border-white dark:shadow-[0_2px_8px_rgba(241,245,249,0.3)] text-xs font-bold active-scale transition-all cursor-pointer"
                      title="Download Expense Receipt PNG"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Receipt</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Mobile Floating Action Button (FAB) "New Bill" */}
      <div className="sm:hidden fixed bottom-20 right-4 z-20">
        <button
          type="button"
          onClick={handleOpenNewBill}
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-[#0B1E38] hover:bg-[#102A4C] text-white border-t border-white/20 shadow-[0_4px_16px_rgba(11,30,56,0.35)] dark:bg-[#F1F5F9] dark:hover:bg-white dark:text-[#0B1E38] dark:border-t dark:border-white dark:shadow-[0_4px_16px_rgba(241,245,249,0.35)] text-xs font-bold active:scale-95 transition-all cursor-pointer select-none"
          title="Create Expense Bill"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New Bill</span>
        </button>
      </div>

      {/* 6. "EXPENSE BILL" FORM MODAL */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Expense Bill"
        subtitle="Record an out-of-pocket expense"
        className="max-w-lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{formError}</span>
            </div>
          )}

          {/* Bill Date & Time */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#0B1E38] dark:text-[#60A5FA]" />
                <span>Bill Date &amp; Time</span>
              </span>
              <span className="text-[10px] text-[#475569] dark:text-[#94A3B8] font-normal">
                (Past dates permitted)
              </span>
            </label>
            <input
              type="datetime-local"
              required
              value={billDateTime}
              onChange={(e) => setBillDateTime(e.target.value)}
              className="w-full h-10 px-3.5 text-xs bg-[#F5F7FA] dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] rounded-[14px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] outline-none focus:border-[#0B1E38] dark:focus:border-[#60A5FA] focus:ring-1 focus:ring-[#0B1E38]/20 dark:focus:ring-[#60A5FA]/30 transition-all tabular-nums"
            />
          </div>

          {/* Paid By - RESTRICTED & AUTO-BOUND TO CURRENT LOGGED-IN USER */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#0B1E38] dark:text-[#60A5FA]" />
              <span>Paid By</span>
            </label>
            <div className="w-full h-10 px-3.5 flex items-center justify-between text-xs bg-[#F5F7FA] dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] rounded-[14px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
              <span className="font-bold">
                {resolvedCurrentMember?.name || 'Member'} {resolvedCurrentMember?.code ? `(${resolvedCurrentMember.code})` : ''}
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#EBF1F8] dark:bg-[#16243B] text-[#0B1E38] dark:text-[#F8FAFC] border border-[#DCE6F2] dark:border-[rgba(148,184,232,0.2)]">
                Logged In User
              </span>
            </div>
          </div>

          {/* Expense Type - STRICTLY CLEAN TEXT INPUT */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-[#0B1E38] dark:text-[#60A5FA]" />
              <span>Expense Type</span>
            </label>
            <input
              type="text"
              required
              value={expenseType}
              onChange={(e) => setExpenseType(e.target.value)}
              placeholder="Enter expense type (e.g. Vegetables, Grocery, Gas Refill)"
              className="w-full h-10 px-3.5 text-xs bg-[#F5F7FA] dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] rounded-[14px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] outline-none focus:border-[#0B1E38] dark:focus:border-[#60A5FA] focus:ring-1 focus:ring-[#0B1E38]/20 dark:focus:ring-[#60A5FA]/30 transition-all placeholder-[#475569] dark:placeholder-[#94A3B8]"
            />
          </div>

          {/* Line Items Table with Structured Cell Borders and Clear Alignment */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Line Items (Particulars &amp; Amounts)
              </label>
              <button
                type="button"
                onClick={handleAddLineItem}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B1E38] dark:text-[#60A5FA] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </button>
            </div>

            <div className="rounded-[14px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] overflow-hidden bg-[#F5F7FA] dark:bg-[#111C2E]">
              <div className="overflow-x-auto max-h-56 overflow-y-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#EBF1F8] dark:bg-[#16243B] text-[11px] font-bold text-[#475569] dark:text-[#94A3B8] border-b border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
                      <th className="py-2 px-2.5 text-center w-12 border-r border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">S.No</th>
                      <th className="py-2 px-3 text-left border-r border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">Particular</th>
                      <th className="py-2 px-3 text-right w-32 border-r border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">Amount (₹)</th>
                      <th className="py-2 px-2 text-center w-10">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[rgba(148,184,232,0.08)]">
                    {lineItems.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors">
                        <td className="py-1.5 px-2 text-center font-bold text-[#475569] dark:text-[#94A3B8] border-r border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
                          #{item.sNo}
                        </td>
                        <td className="py-1 px-2 border-r border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
                          <input
                            type="text"
                            required
                            value={item.particular}
                            onChange={(e) => handleLineItemChange(idx, 'particular', e.target.value)}
                            placeholder="Particular description"
                            className="w-full h-8 px-2.5 text-xs bg-white dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] rounded-lg border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] outline-none focus:border-[#0B1E38] dark:focus:border-[#60A5FA] focus:ring-1 focus:ring-[#0B1E38]/20"
                          />
                        </td>
                        <td className="py-1 px-2 border-r border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            required
                            value={item.amount}
                            onChange={(e) => handleLineItemChange(idx, 'amount', e.target.value)}
                            placeholder="0.00"
                            className="w-full h-8 px-2.5 text-xs text-right bg-white dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] font-bold rounded-lg border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] outline-none focus:border-[#0B1E38] dark:focus:border-[#60A5FA] focus:ring-1 focus:ring-[#0B1E38]/20 tabular-nums"
                          />
                        </td>
                        <td className="py-1 px-1 text-center">
                          {lineItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveLineItem(idx)}
                              className="p-1 rounded-lg text-[#475569] dark:text-[#94A3B8] hover:text-[#DC2626] hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors"
                              title="Remove item"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[#EBF1F8] dark:bg-[#16243B] border-t border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
                      <td colSpan={2} className="py-2.5 px-3 text-right text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] border-r border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
                        Auto Calculated Sum:
                      </td>
                      <td className="py-2.5 px-3 text-right text-sm font-black text-[#0F172A] dark:text-[#F8FAFC] border-r border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] tabular-nums">
                        ₹{calculatedGrandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={submitting}
            >
              Save &amp; Generate Receipt
            </Button>
          </div>
        </form>
      </Modal>

      {/* 7. EXPENSE RECEIPT MODAL VIEW */}
      <Modal
        isOpen={Boolean(previewBill)}
        onClose={() => setPreviewBill(null)}
        title="Expense Receipt"
        subtitle={`Receipt ${previewBill?.receiptId || ''} • Expense Receipt`}
        className="max-w-md"
      >
        {previewBill && (
          <div className="space-y-4">
            {/* Authentic Thermal Receipt Paper Layout */}
            <div className="flex justify-center p-2.5 sm:p-4 bg-[#F5F7FA] dark:bg-[#080E1A] rounded-[16px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] overflow-hidden">
              <div className="w-full flex justify-center">
                <ThermalReceipt bill={previewBill} />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-1">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setPreviewBill(null)}
              >
                Close
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                icon={Download}
                loading={exportingPng}
                onClick={() => downloadReceiptAsPng(previewBill)}
              >
                Download PNG
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* 8. Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(billToDelete)}
        onClose={() => setBillToDelete(null)}
        title="Delete Expense Receipt"
        subtitle="Are you sure you want to delete this receipt?"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-[14px] bg-[#F5F7FA] dark:bg-[#16243B] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] text-xs space-y-1.5">
            <p className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Are you sure you want to delete this receipt?
            </p>
            <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
              This will permanently delete receipt <strong className="text-[#0F172A] dark:text-[#F8FAFC]">{billToDelete?.receiptId}</strong> (₹{Number(billToDelete?.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) for <em>{billToDelete?.expenseType}</em> from your expense history. This action cannot be undone.
            </p>
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={() => setBillToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleConfirmDelete}>
              Delete Receipt
            </Button>
          </div>
        </div>
      </Modal>

      {/* 9. DATE RANGE SELECTOR & CONSOLIDATE BILL REPORT MODAL */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => {
          if (!exportingReport) setIsExportModalOpen(false);
        }}
        title="Consolidate Bill Report"
        subtitle="Preview & export initiator-scoped report matching sample PDF format"
        className="max-w-2xl"
      >
        <div className="space-y-4">
          {/* Quick Preset Buttons */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Quick Range Presets
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { id: 'this_month', label: 'This Month' },
                { id: 'last_month', label: 'Last Month' },
                { id: 'last_2_months', label: 'Last 2 Months' },
                { id: 'last_30_days', label: 'Last 30 Days' },
                { id: 'all', label: 'All History' },
              ].map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleQuickRange(preset.id)}
                  disabled={exportingReport}
                  className={`px-2 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer whitespace-nowrap text-center ${
                    activeRangePreset === preset.id
                      ? 'bg-[#0B1E38] text-white border-white/20 shadow-[0_2px_6px_rgba(11,30,56,0.25)] dark:bg-[#F1F5F9] dark:text-[#0B1E38] dark:shadow-[0_2px_6px_rgba(241,245,249,0.25)]'
                      : 'bg-[#EBF1F8] dark:bg-[#16243B] text-[#475569] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] hover:bg-[#DCE6F2] dark:hover:bg-[#1B2B44]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date Range Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#475569] dark:text-[#94A3B8] flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#0B1E38] dark:text-[#60A5FA]" />
                <span>Start Date</span>
              </label>
              <input
                type="date"
                value={exportStartDate}
                onChange={(e) => {
                  setExportStartDate(e.target.value);
                  setActiveRangePreset('custom');
                }}
                disabled={exportingReport}
                className="w-full h-10 px-3 text-xs bg-[#F5F7FA] dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] rounded-[14px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] outline-none focus:border-[#0B1E38] dark:focus:border-[#60A5FA] tabular-nums"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#475569] dark:text-[#94A3B8] flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#0B1E38] dark:text-[#60A5FA]" />
                <span>End Date</span>
              </label>
              <input
                type="date"
                value={exportEndDate}
                onChange={(e) => {
                  setExportEndDate(e.target.value);
                  setActiveRangePreset('custom');
                }}
                disabled={exportingReport}
                className="w-full h-10 px-3 text-xs bg-[#F5F7FA] dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] rounded-[14px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] outline-none focus:border-[#0B1E38] dark:focus:border-[#60A5FA] tabular-nums"
              />
            </div>
          </div>

          {/* Exact On-Screen Report UI Preview matching Bill Expense report Sample.pdf */}
          <div className="max-h-[420px] overflow-y-auto pr-1 rounded-[16px] bg-[#F5F7FA] dark:bg-[#080E1A] p-2 sm:p-3 border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)]">
            <ConsolidateBillReportPreview model={reportViewModel} />
          </div>

          {/* Export Progress Bar */}
          {exportingReport && (
            <div className="p-3 rounded-[14px] bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-xs space-y-2">
              <div className="flex items-center justify-between font-bold text-[#111214] dark:text-[#F5F5F7]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#111214] dark:bg-white animate-ping" />
                  <span>Generating Consolidate Bill Report PDF...</span>
                </span>
                <span className="tabular-nums">
                  {reportProgress.current} / {reportProgress.total}
                </span>
              </div>
              <div className="w-full bg-black/10 dark:bg-white/10 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#111214] dark:bg-white h-full transition-all duration-200"
                  style={{
                    width: `${reportProgress.total > 0 ? (reportProgress.current / reportProgress.total) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-black/[0.07] dark:border-white/[0.08]">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={exportingReport}
              onClick={() => setIsExportModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              icon={Download}
              loading={exportingReport}
              disabled={matchingReportBills.length === 0 || exportingReport}
              onClick={handleGenerateConsolidatedReport}
            >
              {exportingReport ? 'Generating Report...' : `Export PDF (${matchingReportBills.length})`}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
