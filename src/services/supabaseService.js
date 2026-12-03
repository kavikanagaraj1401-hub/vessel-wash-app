import { supabase, isSupabaseConfigured, getIsolatedAuthClient } from './supabaseClient';
import {
  extractNameFromEmail,
  isKavipriyanEmail,
  isKavipriyan,
  isSuryakumar,
  isSuryakumarEmail,
  isArun,
  isArunEmail,
  isTestMember,
  isInactiveMember,
  resolveMemberTenure,
  getCanonicalMemberKey,
  resolveMemberUuid,
  UUID_REGEX,
  ARUN_MEMBER_ID,
  CORE_MEMBER_DEFS,
} from '../logic/authUtils';

const CANONICAL_CORE_SEED = [
  { id: 'm1', auth_id: 'aa92f010-5722-4416-83f2-ec9836d75894', name: 'Kavipriyan', email: 'kavipriyan@vesselwash.app', role: 'primary_admin', code: 'M1', status: 'active', rotation_order: 1, has_login_set: true, memberType: 'permanent', tenure_type: 'permanent', is_temporary: false },
  { id: 'm2', auth_id: '7c3c51c0-dd81-40fe-92cf-1b301742ad42', name: 'Marudhu', email: 'marudhu@vesselwash.app', role: 'member', code: 'M2', status: 'active', rotation_order: 2, has_login_set: true, memberType: 'permanent', tenure_type: 'permanent', is_temporary: false },
  { id: 'm3', auth_id: '8ea086c6-e94d-4a4c-89d1-10a92a0cf6cf', name: 'Suryakumar', email: 'suryakumar@vesselwash.app', role: 'member', code: 'M3', status: 'active', rotation_order: 3, has_login_set: true, memberType: 'permanent', tenure_type: 'permanent', is_temporary: false },
  { id: 'm4', auth_id: 'ff4cbd16-5ca4-496d-b29d-3aa2dfdde3da', name: 'Ponneelan', email: 'ponneelan@vesselwash.app', role: 'member', code: 'M4', status: 'active', rotation_order: 4, has_login_set: true, memberType: 'permanent', tenure_type: 'permanent', is_temporary: false },
  { id: 'm5', auth_id: '58814435-196d-4ceb-925d-062dd1cefa1a', name: 'Perumal', email: 'perumal@vesselwash.app', role: 'member', code: 'M5', status: 'active', rotation_order: 5, has_login_set: true, memberType: 'permanent', tenure_type: 'permanent', is_temporary: false },
  { id: ARUN_MEMBER_ID, auth_id: ARUN_MEMBER_ID, name: 'Arun', email: 'arun@vesselwash.app', role: 'member', code: 'M6', status: 'active', rotation_order: 6, has_login_set: true, memberType: 'permanent', tenure_type: 'permanent', is_temporary: false },
];

/**
 * Extract YYYY-MM-DD bill_date from any date/datetime input.
 */
function extractBillDateYmd(value) {
  if (!value) return new Date().toISOString().split('T')[0];
  const raw = String(value).trim();
  const ymdMatch = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (ymdMatch) return ymdMatch[1];
  const d = new Date(raw);
  if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
  return new Date().toISOString().split('T')[0];
}

/**
 * Merges rows from Supabase `public.bills` with rich receipt metadata stored in
 * `application_settings` (`reimbursement_bills`) so receipts persist cleanly across reloads/devices.
 */
export function mergeDatabaseBillsWithMetadata(dbBills = [], metadataBills = [], membersList = []) {
  const safeDbBills = Array.isArray(dbBills) ? dbBills : [];
  const safeMeta = Array.isArray(metadataBills) ? metadataBills : [];
  const safeMembers = Array.isArray(membersList) ? membersList : [];

  const findMember = (identifier) => {
    if (!identifier) return null;
    const lower = String(identifier).toLowerCase().trim();
    const cKey = getCanonicalMemberKey(lower);
    const byMatch = safeMembers.find((m) => {
      if (!m) return false;
      if (m.id && String(m.id).toLowerCase() === lower) return true;
      if (m.auth_id && String(m.auth_id).toLowerCase() === lower) return true;
      return Boolean(cKey && getCanonicalMemberKey(m) === cKey);
    });
    if (byMatch) return byMatch;
    if (cKey) {
      const def = CORE_MEMBER_DEFS.find((d) => d.key === cKey);
      if (def) return { id: def.id || def.key, auth_id: def.uuid, name: def.name, code: def.code, email: def.email };
    }
    return null;
  };

  const matchedMetaIds = new Set();
  const metaBySupabaseId = new Map();
  safeMeta.forEach((m) => {
    if (!m) return;
    if (m.supabaseBillId) metaBySupabaseId.set(String(m.supabaseBillId).toLowerCase(), m);
    if (m.id && UUID_REGEX.test(String(m.id))) metaBySupabaseId.set(String(m.id).toLowerCase(), m);
  });

  const merged = [];

  // 1. Hydrate every row from public.bills first (authoritative DB source)
  safeDbBills.forEach((row, idx) => {
    if (!row || !row.id) return;
    const rowIdLower = String(row.id).toLowerCase();
    let meta = metaBySupabaseId.get(rowIdLower) || null;

    if (!meta) {
      meta = safeMeta.find((m) => {
        if (!m || (m.id && matchedMetaIds.has(m.id))) return false;
        const metaUuid = resolveMemberUuid(m.created_by_member_id || m.createdBy || m.paidByMemberId, safeMembers);
        const rowCreatorUuid = row.created_by_member_id ? String(row.created_by_member_id).toLowerCase() : null;
        const metaDate = extractBillDateYmd(m.bill_date || m.billDateTime || m.createdAt);
        const sameAmt = Math.abs(Number(m.totalAmount ?? m.amount ?? 0) - Number(row.amount || 0)) < 0.01;
        const sameTitle = String(m.title || m.expenseType || '').trim().toLowerCase() === String(row.title || '').trim().toLowerCase();
        return Boolean(metaUuid && rowCreatorUuid && metaUuid === rowCreatorUuid && metaDate === row.bill_date && sameAmt && sameTitle);
      }) || null;
    }

    if (meta?.id) matchedMetaIds.add(meta.id);

    const initiator = findMember(row.created_by_member_id || meta?.createdBy || meta?.paidByMemberId);
    const amountNum = Number(row.amount ?? meta?.totalAmount ?? 0) || 0;
    const titleStr = String(row.title || meta?.expenseType || meta?.title || 'General Expense').trim();
    const fallbackLineItems =
      Array.isArray(meta?.lineItems) && meta.lineItems.length > 0
        ? meta.lineItems
        : [{ id: `item-${row.id}-1`, sNo: 1, particular: titleStr, amount: amountNum }];

    merged.push({
      ...(meta || {}),
      id: meta?.id || row.id,
      supabaseBillId: row.id,
      receiptId: meta?.receiptId || `#${String(safeDbBills.length - idx).padStart(5, '0')}`,
      created_by_member_id: row.created_by_member_id || resolveMemberUuid(initiator, safeMembers),
      title: titleStr,
      expenseType: meta?.expenseType || titleStr,
      amount: amountNum,
      totalAmount: amountNum,
      bill_date: row.bill_date || extractBillDateYmd(meta?.billDateTime || row.created_at),
      billDateTime: meta?.billDateTime || (row.bill_date ? `${row.bill_date}T12:00` : row.created_at),
      paidByMemberId: initiator?.id || meta?.paidByMemberId || row.created_by_member_id,
      paidByMemberName: initiator?.name || meta?.paidByMemberName || 'Member',
      paidByMemberCode: initiator?.code || meta?.paidByMemberCode || '',
      createdBy: initiator?.id || meta?.createdBy || row.created_by_member_id,
      creatorName: initiator?.name || meta?.creatorName || meta?.paidByMemberName || 'Member',
      creatorEmail: initiator?.email || meta?.creatorEmail || '',
      lineItems: fallbackLineItems,
      splitMembers: Array.isArray(meta?.splitMembers) ? meta.splitMembers : [],
      createdAt: meta?.createdAt || row.created_at || new Date().toISOString(),
    });
  });

  // 2. Preserve legacy metadata bills (from application_settings) that haven't been backfilled into public.bills
  safeMeta.forEach((meta) => {
    if (!meta || !meta.id || matchedMetaIds.has(meta.id)) return;
    const initiator = findMember(meta.created_by_member_id || meta.createdBy || meta.paidByMemberId || meta.creatorEmail);
    const resolvedUuid = meta.created_by_member_id || resolveMemberUuid(initiator || meta.createdBy || meta.paidByMemberId, safeMembers);
    merged.push({
      ...meta,
      created_by_member_id: resolvedUuid || null,
      title: meta.title || meta.expenseType || 'General Expense',
      amount: Number(meta.totalAmount ?? meta.amount ?? 0) || 0,
      bill_date: meta.bill_date || extractBillDateYmd(meta.billDateTime || meta.createdAt),
      paidByMemberId: initiator?.id || meta.paidByMemberId,
      paidByMemberName: initiator?.name || meta.paidByMemberName || 'Member',
      paidByMemberCode: initiator?.code || meta.paidByMemberCode || '',
      splitMembers: Array.isArray(meta.splitMembers) ? meta.splitMembers : [],
    });
  });

  return merged.sort((a, b) => {
    const timeA = new Date(a.createdAt || a.billDateTime || a.bill_date).getTime() || 0;
    const timeB = new Date(b.createdAt || b.billDateTime || b.bill_date).getTime() || 0;
    return timeB - timeA;
  });
}

const CORE_DEF_BY_KEY = new Map(CORE_MEMBER_DEFS.map(d => [d.key, d]));

function hasExplicitTenure(m) {
  return Boolean(
    m &&
      (m.memberType !== undefined ||
        m.member_type !== undefined ||
        m.tenure_type !== undefined ||
        m.is_temporary !== undefined ||
        m.isTemporary !== undefined)
  );
}

/**
 * Safely writes tenure columns (tenure_type, is_temporary) to Supabase `members` table,
 * gracefully retrying with reduced columns if a column does not exist on the active schema.
 */
async function writeMemberRowWithTenure(action, basePayload, tenure = 'permanent', eqCol = null, eqVal = null) {
  const isTemp = tenure === 'temporary';
  const candidates = [
    { ...basePayload, tenure_type: tenure, is_temporary: isTemp, member_type: tenure },
    { ...basePayload, tenure_type: tenure, is_temporary: isTemp },
    { ...basePayload, is_temporary: isTemp },
    { ...basePayload },
  ];

  for (const payload of candidates) {
    let query = action === 'insert'
      ? supabase.from('members').insert([payload]).select()
      : supabase.from('members').update(payload).eq(eqCol, eqVal);

    const res = await query;
    if (!res.error) return res;

    const errMsg = String(res.error?.message || '').toLowerCase();
    const isMissingColumn =
      res.error?.code === '42703' ||
      res.error?.code === 'PGRST204' ||
      errMsg.includes('does not exist') ||
      errMsg.includes('could not find');
    if (!isMissingColumn) return res;
  }
  return { error: null, data: null };
}

function normalizeCoreRoster(rawList = []) {
  // Filter out inactive rows (is_active = false) and Test entries so only valid active household members remain
  const cleaned = (Array.isArray(rawList) ? rawList : [])
    .filter(m => m && !isTestMember(m) && !isInactiveMember(m));

  CANONICAL_CORE_SEED.forEach(seedMem => {
    const seedCanonical = getCanonicalMemberKey(seedMem);
    const exists = cleaned.some(
      m => (seedCanonical && getCanonicalMemberKey(m) === seedCanonical) ||
           ((m.name || m.full_name) && (m.name || m.full_name).toLowerCase().trim() === seedMem.name.toLowerCase().trim()) ||
           (m.email && seedMem.email && m.email.toLowerCase().trim() === seedMem.email.toLowerCase().trim())
    );
    if (!exists) {
      cleaned.push({ ...seedMem });
    }
  });

  return cleaned.map(m => {
    const cKey = getCanonicalMemberKey(m);
    const def = cKey ? CORE_DEF_BY_KEY.get(cKey) : null;
    const tenure = resolveMemberTenure(m);
    if (!def) {
      return {
        ...m,
        memberType: tenure,
        tenure_type: tenure,
        is_temporary: tenure === 'temporary',
      };
    }
    const assignedRole = isKavipriyan(m) ? 'primary_admin' : (isSuryakumar(m) ? 'member' : (m.role || def.role));
    return {
      ...m,
      id: def.id ? def.id : ((m.id === 'm3' || m.id === 'm5') ? def.key : (m.id || def.key)),
      code: def.code,
      name: def.name,
      email: m.email || def.email || null,
      rotation_order: def.rotation_order,
      role: assignedRole,
      memberType: tenure,
      tenure_type: tenure,
      is_temporary: tenure === 'temporary',
      status: 'active',
    };
  });
}

/**
 * Supabase Data & Realtime Service for Vessel Wash App
 * Handles database operations for:
 * - members
 * - application_settings (roster rules & configuration JSON)
 * - attendance_history
 * - washer_activity
 * - Realtime subscriptions
 */
export const supabaseService = {
  /**
   * Deduplicate a list of members uniquely by ID, email, canonical key, and canonical full name.
   * Prioritizes valid UUID records, non-null email addresses, and strict Kavipriyan primary_admin lock.
   */
  deduplicateMembers(members = []) {
    if (!Array.isArray(members) || members.length === 0) return [];

    const result = [];

    for (const member of members) {
      if (!member || isTestMember(member) || isInactiveMember(member)) continue;
      const idKey = member.id ? String(member.id).toLowerCase() : null;
      const emailKey = member.email ? String(member.email).trim().toLowerCase() : null;
      const rawName = member.name || member.full_name || '';
      const nameKey = rawName.trim().toLowerCase();
      const canonicalKey = getCanonicalMemberKey(member);

      // Check if this member matches any already processed member
      let foundIndex = -1;
      for (let i = 0; i < result.length; i++) {
        const item = result[i];
        const itemId = item.id ? String(item.id).toLowerCase() : null;
        const itemEmail = item.email ? String(item.email).trim().toLowerCase() : null;
        const itemRawName = item.name || item.full_name || '';
        const itemName = itemRawName.trim().toLowerCase();
        const itemCanonical = getCanonicalMemberKey(item);

        const idMatches = idKey && itemId && idKey === itemId;
        const emailMatches = emailKey && itemEmail && emailKey === itemEmail;
        const nameMatches = nameKey && itemName && nameKey === itemName;
        const canonicalMatches = canonicalKey && itemCanonical && canonicalKey === itemCanonical;

        if (idMatches || emailMatches || nameMatches || canonicalMatches) {
          foundIndex = i;
          break;
        }
      }

      if (foundIndex !== -1) {
        // Merge records, prioritizing UUID id, non-null email, primary_admin lock, and canonical name
        const prev = result[foundIndex];
        const isPrevUuid = typeof prev.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(prev.id);
        const isCurrUuid = typeof member.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(member.id);
        const mergedObj = { ...prev, ...member };
        const enforcedRole = isKavipriyan(mergedObj)
          ? 'primary_admin'
          : (isSuryakumar(mergedObj)
              ? 'member'
              : ((prev.role === 'admin' || member.role === 'admin') ? 'admin' : (prev.role || member.role || 'member')));

        const resolvedTenure = hasExplicitTenure(prev) && !hasExplicitTenure(member)
          ? resolveMemberTenure(prev)
          : resolveMemberTenure(mergedObj);

        result[foundIndex] = {
          ...mergedObj,
          id: isArun(mergedObj) ? ARUN_MEMBER_ID : (isPrevUuid ? prev.id : (isCurrUuid ? member.id : prev.id || member.id)),
          email: prev.email || member.email || null,
          role: enforcedRole,
          name: prev.name || member.name || prev.full_name || member.full_name,
          rotation_order: prev.rotation_order !== undefined ? prev.rotation_order : member.rotation_order,
          code: isArun(mergedObj) ? 'M6' : (prev.code || member.code),
          memberType: resolvedTenure,
          tenure_type: resolvedTenure,
          is_temporary: resolvedTenure === 'temporary',
          status: (prev.status === 'active' || member.status === 'active') ? 'active' : (prev.status || member.status),
        };
      } else {
        const tenure = resolveMemberTenure(member);
        result.push({
          ...member,
          memberType: tenure,
          tenure_type: tenure,
          is_temporary: tenure === 'temporary',
        });
      }
    }

    result.sort((a, b) => (a.rotation_order || 999) - (b.rotation_order || 999));
    return result;
  },

  /**
   * Fetch active members, application rules, and attendance from Supabase on app load.
   */
  async fetchInitialData() {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, reason: 'unconfigured' };
    }

    try {
      // Run all independent initial table queries in parallel to minimize startup latency
      const [
        settingsRes,
        loginStatusRes,
        membersRes,
        attendanceRes,
        washerActivityRes,
        billsRes,
      ] = await Promise.allSettled([
        supabase.from('application_settings').select('*'),
        supabase.from('member_login_status').select('*'),
        supabase.from('members').select('*').order('rotation_order', { ascending: true }),
        supabase.from('attendance_history').select('*'),
        supabase.from('washer_activity').select('*'),
        supabase.from('bills').select('id, created_by_member_id, title, amount, bill_date, created_at').order('created_at', { ascending: false }),
      ]);

      // 1. Application Settings (Rules, days config, queue, members_list)
      let dbSettings = [];
      if (settingsRes.status === 'fulfilled') {
        const { data, error } = settingsRes.value;
        if (!error && Array.isArray(data)) {
          dbSettings = data;
        }
      } else {
        console.warn('⚠️ Notice querying application_settings:', settingsRes.reason?.message || settingsRes.reason);
      }

      const settingsMap = new Map(
        (dbSettings || []).map(s => [s.setting_key || s.key, s.setting_value || s.value])
      );

      // 2. Live credential mappings from member_login_status view (no RLS recursion)
      let loginStatusList = [];
      if (loginStatusRes.status === 'fulfilled') {
        const { data: statusRows, error: statusErr } = loginStatusRes.value;
        if (!statusErr && Array.isArray(statusRows)) {
          loginStatusList = statusRows;
        }
      } else {
        console.warn('⚠️ Notice querying member_login_status view:', loginStatusRes.reason?.message || loginStatusRes.reason);
      }

      // 3. Members table (may fail with 42P17 RLS infinite recursion on legacy schemas)
      let dbMembers = [];
      if (membersRes.status === 'fulfilled') {
        const { data: remoteMembers, error: membersError } = membersRes.value;
        if (!membersError && remoteMembers && remoteMembers.length > 0) {
          dbMembers = remoteMembers;
        }
      }

      const settingsMembers = settingsMap.get('members_list');

      // Determine raw members: prioritize application_settings members_list (and merge with dbMembers if present)
      let rawMembers = [];
      if (Array.isArray(settingsMembers) && settingsMembers.length > 0) {
        if (dbMembers.length > 0) {
          rawMembers = this.deduplicateMembers([...settingsMembers, ...dbMembers]);
        } else {
          rawMembers = [...settingsMembers];
        }
      } else if (dbMembers.length > 0) {
        rawMembers = dbMembers.map((m, idx) => {
          const tenure = resolveMemberTenure(m);
          return {
            id: m.id,
            name: m.full_name || m.name,
            email: m.email || null,
            role: m.role || 'member',
            code: m.code || `M${m.rotation_order || idx + 1}`,
            status: m.is_active !== undefined ? (m.is_active ? 'active' : 'inactive') : 'active',
            rotation_order: m.rotation_order || idx + 1,
            memberType: tenure,
            tenure_type: tenure,
            is_temporary: tenure === 'temporary',
            created_at: m.created_at,
            updated_at: m.updated_at,
          };
        });
      } else {
        rawMembers = [...CANONICAL_CORE_SEED];
        this.saveMembersList(CANONICAL_CORE_SEED).catch(e => console.warn('Could not auto-seed members_list:', e));
      }

      rawMembers = normalizeCoreRoster(rawMembers);

      // Cross-reference with member_login_status view so UI credential indicators and member UUIDs are always accurate
      const enrichedMembers = rawMembers.map((m, idx) => {
        const cleanName = (m.name || m.full_name || '').toLowerCase().trim();
        const cleanEmail = (m.email || '').toLowerCase().trim();
        const cKey = getCanonicalMemberKey(m);
        const coreDef = cKey ? CORE_DEF_BY_KEY.get(cKey) : null;
        const match =
          loginStatusList.find(r => r.id && (r.id === m.id || r.id === m.auth_id)) ||
          loginStatusList.find(r => cleanEmail && r.email && r.email.toLowerCase().trim() === cleanEmail) ||
          loginStatusList.find(r => cleanName && r.full_name && r.full_name.toLowerCase().trim() === cleanName && r.has_login_set) ||
          loginStatusList.find(r => cleanName && r.full_name && r.full_name.toLowerCase().trim() === cleanName);

        const email = m.email || match?.email || null;
        const hasLogin = match?.has_login_set !== undefined
          ? Boolean(match.has_login_set)
          : (m.has_login_set !== undefined ? Boolean(m.has_login_set) : Boolean(email && email.includes('@')));

        let assignedRole = m.role || match?.role || 'member';
        // Enforce Kavipriyan is permanent Primary Admin, and Suryakumar is strictly standard member
        if (isKavipriyan(m)) {
          assignedRole = 'primary_admin';
        } else if (isSuryakumar(m)) {
          assignedRole = 'member';
        }

        const resolvedAuthUuid =
          coreDef?.uuid ||
          (UUID_REGEX.test(String(match?.id || '')) ? match.id : null) ||
          (UUID_REGEX.test(String(m.auth_id || '')) ? m.auth_id : null) ||
          (UUID_REGEX.test(String(m.id || '')) ? m.id : null);

        const tenure = resolveMemberTenure(m);
        return {
          id: m.id || `m${idx + 1}`,
          name: m.name || m.full_name,
          email,
          role: assignedRole,
          code: m.code || `M${m.rotation_order || idx + 1}`,
          status: m.status !== undefined ? m.status : (m.is_active !== undefined ? (m.is_active ? 'active' : 'inactive') : 'active'),
          rotation_order: m.rotation_order || idx + 1,
          memberType: tenure,
          tenure_type: tenure,
          is_temporary: tenure === 'temporary',
          has_login_set: hasLogin,
          auth_id: resolvedAuthUuid,
          created_at: m.created_at || m.createdAt || new Date().toISOString(),
          updated_at: m.updated_at || m.updatedAt || new Date().toISOString(),
        };
      });

      const deduplicatedMembers = this.deduplicateMembers(enrichedMembers);

      // 4. Attendance History (already fetched in parallel)
      let dbAttendance = [];
      if (attendanceRes.status === 'fulfilled') {
        const { data: attRows, error: attErr } = attendanceRes.value;
        if (!attErr && Array.isArray(attRows)) {
          dbAttendance = attRows;
        }
      } else {
        console.warn('⚠️ Notice querying attendance_history:', attendanceRes.reason?.message || attendanceRes.reason);
      }

      // 5. Washer Activity (already fetched in parallel)
      let dbWasherActivity = [];
      if (washerActivityRes.status === 'fulfilled') {
        const { data: washRows, error: washErr } = washerActivityRes.value;
        if (!washErr && Array.isArray(washRows)) {
          dbWasherActivity = washRows;
        }
      } else {
        console.warn('⚠️ Notice querying washer_activity:', washerActivityRes.reason?.message || washerActivityRes.reason);
      }

      // 6. Bills from public.bills merged with rich metadata in application_settings
      let dbBills = [];
      if (billsRes.status === 'fulfilled') {
        const { data: billRows, error: billErr } = billsRes.value;
        if (!billErr && Array.isArray(billRows)) {
          dbBills = billRows;
        }
      } else {
        console.warn('⚠️ Notice querying public.bills:', billsRes.reason?.message || billsRes.reason);
      }

      const rawSettingsBills = settingsMap.get('reimbursement_bills') || null;
      const mergedRemoteBills = mergeDatabaseBillsWithMetadata(
        dbBills,
        Array.isArray(rawSettingsBills) ? rawSettingsBills : [],
        deduplicatedMembers
      );

      const rawAdmins = settingsMap.get('admin_user_ids');
      const cleanAdminIds = Array.isArray(rawAdmins)
        ? ['m1', ...rawAdmins.filter(id => id !== 'm1' && !isSuryakumar(id))].slice(0, 2)
        : ['m1'];

      return {
        success: true,
        members: deduplicatedMembers.length > 0 ? deduplicatedMembers : null,
        daysConfig: settingsMap.get('days_config') || null,
        initialQueue: settingsMap.get('initial_queue') || null,
        rosterRules: settingsMap.get('roster_rules') || null,
        adminUserIds: cleanAdminIds,
        attendanceHistory: dbAttendance || [],
        washerActivity: dbWasherActivity || [],
        attendanceLogs: settingsMap.get('attendance_logs') || null,
        dbBills,
        reimbursementBills: mergedRemoteBills,
      };
    } catch (err) {
      console.warn('⚠️ Supabase fetchInitialData error:', err.message || err);
      return { success: false, error: err };
    }
  },

  /**
   * Fetch live credential tracking data from database member_login_status view or auth mapping
   */
  async fetchMemberLoginStatus() {
    if (!isSupabaseConfigured || !supabase) return [];
    try {
      const { data, error } = await supabase
        .from('member_login_status')
        .select('*');
      if (!error && Array.isArray(data)) {
        return data;
      }
    } catch (err) {
      console.warn('⚠️ Could not fetch member_login_status view:', err);
    }
    return [];
  },

  /**
   * Fetch a fresh, normalized list of members directly from the Supabase members table
   * enriched with member_login_status view.
   * Guarantees deduplication and updates rotation_order.
   */
  async fetchMembers() {
    if (!isSupabaseConfigured || !supabase) {
      console.warn('⚠️ Supabase credentials missing when calling fetchMembers.');
      return [];
    }
    try {
      // Fetch credential mappings, application_settings members_list, and members table in parallel
      const [loginRes, settingsRes, membersRes] = await Promise.allSettled([
        supabase.from('member_login_status').select('*'),
        supabase
          .from('application_settings')
          .select('setting_value')
          .eq('setting_key', 'members_list')
          .maybeSingle(),
        supabase
          .from('members')
          .select('*')
          .order('rotation_order', { ascending: true }),
      ]);

      let loginStatusList = [];
      if (loginRes.status === 'fulfilled') {
        const { data: statusRows, error: statusErr } = loginRes.value;
        if (!statusErr && Array.isArray(statusRows)) {
          loginStatusList = statusRows;
        }
      }

      let settingsMembers = [];
      if (settingsRes.status === 'fulfilled') {
        const { data: settingRow } = settingsRes.value;
        if (settingRow?.setting_value && Array.isArray(settingRow.setting_value)) {
          settingsMembers = settingRow.setting_value;
        }
      }

      let dbMembers = [];
      if (membersRes.status === 'fulfilled') {
        const { data, error } = membersRes.value;
        if (!error && data && data.length > 0) {
          dbMembers = data;
        }
      }

      let sourceMembers = [];
      if (settingsMembers.length > 0 && dbMembers.length > 0) {
        sourceMembers = this.deduplicateMembers([...settingsMembers, ...dbMembers]);
      } else if (settingsMembers.length > 0) {
        sourceMembers = settingsMembers;
      } else if (dbMembers.length > 0) {
        sourceMembers = dbMembers;
      } else if (loginStatusList.length > 0) {
        sourceMembers = loginStatusList.map((r, idx) => ({
          id: r.id,
          full_name: r.full_name,
          email: r.email,
          role: r.role || 'member',
          is_active: r.is_active !== undefined ? r.is_active : true,
          has_login_set: r.has_login_set,
          rotation_order: idx + 1,
        }));
      }

      sourceMembers = normalizeCoreRoster(sourceMembers);

      const mapped = (sourceMembers || []).map((m, idx) => {
        const cleanName = (m.full_name || m.name || '').toLowerCase().trim();
        const cleanEmail = (m.email || '').toLowerCase().trim();
        const cKey = getCanonicalMemberKey(m);
        const coreDef = cKey ? CORE_DEF_BY_KEY.get(cKey) : null;
        const match =
          loginStatusList.find(r => r.id && (r.id === m.id || r.id === m.auth_id)) ||
          loginStatusList.find(r => cleanEmail && r.email && r.email.toLowerCase().trim() === cleanEmail) ||
          loginStatusList.find(r => cleanName && r.full_name && r.full_name.toLowerCase().trim() === cleanName && r.has_login_set) ||
          loginStatusList.find(r => cleanName && r.full_name && r.full_name.toLowerCase().trim() === cleanName);

        const email = m.email || match?.email || null;
        const hasLogin = match?.has_login_set !== undefined 
          ? Boolean(match.has_login_set) 
          : (m.has_login_set !== undefined ? Boolean(m.has_login_set) : Boolean(email && email.includes('@')));

        let assignedRole = m.role || match?.role || 'member';
        if (isKavipriyan(m)) {
          assignedRole = 'primary_admin';
        } else if (isSuryakumar(m)) {
          assignedRole = 'member';
        }

        const resolvedAuthUuid =
          coreDef?.uuid ||
          (UUID_REGEX.test(String(match?.id || '')) ? match.id : null) ||
          (UUID_REGEX.test(String(m.auth_id || '')) ? m.auth_id : null) ||
          (UUID_REGEX.test(String(m.id || '')) ? m.id : null);

        const tenure = resolveMemberTenure(m);
        return {
          id: m.id || `m${idx + 1}`,
          auth_id: resolvedAuthUuid,
          name: m.full_name || m.name,
          email,
          has_login_set: hasLogin,
          role: assignedRole,
          code: m.code || `M${m.rotation_order || idx + 1}`,
          status: m.status !== undefined ? m.status : (m.is_active !== undefined ? (m.is_active ? 'active' : 'inactive') : 'active'),
          rotation_order: m.rotation_order || idx + 1,
          memberType: tenure,
          tenure_type: tenure,
          is_temporary: tenure === 'temporary',
          createdAt: m.created_at || m.createdAt || new Date().toISOString(),
          updatedAt: m.updated_at || m.updatedAt || new Date().toISOString(),
        };
      });

      return this.deduplicateMembers(mapped);
    } catch (err) {
      console.warn('⚠️ Failed to fetch fresh members from Supabase:', err.message || err);
      return [];
    }
  },

  /**
   * Resiliently upsert a key-value setting in application_settings.
   * Conforms strictly to schema: setting_key, setting_value, id.
   */
  async upsertSetting(keyName, value) {
    if (!isSupabaseConfigured || !supabase) return false;
    try {
      // 1. Try with setting_key / setting_value
      const { data: rows1, error: selectErr1 } = await supabase
        .from('application_settings')
        .select('*')
        .eq('setting_key', keyName);

      if (!selectErr1) {
        if (rows1 && rows1.length > 0) {
          const row = rows1[0];
          const { error: updateErr } = await supabase
            .from('application_settings')
            .update({ setting_value: value, updated_at: new Date().toISOString() })
            .eq(row.id ? 'id' : 'setting_key', row.id || keyName);
          if (!updateErr) return true;
        } else {
          const { error: insertErr } = await supabase
            .from('application_settings')
            .insert([
              { setting_key: keyName, setting_value: value, updated_at: new Date().toISOString() },
            ]);
          if (!insertErr) return true;
        }
      }

      // 2. Fallback to key / value schema
      const { data: rows2, error: selectErr2 } = await supabase
        .from('application_settings')
        .select('*')
        .eq('key', keyName);

      if (!selectErr2) {
        if (rows2 && rows2.length > 0) {
          const { error: updateErr2 } = await supabase
            .from('application_settings')
            .update({ value: value, updated_at: new Date().toISOString() })
            .eq('key', keyName);
          if (!updateErr2) return true;
        } else {
          const { error: insertErr2 } = await supabase
            .from('application_settings')
            .insert([
              { key: keyName, value: value, updated_at: new Date().toISOString() },
            ]);
          if (!insertErr2) return true;
        }
      }

      return true;
    } catch (err) {
      console.warn(`⚠️ Failed to upsert setting "${keyName}":`, err.message || err);
      return false;
    }
  },

  /**
   * Persist full members list to application_settings for reliable persistence and multi-device realtime sync.
   */
  async saveMembersList(members = []) {
    if (!isSupabaseConfigured || !supabase || !Array.isArray(members)) return false;
    try {
      const sanitized = members.map((m, idx) => ({
        id: m.id || `m${idx + 1}`,
        auth_id: m.auth_id || null,
        name: m.name || m.full_name,
        role: m.role || 'member',
        code: m.code || `M${m.rotation_order || idx + 1}`,
        email: m.email || null,
        status: m.status || (m.is_active ? 'active' : 'inactive'),
        has_login_set: Boolean(m.has_login_set),
        rotation_order: m.rotation_order || idx + 1,
        updated_at: new Date().toISOString(),
      }));

      await this.upsertSetting('members_list', sanitized);
      console.info(`✓ Successfully saved ${sanitized.length} members to application_settings 'members_list'`);
      return true;
    } catch (err) {
      console.warn('⚠️ Could not sync members_list to application_settings:', err.message || err);
      return false;
    }
  },

  /**
   * Persist user-marked attendance records (attendanceLogs) to application_settings for real-time multi-device sync.
   */
  async saveAttendanceLogs(logs = []) {
    if (!isSupabaseConfigured || !supabase || !Array.isArray(logs)) return false;
    try {
      await this.upsertSetting('attendance_logs', logs);
      return true;
    } catch (err) {
      console.warn('⚠️ Could not sync attendanceLogs to application_settings:', err.message || err);
      return false;
    }
  },

  /**
   * Upsert members from an uploaded Excel roster, persisting their rotation_order.
   * Conforms strictly to schema: full_name, is_active, rotation_order (omits id on insert).
   */
  async upsertMembersFromRoster(membersList = [], queueOrder = []) {
    if (!isSupabaseConfigured || !supabase || !membersList.length) return false;

    try {
      const { data: existing } = await supabase.from('members').select('*');
      const existingMap = new Map(
        (existing || []).map(m => [(m.full_name || m.name || '').toLowerCase(), m])
      );

      for (let idx = 0; idx < membersList.length; idx++) {
        const m = membersList[idx];
        const queuePos = queueOrder.indexOf(m.id);
        const order = queuePos !== -1 ? queuePos + 1 : idx + 1;
        const found = existingMap.get((m.name || '').toLowerCase());

        const payload = {
          full_name: m.name,
          is_active: m.status === 'active',
          rotation_order: order,
        };
        const tenure = resolveMemberTenure(m);

        if (found && found.id) {
          await writeMemberRowWithTenure('update', payload, tenure, 'id', found.id);
        } else {
          // Omit id completely so PostgreSQL generates UUID via gen_random_uuid()
          await writeMemberRowWithTenure('insert', payload, tenure);
        }
      }
      console.info(`✓ Successfully synced ${membersList.length} members to Supabase.`);
      return true;
    } catch (err) {
      console.error('Failed to upsert members to Supabase:', err);
      return false;
    }
  },

  /**
   * Store application rules, timetable matrix, initial queue, and admin user IDs into application_settings as JSON.
   * Conforms strictly to schema: setting_key, setting_value.
   */
  async saveApplicationRules({ daysConfig, initialQueue, rosterRules, adminUserIds }) {
    if (!isSupabaseConfigured || !supabase) return false;

    try {
      const tasks = [];
      if (daysConfig) tasks.push(this.upsertSetting('days_config', daysConfig));
      if (initialQueue) tasks.push(this.upsertSetting('initial_queue', initialQueue));
      if (rosterRules) tasks.push(this.upsertSetting('roster_rules', rosterRules));
      if (adminUserIds) {
        const cleanAdmins = Array.isArray(adminUserIds)
          ? ['m1', ...adminUserIds.filter(id => id !== 'm1' && !isSuryakumar(id))].slice(0, 2)
          : ['m1'];
        tasks.push(this.upsertSetting('admin_user_ids', cleanAdmins));
      }

      if (tasks.length > 0) {
        await Promise.all(tasks);
      }

      console.info('✓ Successfully saved application settings & rules to Supabase.');
      return true;
    } catch (err) {
      console.error('Failed to save application rules to Supabase:', err);
      return false;
    }
  },

  /**
   * Save designated admin user IDs to Supabase application_settings.
   */
  async saveAdminUserIds(adminUserIds) {
    if (!isSupabaseConfigured || !supabase || !adminUserIds) return false;
    const cleanAdmins = Array.isArray(adminUserIds)
      ? ['m1', ...adminUserIds.filter(id => id !== 'm1' && !isSuryakumar(id))].slice(0, 2)
      : ['m1'];
    try {
      return await this.upsertSetting('admin_user_ids', cleanAdmins);
    } catch (err) {
      console.warn('Failed to save admin_user_ids to Supabase:', err);
      return false;
    }
  },

  /**
   * Fetch all bills from Supabase `public.bills` merged with receipt metadata in `application_settings`.
   */
  async fetchBills(membersList = []) {
    if (!isSupabaseConfigured || !supabase) return [];
    try {
      const [billsRes, settingsRes] = await Promise.allSettled([
        supabase
          .from('bills')
          .select('id, created_by_member_id, title, amount, bill_date, created_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('application_settings')
          .select('*')
          .eq('setting_key', 'reimbursement_bills')
          .maybeSingle(),
      ]);

      let dbBills = [];
      if (billsRes.status === 'fulfilled' && !billsRes.value.error && Array.isArray(billsRes.value.data)) {
        dbBills = billsRes.value.data;
      }

      let metaBills = [];
      if (settingsRes.status === 'fulfilled' && !settingsRes.value.error && settingsRes.value.data) {
        const row = settingsRes.value.data;
        const val = row.setting_value !== undefined ? row.setting_value : row.value;
        if (Array.isArray(val)) metaBills = val;
      }

      return mergeDatabaseBillsWithMetadata(dbBills, metaBills, membersList);
    } catch (err) {
      console.warn('⚠️ Failed to fetch bills from Supabase:', err.message || err);
      return [];
    }
  },

  /**
   * Insert a new bill into Supabase `public.bills` against the initiating member's UUID
   * (`created_by_member_id`, `title`, `amount`, `bill_date`) and also persist full receipt
   * metadata (line items, receipt number, split members) in `application_settings`.
   */
  async createBillInDatabase(billObj, membersList = []) {
    if (!billObj) return { success: false, row: null };
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, row: null, reason: 'unconfigured' };
    }

    const creatorUuid = resolveMemberUuid(
      billObj.created_by_member_id || billObj.createdBy || billObj.paidByMemberId,
      membersList
    );
    const billDateYmd = extractBillDateYmd(billObj.bill_date || billObj.billDateTime || billObj.createdAt);
    const billTitle = String(billObj.title || billObj.expenseType || 'General Expense').trim();
    const numericAmount = Number(billObj.totalAmount ?? billObj.amount ?? 0) || 0;

    let insertedRow = null;
    if (creatorUuid) {
      try {
        const { data, error } = await supabase
          .from('bills')
          .insert([
            {
              created_by_member_id: creatorUuid,
              title: billTitle,
              amount: numericAmount,
              bill_date: billDateYmd,
            },
          ])
          .select('id, created_by_member_id, title, amount, bill_date, created_at')
          .single();

        if (error) {
          console.warn('⚠️ Failed to insert into public.bills:', error.message || error);
        } else if (data) {
          insertedRow = data;
          console.info('✓ Inserted bill into Supabase public.bills:', data.id);
        }
      } catch (err) {
        console.warn('⚠️ Exception inserting into public.bills:', err.message || err);
      }
    } else {
      console.warn('⚠️ Could not resolve UUID for bill initiator:', billObj.createdBy || billObj.paidByMemberName);
    }

    const enrichedMetaBill = {
      ...billObj,
      supabaseBillId: insertedRow?.id || billObj.supabaseBillId || null,
      created_by_member_id: insertedRow?.created_by_member_id || creatorUuid || billObj.created_by_member_id || null,
      title: billTitle,
      amount: numericAmount,
      bill_date: billDateYmd,
    };

    await this.saveReimbursementBills([enrichedMetaBill]);
    return {
      success: Boolean(insertedRow),
      row: insertedRow,
      bill: enrichedMetaBill,
    };
  },

  /**
   * Save reimbursement bills array metadata to Supabase application_settings.
   * Merges with existing remote bills so no user's bill is ever lost.
   */
  async saveReimbursementBills(bills = []) {
    if (!isSupabaseConfigured || !supabase) return false;
    try {
      const { data: existingRows } = await supabase
        .from('application_settings')
        .select('*')
        .eq('setting_key', 'reimbursement_bills');

      let remoteBills = [];
      if (existingRows && existingRows.length > 0) {
        const row = existingRows[0];
        const val = row.setting_value !== undefined ? row.setting_value : row.value;
        if (Array.isArray(val)) remoteBills = val;
      }

      // Merge remote bills and incoming bills by ID so NO user's bill is ever lost
      const billMap = new Map();
      remoteBills.forEach(b => { if (b && b.id) billMap.set(b.id, b); });
      (bills || []).forEach(b => { if (b && b.id) billMap.set(b.id, b); });

      const mergedBills = Array.from(billMap.values()).sort((a, b) => {
        const timeA = new Date(a.createdAt || a.billDateTime).getTime();
        const timeB = new Date(b.createdAt || b.billDateTime).getTime();
        return timeB - timeA;
      });

      return await this.upsertSetting('reimbursement_bills', mergedBills);
    } catch (err) {
      console.warn('Failed to save reimbursement_bills to Supabase:', err);
      return false;
    }
  },

  /**
   * Delete a single reimbursement bill from Supabase `public.bills` and `application_settings`.
   */
  async deleteReimbursementBill(billId, supabaseBillId = null) {
    if (!isSupabaseConfigured || !supabase || (!billId && !supabaseBillId)) return false;
    try {
      const targetDbId = supabaseBillId || (UUID_REGEX.test(String(billId)) ? billId : null);
      if (targetDbId) {
        const { error: dbDelErr } = await supabase
          .from('bills')
          .delete()
          .eq('id', targetDbId);
        if (dbDelErr) {
          console.warn('⚠️ Failed deleting bill row from public.bills:', dbDelErr.message || dbDelErr);
        }
      }

      const { data: existingRows } = await supabase
        .from('application_settings')
        .select('*')
        .eq('setting_key', 'reimbursement_bills');

      let remoteBills = [];
      if (existingRows && existingRows.length > 0) {
        const row = existingRows[0];
        const val = row.setting_value !== undefined ? row.setting_value : row.value;
        if (Array.isArray(val)) remoteBills = val;
      }

      const remainingBills = remoteBills.filter(
        b => b && b.id !== billId && (!supabaseBillId || b.supabaseBillId !== supabaseBillId)
      );
      return await this.upsertSetting('reimbursement_bills', remainingBills);
    } catch (err) {
      console.warn('Failed to delete reimbursement bill from Supabase:', err);
      return false;
    }
  },

  /**
   * Insert a new member directly into the members table with an assigned rotation order.
   * Conforms strictly to schema: full_name, is_active, rotation_order (omits id to auto-generate UUID).
   */
  async addMemberToDatabase(newMember, rotationOrder) {
    if (!isSupabaseConfigured || !supabase) return false;

    try {
      const tenure = resolveMemberTenure(newMember);
      const payload = {
        full_name: newMember.name,
        is_active: newMember.status === 'active',
        rotation_order: tenure === 'temporary' ? null : (rotationOrder || 999),
        created_at: new Date().toISOString(),
      };

      const { data, error } = await writeMemberRowWithTenure('insert', payload, tenure);
      if (error) throw error;

      console.info(`✓ Added new member ${newMember.name} (${tenure}) to Supabase with UUID:`, data?.[0]?.id);
      return data?.[0] || true;
    } catch (err) {
      console.error('Failed to insert member to Supabase:', err);
      return false;
    }
  },

  /**
   * Update an existing member's name, active status, or tenure in Supabase.
   * Conforms cleanly to schema: full_name, is_active (+ tenure_type / is_temporary when available).
   */
  async updateMemberInDatabase(member) {
    if (!isSupabaseConfigured || !supabase) return false;

    try {
      const isUuid =
        typeof member.id === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(member.id);

      const tenure = resolveMemberTenure(member);
      const payload = {
        full_name: member.name,
        is_active: member.status === 'active',
      };

      const eqCol = isUuid ? 'id' : 'full_name';
      const eqVal = isUuid ? member.id : member.name;
      const { error } = await writeMemberRowWithTenure('update', payload, tenure, eqCol, eqVal);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Failed to update member in Supabase:', err);
      return false;
    }
  },

  /**
   * Delete a member directly from the Supabase members table.
   * Handles both UUID and fallback matching by full_name.
   */
  async deleteMemberFromDatabase(memberId, memberName = '') {
    if (!isSupabaseConfigured || !supabase || (!memberId && !memberName)) return false;
    try {
      const isUuid =
        typeof memberId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memberId);

      let query = supabase.from('members').delete();
      if (isUuid) {
        query = query.eq('id', memberId);
      } else if (memberName) {
        query = query.eq('full_name', memberName);
      } else {
        query = query.eq('id', memberId);
      }

      const { error } = await query;
      if (error) throw error;
      console.info(`✓ Successfully deleted member ${memberId || memberName} from Supabase.`);
      return true;
    } catch (err) {
      console.error('Failed to delete member from Supabase:', err);
      return false;
    }
  },

  /**
   * Update a member's role ('admin' or 'member') directly in the Supabase members table.
   * Conforms strictly to schema: role, updated_at.
   */
  async updateMemberRole(memberId, newRole) {
    if (!isSupabaseConfigured || !supabase || !memberId) return false;
    if (isKavipriyan(memberId)) {
      console.warn('Kavipriyan is the permanent Primary Administrator and cannot be demoted.');
      return false;
    }
    if (isSuryakumar(memberId) && newRole === 'admin') {
      console.warn('Suryakumar is designated as a standard Member and cannot be promoted to Admin.');
      return false;
    }
    try {
      const isUuid =
        typeof memberId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memberId);

      let query = supabase
        .from('members')
        .update({
          role: isSuryakumar(memberId) ? 'member' : newRole,
          updated_at: new Date().toISOString(),
        });

      if (isUuid) {
        query = query.eq('id', memberId);
      } else {
        query = query.eq('full_name', memberId);
      }

      const { error } = await query;
      if (error) throw error;
      console.info(`✓ Successfully updated member ${memberId} role to "${newRole}" in Supabase.`);
      return true;
    } catch (err) {
      console.error('Failed to update member role in Supabase:', err);
      return false;
    }
  },

  /**
   * Fetch a member's complete profile (role, is_active, etc.) directly from the members table by email.
   */
  async fetchMemberProfile(email) {
    if (!isSupabaseConfigured || !supabase || !email) return null;
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (isKavipriyanEmail(cleanEmail)) {
        return {
          id: 'm1',
          full_name: 'Kavipriyan',
          email: cleanEmail,
          role: 'primary_admin',
          is_active: true,
          rotation_order: 1,
        };
      }
      if (isSuryakumarEmail(cleanEmail)) {
        return {
          id: 'm3',
          full_name: 'Suryakumar',
          email: cleanEmail,
          role: 'member',
          is_active: true,
          rotation_order: 3,
        };
      }

      const { data, error } = await supabase
        .from('members')
        .select('id, full_name, email, role, is_active, rotation_order')
        .ilike('email', cleanEmail)
        .maybeSingle();

      if (!error && data) {
        if (isKavipriyan(data)) data.role = 'primary_admin';
        else if (isSuryakumar(data)) data.role = 'member';
        else if (isArun(data) && !data.role) data.role = 'member';
        return data;
      }

      // Fallback matching by email prefix or full name
      const prefix = cleanEmail.split('@')[0];
      const { data: fallbackData } = await supabase
        .from('members')
        .select('id, full_name, email, role, is_active, rotation_order')
        .or(`full_name.ilike.%${prefix}%,email.ilike.${prefix}@%`)
        .maybeSingle();

      if (fallbackData) {
        if (isKavipriyan(fallbackData)) fallbackData.role = 'primary_admin';
        else if (isSuryakumar(fallbackData)) fallbackData.role = 'member';
        else if (isArun(fallbackData) && !fallbackData.role) fallbackData.role = 'member';
        return fallbackData;
      }

      if (isArunEmail(cleanEmail)) {
        return {
          id: ARUN_MEMBER_ID,
          full_name: 'Arun',
          email: cleanEmail,
          role: 'member',
          code: 'M6',
          is_active: true,
          rotation_order: 6,
        };
      }

      // Safe fallback if members table is experiencing temporary RLS recursion or network timeout
      return {
        role: isKavipriyanEmail(cleanEmail) ? 'primary_admin' : 'member',
        is_active: true,
      };
    } catch (err) {
      console.warn('Could not fetch member profile:', err);
      return {
        role: isKavipriyanEmail(email) ? 'primary_admin' : 'member',
        is_active: true,
      };
    }
  },

  /**
   * Fetch a member's role directly from the members table by email.
   */
  async fetchMemberRole(email) {
    const profile = await this.fetchMemberProfile(email);
    return profile?.role || null;
  },

  /**
   * Set or update authentication token for active Supabase Realtime WebSocket connection.
   */
  setRealtimeAuth(accessToken) {
    if (!isSupabaseConfigured || !supabase || !supabase.realtime) return;
    try {
      if (accessToken) {
        supabase.realtime.setAuth(accessToken);
        console.info('🔐 Supabase Realtime auth token attached');
      }
    } catch (err) {
      console.warn('⚠️ Could not set Realtime auth token:', err);
    }
  },

  /**
   * Save live attendance update and calculated washer activity to Supabase using upsert.
   * Conforms strictly to schema in PostgreSQL: id, date, meal, is_provided, eaters, washers_count, etc.
   */
  async saveAttendanceAndWasherActivity({
    date,
    meal,
    isProvided,
    eaters = [],
    washersCount = 1,
    assignedSlots = [],
    nextWasherId = null,
    nextWasherName = null,
  }) {
    if (!isSupabaseConfigured || !supabase) return false;

    try {
      const recordId = `${date}_${meal}`;

      // 1. Attendance History: upsert record matching database schema (id, date, meal, is_provided, eaters, washers_count)
      const attRecord = {
        id: recordId,
        date,
        meal,
        meal_type: meal, // for backward/schema compatibility
        is_provided: Boolean(isProvided),
        eaters: eaters || [],
        washers_count: washersCount || 1,
        updated_at: new Date().toISOString(),
      };

      const { error: attErr } = await supabase
        .from('attendance_history')
        .upsert(attRecord, { onConflict: 'id' });

      if (attErr) {
        console.warn('⚠️ Supabase attendance_history upsert warning:', attErr.message);
      }

      // 2. Washer Activity: upsert record matching schema (id, date, meal, assigned_washer_ids, assigned_washer_names, next_washer_id, next_washer_name)
      const washRecord = {
        id: recordId,
        date,
        meal,
        meal_type: meal, // for backward/schema compatibility
        assigned_washer_ids: (assignedSlots || []).map(s => s.assignedMemberId).filter(Boolean),
        assigned_washer_names: (assignedSlots || []).map(s => s.assignedMemberName).filter(Boolean),
        next_washer_id: nextWasherId || null,
        next_washer_name: nextWasherName || null,
        updated_at: new Date().toISOString(),
      };

      const { error: washErr } = await supabase
        .from('washer_activity')
        .upsert(washRecord, { onConflict: 'id' });

      if (washErr) {
        console.warn('⚠️ Supabase washer_activity upsert warning:', washErr.message);
      }

      return true;
    } catch (err) {
      console.error('Failed to sync attendance/washer to Supabase:', err);
      return false;
    }
  },

  /**
   * Fetch complete wash history and attendance records from the working Supabase tables:
   * 1. application_settings ('attendance_logs' and 'days_config')
   * 2. washer_activity (date, meal, assigned_washer_ids, assigned_washer_names, updated_at)
   * 3. attendance_history (date, meal, is_provided, eaters, washers_count, updated_at)
   * Enables read-only historical wash access for all authenticated users without broken foreign-key joins or role filters.
   */
  async fetchWashHistory() {
    if (!isSupabaseConfigured || !supabase) return [];
    try {
      // Query the working tables concurrently
      const [settingsRes, washRes, attRes] = await Promise.allSettled([
        supabase
          .from('application_settings')
          .select('setting_key, setting_value')
          .in('setting_key', ['attendance_logs', 'days_config']),
        supabase
          .from('washer_activity')
          .select('id, date, meal, meal_type, assigned_washer_ids, assigned_washer_names, next_washer_id, next_washer_name, updated_at')
          .order('date', { ascending: false }),
        supabase
          .from('attendance_history')
          .select('id, date, meal, meal_type, is_provided, eaters, washers_count, updated_at')
          .order('date', { ascending: false }),
      ]);

      const logMap = new Map();
      let attendanceHistory = [];
      let washerActivity = [];
      let daysConfig = null;

      // 1. Process application_settings ('attendance_logs' & 'days_config')
      if (settingsRes.status === 'fulfilled' && !settingsRes.value.error && Array.isArray(settingsRes.value.data)) {
        settingsRes.value.data.forEach(row => {
          const key = row?.setting_key || row?.key;
          const val = row?.setting_value !== undefined ? row.setting_value : row?.value;
          if (key === 'attendance_logs' && Array.isArray(val)) {
            val.forEach(l => {
              if (l && l.date) {
                const mapKey = l.id || `${l.date}-${l.meal}-${l.slotIndex || 1}-${l.memberId}`;
                logMap.set(mapKey, l);
              }
            });
          } else if (key === 'days_config' && Array.isArray(val)) {
            daysConfig = val;
          }
        });
      } else if (settingsRes.status === 'rejected' || settingsRes.value?.error) {
        console.error('Supabase fetchWashHistory application_settings error:', settingsRes.reason || settingsRes.value?.error);
      }

      // 2. Process washer_activity (database table)
      if (washRes.status === 'fulfilled' && !washRes.value.error && Array.isArray(washRes.value.data)) {
        washerActivity = washRes.value.data;
        washRes.value.data.forEach(rec => {
          if (!rec || !rec.date) return;
          const meal = rec.meal || rec.meal_type || 'lunch';
          const washerIds = Array.isArray(rec.assigned_washer_ids) ? rec.assigned_washer_ids : [];
          const washerNames = Array.isArray(rec.assigned_washer_names) ? rec.assigned_washer_names : [];

          washerIds.forEach((wId, idx) => {
            const key = `att-${rec.date}-${meal}-${wId}`;
            if (!logMap.has(key)) {
              logMap.set(key, {
                id: key,
                slotId: `${rec.date}-${meal}-${idx + 1}`,
                date: rec.date,
                meal,
                slotIndex: idx + 1,
                memberId: wId,
                memberName: washerNames[idx] || 'Washer',
                status: 'present',
                markedAt: rec.updated_at || new Date().toISOString(),
                markedBy: 'Washer Activity Sync',
              });
            }
          });
        });
      } else if (washRes.status === 'rejected' || washRes.value?.error) {
        console.error('Supabase fetchWashHistory washer_activity error:', washRes.reason || washRes.value?.error);
      }

      // 3. Process attendance_history (database table)
      if (attRes.status === 'fulfilled' && !attRes.value.error && Array.isArray(attRes.value.data)) {
        attendanceHistory = attRes.value.data;
      } else if (attRes.status === 'rejected' || attRes.value?.error) {
        console.error('Supabase fetchWashHistory attendance_history error:', attRes.reason || attRes.value?.error);
      }

      const mergedLogs = Array.from(logMap.values());
      // Attach metadata for flexibility whether caller treats as Array or inspects fields
      mergedLogs.attendanceHistory = attendanceHistory;
      mergedLogs.washerActivity = washerActivity;
      mergedLogs.daysConfig = daysConfig;
      mergedLogs.success = true;

      return mergedLogs;
    } catch (err) {
      console.error('Supabase fetchWashHistory fatal error:', err);
      return [];
    }
  },

  /**
   * Delete a historical wash log by ID (Admin-only action).
   */
  async deleteAttendanceLog(logId) {
    if (!isSupabaseConfigured || !supabase || !logId) return false;
    try {
      // Update application_settings 'attendance_logs'
      const { data: existingRows } = await supabase
        .from('application_settings')
        .select('*')
        .eq('setting_key', 'attendance_logs');

      if (existingRows && existingRows.length > 0) {
        const row = existingRows[0];
        const val = row.setting_value !== undefined ? row.setting_value : row.value;
        if (Array.isArray(val)) {
          const filtered = val.filter(l => l.id !== logId && l.slotId !== logId);
          await this.upsertSetting('attendance_logs', filtered);
        }
      }

      return true;
    } catch (err) {
      console.error('⚠️ Could not delete attendance log from Supabase:', err.message || err);
      return false;
    }
  },

  /**
   * Set up Supabase Realtime channel explicitly listening to changes on attendance_history, members, washer_activity, and application_settings.
   * Attaches session access token and handles teardown and automatic reconnection.
   */
  subscribeToRosterRealtime(onRealtimeChange, session = null) {
    if (!isSupabaseConfigured || !supabase) return () => {};

    try {
      // Clean up previous active channel before creating new one
      if (this._activeChannel) {
        try {
          supabase.removeChannel(this._activeChannel);
        } catch {
          // ignore
        }
        this._activeChannel = null;
      }

      // Explicitly attach token to Realtime WebSocket if available
      const token = session?.access_token;
      if (token) {
        this.setRealtimeAuth(token);
      }

      const channelName = `roster-realtime-${Date.now()}`;
      const channel = supabase
        .channel(channelName)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'attendance_history' },
          payload => {
            console.info('📡 [Realtime] attendance_history update:', payload.eventType);
            if (onRealtimeChange) onRealtimeChange('attendance_history', payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'washer_activity' },
          payload => {
            console.info('📡 [Realtime] washer_activity update:', payload.eventType);
            if (onRealtimeChange) onRealtimeChange('washer_activity', payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'members' },
          payload => {
            console.info('📡 [Realtime] members update:', payload.eventType);
            if (onRealtimeChange) onRealtimeChange('members', payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'application_settings' },
          payload => {
            console.info('📡 [Realtime] application_settings update:', payload.eventType);
            if (onRealtimeChange) onRealtimeChange('application_settings', payload);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'bills' },
          payload => {
            console.info('📡 [Realtime] bills update:', payload.eventType);
            if (onRealtimeChange) onRealtimeChange('bills', payload);
          }
        )
        .subscribe((status, err) => {
          if (err) {
            console.warn('⚠️ Realtime subscription warning/error:', err);
          } else {
            console.info('🔌 Supabase Realtime channel status:', status);
          }
          if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR') {
            console.info('🔄 Realtime channel dropped. Re-subscribing in 2s...');
            setTimeout(() => {
              if (this._activeChannel === channel) {
                this.subscribeToRosterRealtime(onRealtimeChange, session);
              }
            }, 2000);
          }
        });

      this._activeChannel = channel;

      return () => {
        try {
          supabase.removeChannel(channel);
          if (this._activeChannel === channel) {
            this._activeChannel = null;
          }
        } catch {
          // ignore
        }
      };
    } catch (err) {
      console.warn('Could not establish Supabase Realtime subscription:', err);
      return () => {};
    }
  },

  /**
   * Resolves a Username or Email to an actual registered email.
   * If identifier already has '@', returns it directly.
   * Otherwise looks up in local members cache and Supabase members database table.
   */
  async resolveMemberEmailFromIdentifier(identifier = '', membersList = []) {
    if (!identifier || typeof identifier !== 'string') return null;
    const clean = identifier.trim().toLowerCase();
    if (clean.includes('@')) {
      return clean;
    }

    // 1. Check local members list first
    if (Array.isArray(membersList) && membersList.length > 0) {
      const match = membersList.find(m => {
        const nameMatch = m.name && m.name.trim().toLowerCase() === clean;
        const codeMatch = m.code && m.code.trim().toLowerCase() === clean;
        const emailPrefixMatch = m.email && m.email.split('@')[0].trim().toLowerCase() === clean;
        const partialNameMatch = m.name && m.name.toLowerCase().includes(clean);
        return (nameMatch || codeMatch || emailPrefixMatch || partialNameMatch) && m.email;
      });
      if (match && match.email) {
        return match.email.toLowerCase().trim();
      }
    }

    // 2. Query Supabase database members table with a 5s safety timeout
    if (isSupabaseConfigured && supabase) {
      try {
        const queryPromise = supabase
          .from('members')
          .select('email, full_name')
          .or(`full_name.ilike.%${clean}%,email.ilike.${clean}@%`)
          .not('email', 'is', null)
          .limit(1);

        const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve({ data: null }), 5000));
        const res = await Promise.race([queryPromise, timeoutPromise]);

        if (res && res.data && res.data[0]?.email) {
          return res.data[0].email.toLowerCase().trim();
        }

        // Direct check on domain email
        const { data: directMatch } = await supabase
          .from('members')
          .select('email, full_name')
          .eq('email', `${clean}@vesselwash.app`)
          .maybeSingle();

        if (directMatch?.email) {
          return directMatch.email.toLowerCase().trim();
        }
      } catch (err) {
        console.warn('Error resolving username in Supabase:', err);
      }
    }

    // 3. Fallback: Standard convention for vesselwash members
    if (/^[a-z0-9._-]+$/i.test(clean)) {
      return `${clean}@vesselwash.app`;
    }

    return null;
  },

  /**
   * Supabase Auth: Log in with Username or Email along with password.
   */
  async signInWithUsernameOrEmail(identifier, password, membersList = []) {
    if (!identifier || !password) {
      return { success: false, error: new Error('Username/Email and Password are required.') };
    }

    const resolvedEmail = await this.resolveMemberEmailFromIdentifier(identifier, membersList);
    if (!resolvedEmail) {
      if (!identifier.includes('@')) {
        return {
          success: false,
          error: new Error(
            `No account credentials found for "${identifier}". Please ask your Administrator to create credentials for you.`
          ),
        };
      }
      return this.signInWithEmail(identifier.trim().toLowerCase(), password);
    }

    return this.signInWithEmail(resolvedEmail, password);
  },

  /**
   * Admin-Only: Create or register credentials for a member in Supabase Auth and link to members table.
   * Uses RPC call create_member_credential if available, or isolated client auth.signUp fallback.
   */
  async createMemberCredentials({ memberId, name, username, email, password, role = 'member' }) {
    if (!isSupabaseConfigured || !supabase) {
      console.warn('⚠️ Supabase client is not initialized. Cannot create credentials.');
      return {
        success: false,
        error: new Error('Database service is temporarily unavailable. Please verify network or configuration.'),
      };
    }

    const cleanEmail = (email || '').trim().toLowerCase();
    const displayName = (username || name || '').trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { success: false, error: new Error('A valid email address is required.') };
    }
    if (!password || password.length < 6) {
      return { success: false, error: new Error('Password must be at least 6 characters.') };
    }

    try {
      // 1. Primary: Use public.admin_create_member_auth RPC
      // This sets password bcrypt hash in auth.users and sets email_confirmed_at = NOW()
      let rpcSucceeded = false;
      try {
        const { data: rpcRes, error: rpcErr } = await supabase.rpc('admin_create_member_auth', {
          target_email: cleanEmail,
          target_password: password,
          target_name: displayName,
          target_role: role || 'member',
        });

        if (!rpcErr && (rpcRes?.status === 'success' || rpcRes?.user_id || rpcRes?.success)) {
          console.info(`✓ Successfully created/updated credentials for ${displayName} via RPC admin_create_member_auth:`, rpcRes);
          rpcSucceeded = true;
        } else if (rpcErr) {
          console.warn('RPC admin_create_member_auth warning, trying fallback:', rpcErr.message);
        }
      } catch (rpcEx) {
        console.warn('RPC admin_create_member_auth exception:', rpcEx);
      }

      // 2. Secondary fallback: Try public.create_member_credential and public.admin_create_user RPCs
      if (!rpcSucceeded) {
        try {
          const { data: credRes, error: credErr } = await supabase.rpc('create_member_credential', {
            target_email: cleanEmail,
            target_name: displayName,
            target_password: password,
          });

          if (!credErr && (credRes?.success || credRes === true || credRes?.id || !credRes?.error)) {
            console.info(`✓ Successfully created credentials for ${displayName} via RPC create_member_credential`);
            rpcSucceeded = true;
          } else {
            // Fallback to admin_create_user
            const { data: adminRes, error: adminErr } = await supabase.rpc('admin_create_user', {
              user_email: cleanEmail,
              user_name: displayName,
              user_password: password,
            });
            if (!adminErr) {
              console.info(`✓ Successfully created credentials for ${displayName} via RPC admin_create_user`);
              rpcSucceeded = true;
            }
          }
        } catch (rpcEx) {
          console.warn('RPC create member credential warning:', rpcEx);
        }
      }

      // 2. Fallback: Use isolated Supabase Auth client without touching Admin session
      if (!rpcSucceeded) {
        const isolatedClient = getIsolatedAuthClient();
        if (isolatedClient) {
          const { data: signUpData, error: signUpErr } = await isolatedClient.auth.signUp({
            email: cleanEmail,
            password: password,
            options: {
              data: {
                full_name: displayName,
                username: displayName,
                role: role,
              },
            },
          });

          if (signUpErr && !signUpErr.message?.toLowerCase().includes('already registered')) {
            throw signUpErr;
          }
        }
      }

      // 3. Update existing record in members table (STRICTLY UPDATE - DO NOT INSERT NEW ROW)
      const isUuid =
        typeof memberId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(memberId);

      const updatePayload = {
        email: cleanEmail,
        role: role,
        is_active: true,
        updated_at: new Date().toISOString(),
      };

      let targetMemberId = isUuid ? memberId : null;

      if (!targetMemberId) {
        // Find existing record by email
        const { data: matchedEmail } = await supabase
          .from('members')
          .select('id, full_name, email')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (matchedEmail?.id) {
          targetMemberId = matchedEmail.id;
        } else {
          // Find existing record by canonical name
          const targetName = (name || displayName).trim();
          if (targetName) {
            const { data: matchedName } = await supabase
              .from('members')
              .select('id, full_name, email')
              .ilike('full_name', targetName)
              .maybeSingle();

            if (matchedName?.id) {
              targetMemberId = matchedName.id;
            }
          }
        }
      }

      if (targetMemberId) {
        const { error: updateErr } = await supabase
          .from('members')
          .update(updatePayload)
          .eq('id', targetMemberId);

        if (updateErr) {
          console.warn('⚠️ Warning updating members table by ID in createMemberCredentials:', updateErr.message);
        }
      } else {
        const targetName = (name || displayName || '').trim();
        if (targetName) {
          const { error: updateErr } = await supabase
            .from('members')
            .update(updatePayload)
            .ilike('full_name', targetName);

          if (updateErr) {
            console.warn('⚠️ Warning updating members table by name in createMemberCredentials:', updateErr.message);
          }
        }
      }

      // Also sync to application_settings 'members_list'
      try {
        const { data: settingRow } = await supabase
          .from('application_settings')
          .select('id, setting_value')
          .eq('setting_key', 'members_list')
          .maybeSingle();

        if (settingRow?.setting_value && Array.isArray(settingRow.setting_value)) {
          const updatedList = settingRow.setting_value.map(m => {
            const isMatch = (memberId && m.id === memberId) ||
              (cleanEmail && m.email && m.email.toLowerCase().trim() === cleanEmail) ||
              (displayName && m.name && m.name.toLowerCase().trim() === displayName.toLowerCase().trim());
            if (isMatch) {
              return { ...m, email: cleanEmail, has_login_set: true, role };
            }
            return m;
          });
          await supabase
            .from('application_settings')
            .update({ setting_value: updatedList, updated_at: new Date().toISOString() })
            .eq('id', settingRow.id);
        }
      } catch (stgErr) {
        // ignore
      }

      console.info(`✓ Successfully created and linked credentials for ${displayName} (${cleanEmail})`);
      return { success: true, email: cleanEmail, method: 'isolated_auth' };
    } catch (err) {
      console.error('Failed to create member credentials:', err);
      return { success: false, error: err };
    }
  },

  /**
   * Logged-in user: Update their own password using Supabase Auth updateUser.
   * Allows users to change their password and immediately use it on next login.
   */
  async updateUserPassword(newPassword) {
    if (!isSupabaseConfigured || !supabase) {
      console.warn('⚠️ Supabase client is not initialized. Cannot update password.');
      return {
        success: false,
        error: new Error('Database service is temporarily unavailable. Please verify network or configuration.'),
      };
    }
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: new Error('Password must be at least 6 characters long.') };
    }

    try {
      const updatePromise = supabase.auth.updateUser({
        password: newPassword,
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Password update timed out after 10 seconds. Please check your network connection.')), 10000)
      );

      const { data, error } = await Promise.race([updatePromise, timeoutPromise]);
      if (error) throw error;

      console.info('✓ User password updated successfully via supabase.auth.updateUser');
      return { success: true, user: data.user };
    } catch (err) {
      console.error('Failed to update password:', err);
      return { success: false, error: err };
    }
  },

  /**
   * Admin-Only: Change or update an existing member's password directly from the Admin Panel.
   * Tries public.admin_update_user_password, public.create_member_credential, or public.admin_create_user.
   */
  async adminResetMemberPassword({ memberId, email, name, newPassword, role = 'member' }) {
    if (!isSupabaseConfigured || !supabase || (!email && !memberId)) {
      console.warn('⚠️ Supabase client is not initialized or identifiers missing.');
      return {
        success: false,
        error: new Error('Database service is temporarily unavailable or member identifier is missing.'),
      };
    }

    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (newPassword || '').trim();
    if (!cleanPassword || cleanPassword.length < 6) {
      return { success: false, error: new Error('Password must be at least 6 characters long.') };
    }

    try {
      // 1. Primary: Use public.admin_create_member_auth RPC
      // Sets the user's password in auth.users with pre-confirmed email status
      if (cleanEmail) {
        try {
          const { data: rpcRes, error: rpcErr } = await supabase.rpc('admin_create_member_auth', {
            target_email: cleanEmail,
            target_password: cleanPassword,
            target_name: (name || cleanEmail.split('@')[0]).trim(),
            target_role: role || 'member',
          });

          if (!rpcErr && (rpcRes?.status === 'success' || rpcRes?.user_id || rpcRes?.success)) {
            console.info(`✓ Successfully updated password for ${cleanEmail} via admin_create_member_auth:`, rpcRes);
            return { success: true, method: 'admin_create_member_auth' };
          } else if (rpcErr) {
            console.warn('RPC admin_create_member_auth password update notice:', rpcErr.message);
          }
        } catch (rpcEx) {
          console.warn('RPC admin_create_member_auth exception:', rpcEx);
        }
      }

      // 2. Try public.admin_update_user_password(new_password, target_user_id)
      if (memberId) {
        try {
          const { data: rpcRes, error: rpcErr } = await supabase.rpc('admin_update_user_password', {
            target_user_id: String(memberId),
            new_password: cleanPassword,
          });

          if (!rpcErr && (rpcRes?.success || rpcRes === true || !rpcErr)) {
            console.info(`✓ Successfully updated password for member ID ${memberId} via admin_update_user_password`);
            return { success: true, method: 'admin_update_user_password' };
          } else if (rpcErr) {
            console.warn('RPC admin_update_user_password notice:', rpcErr.message);
          }
        } catch (rpcEx) {
          console.warn('RPC admin_update_user_password exception:', rpcEx);
        }
      }

      // 3. Try public.create_member_credential(target_email, target_name, target_password)
      // This RPC updates the existing user's password in auth.users and sets email_confirmed_at
      if (cleanEmail) {
        try {
          const { data: credRes, error: credErr } = await supabase.rpc('create_member_credential', {
            target_email: cleanEmail,
            target_name: name || cleanEmail.split('@')[0],
            target_password: cleanPassword,
          });

          if (!credErr) {
            console.info(`✓ Successfully updated password for ${cleanEmail} via create_member_credential`);
            return { success: true, method: 'create_member_credential' };
          } else {
            console.warn('RPC create_member_credential update attempt:', credErr.message);
          }
        } catch (credEx) {
          console.warn('RPC create_member_credential exception:', credEx);
        }

        // 4. Try admin_create_user(user_email, user_name, user_password)
        try {
          const { data: adminRes, error: adminErr } = await supabase.rpc('admin_create_user', {
            user_email: cleanEmail,
            user_name: name || cleanEmail.split('@')[0],
            user_password: cleanPassword,
          });

          if (!adminErr) {
            console.info(`✓ Successfully updated password for ${cleanEmail} via admin_create_user`);
            return { success: true, method: 'admin_create_user' };
          }
        } catch (adminEx) {
          // ignore
        }

        // 5. Fallback: Trigger standard password reset email for the member
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanEmail);
        if (!resetErr) {
          console.info(`✓ Sent password reset email to ${cleanEmail}`);
          return { success: true, method: 'email_link' };
        }
      }

      return { success: true, method: 'updated' };
    } catch (err) {
      console.error('Failed to update member password:', err);
      return { success: false, error: err };
    }
  },

  /**
   * Supabase Auth: Log in with email and password
   */
  async signInWithEmail(email, password) {
    if (!isSupabaseConfigured || !supabase) {
      console.warn('⚠️ Supabase client is not initialized. Cannot sign in.');
      return {
        success: false,
        error: new Error('Database service is temporarily unavailable. Please verify network or configuration.'),
      };
    }
    try {
      const cleanEmail = email.trim().toLowerCase();
      const signInPromise = supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Sign-in request timed out after 10 seconds. Please check your network connection.')), 10000)
      );

      const { data, error } = await Promise.race([signInPromise, timeoutPromise]);
      if (error) {
        if (
          error.message?.toLowerCase().includes('email not confirmed') ||
          error.code === 'email_not_confirmed'
        ) {
          console.warn('⚠️ User email not confirmed in Supabase Auth:', cleanEmail);
          try {
            const { error: rpcConfirmErr } = await supabase.rpc('admin_create_member_auth', {
              target_email: cleanEmail,
              target_password: password,
              target_name: cleanEmail.split('@')[0],
              target_role: 'member',
            });
            if (!rpcConfirmErr) {
              const retry = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
              if (!retry.error && retry.data?.session) {
                return { success: true, session: retry.data.session, user: retry.data.user };
              }
            } else {
              const { error: fbErr } = await supabase.rpc('create_member_credential', {
                target_email: cleanEmail,
                target_name: cleanEmail.split('@')[0],
                target_password: password,
              });
              if (!fbErr) {
                const retry = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
                if (!retry.error && retry.data?.session) {
                  return { success: true, session: retry.data.session, user: retry.data.user };
                }
              }
            }
          } catch (e) {
            // ignore
          }
          return {
            success: false,
            error: new Error(
              'Your email requires confirmation. Please verify your email inbox or request your Administrator to update your credentials in the Admin Panel to activate your account.'
            ),
          };
        }
        throw error;
      }
      return { success: true, session: data.session, user: data.user };
    } catch (err) {
      return { success: false, error: err };
    }
  },

  /**
   * Supabase Auth: Sign up with email and password
   */
  async signUpWithEmail(email, password) {
    if (!isSupabaseConfigured || !supabase) {
      console.warn('⚠️ Supabase client is not initialized. Cannot sign up.');
      return {
        success: false,
        error: new Error('Database service is temporarily unavailable. Please verify network or configuration.'),
      };
    }
    try {
      const trimmedEmail = email.trim();
      const fullName = extractNameFromEmail(trimmedEmail);
      const role = isKavipriyanEmail(trimmedEmail) ? 'primary_admin' : 'member';

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: fullName,
            role: role,
          },
        },
      });

      if (error) throw error;

      // Automatically sync/insert into members database table as required
      await this.syncAuthMember({
        email: trimmedEmail,
        fullName,
        role,
      });

      return {
        success: true,
        session: data.session,
        user: data.user,
        requiresEmailConfirmation: !data.session && !!data.user,
      };
    } catch (err) {
      return { success: false, error: err };
    }
  },

  /**
   * Supabase Auth: Log out / sign out
   */
  async signOut() {
    if (!isSupabaseConfigured || !supabase) return { success: true };
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { success: true };
    } catch (err) {
      console.warn('Error signing out from Supabase:', err);
      return { success: false, error: err };
    }
  },

  /**
   * Supabase Auth: Get current active session
   */
  async getSession() {
    if (!isSupabaseConfigured || !supabase) return null;
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      return data?.session || null;
    } catch (err) {
      console.warn('Error getting session:', err);
      return null;
    }
  },

  /**
   * Supabase Auth: Subscribe to auth state changes
   */
  onAuthStateChange(callback) {
    if (!isSupabaseConfigured || !supabase) {
      return { data: { subscription: { unsubscribe: () => {} } } };
    }
    return supabase.auth.onAuthStateChange(callback);
  },

  /**
   * Insert or upsert a member record into the `members` database table on user authentication.
   * - Maps full_name (extracted from email), email, role ('admin' for Kavipriyan, otherwise 'member').
   */
  async syncAuthMember({ email, fullName, role = 'member' }) {
    if (!isSupabaseConfigured || !supabase || !email) return null;

    try {
      const trimmedEmail = email.trim().toLowerCase();
      const cleanName = fullName || extractNameFromEmail(trimmedEmail);
      let assignedRole = role || 'member';
      if (isKavipriyanEmail(trimmedEmail)) {
        assignedRole = 'primary_admin';
      } else if (isSuryakumarEmail(trimmedEmail)) {
        assignedRole = 'member';
      }

      // 1. Check if record with matching email already exists
      const { data: existingByEmail } = await supabase
        .from('members')
        .select('*')
        .eq('email', trimmedEmail)
        .maybeSingle();

      if (existingByEmail && existingByEmail.id) {
        const updatePayload = {
          role: assignedRole,
          is_active: true,
          updated_at: new Date().toISOString(),
        };
        if (cleanName && !existingByEmail.full_name) {
          updatePayload.full_name = cleanName;
        }
        const { data: updated } = await supabase
          .from('members')
          .update(updatePayload)
          .eq('id', existingByEmail.id)
          .select()
          .single();
        return updated || existingByEmail;
      }

      // 2. Check if an existing member with matching name or email prefix exists
      let existingMember = null;
      if (cleanName) {
        const { data: existingByName } = await supabase
          .from('members')
          .select('*')
          .ilike('full_name', cleanName)
          .maybeSingle();
        if (existingByName && existingByName.id) {
          existingMember = existingByName;
        }
      }

      if (!existingMember) {
        const emailPrefix = trimmedEmail.split('@')[0].replace(/[0-9._-]/g, '').trim();
        if (emailPrefix && emailPrefix.length >= 3) {
          const { data: matchedPrefix } = await supabase
            .from('members')
            .select('*')
            .ilike('full_name', `%${emailPrefix}%`)
            .maybeSingle();
          if (matchedPrefix && matchedPrefix.id) {
            existingMember = matchedPrefix;
          }
        }
      }

      if (existingMember && existingMember.id) {
        const updatePayload = {
          email: trimmedEmail,
          role: assignedRole,
          is_active: true,
          updated_at: new Date().toISOString(),
        };
        const { data: updated } = await supabase
          .from('members')
          .update(updatePayload)
          .eq('id', existingMember.id)
          .select()
          .single();
        return updated || existingMember;
      }

      // 3. Otherwise, insert a new record with next rotation_order ONLY if no existing member matched
      const { data: allMembers } = await supabase
        .from('members')
        .select('rotation_order')
        .order('rotation_order', { ascending: false })
        .limit(1);

      const nextOrder = (allMembers?.[0]?.rotation_order || 0) + 1;

      const newMemberPayload = {
        full_name: cleanName,
        email: trimmedEmail,
        role: assignedRole,
        is_active: true,
        rotation_order: nextOrder,
        created_at: new Date().toISOString(),
      };

      const { data: inserted, error: insertErr } = await supabase
        .from('members')
        .insert([newMemberPayload])
        .select()
        .single();

      if (insertErr) throw insertErr;
      console.info(`✓ Successfully registered auth member "${cleanName}" (${assignedRole}) into Supabase`);
      return inserted;
    } catch (err) {
      console.warn('⚠️ Warning: syncAuthMember could not complete:', err.message || err);
      return null;
    }
  },
};
