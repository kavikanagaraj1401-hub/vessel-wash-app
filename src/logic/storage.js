/**
 * LocalStorage and Data Persistence for Vessel Washing App
 * Seeded with source of truth data from `new_vessel_washing_rotation(Timetable).csv`
 */
import {
  isKavipriyan,
  isSuryakumar,
  isArun,
  isTestMember,
  isInactiveMember,
  resolveMemberTenure,
  getCanonicalMemberKey,
  ARUN_MEMBER_ID,
  CORE_MEMBER_DEFS,
} from './authUtils.js';

export const INITIAL_MEMBERS = [
  {
    id: 'm1',
    code: 'M1',
    name: 'Kavipriyan',
    email: 'kavipriyan@vesselwash.app',
    role: 'primary_admin',
    rotation_order: 1,
    has_login_set: true,
    status: 'active',
    memberType: 'permanent',
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'm2',
    code: 'M2',
    name: 'Marudhu',
    email: 'marudhu@vesselwash.app',
    role: 'member',
    rotation_order: 2,
    has_login_set: true,
    status: 'active',
    memberType: 'permanent',
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'm3',
    code: 'M3',
    name: 'Suryakumar',
    email: 'suryakumar@vesselwash.app',
    role: 'member',
    rotation_order: 3,
    has_login_set: true,
    status: 'active',
    memberType: 'permanent',
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'm4',
    code: 'M4',
    name: 'Ponneelan',
    email: 'ponneelan@vesselwash.app',
    role: 'member',
    rotation_order: 4,
    has_login_set: true,
    status: 'active',
    memberType: 'permanent',
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: 'm5',
    code: 'M5',
    name: 'Perumal',
    email: 'perumal@vesselwash.app',
    role: 'member',
    rotation_order: 5,
    has_login_set: true,
    status: 'active',
    memberType: 'permanent',
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  },
  {
    id: ARUN_MEMBER_ID,
    code: 'M6',
    name: 'Arun',
    email: 'arun@vesselwash.app',
    role: 'member',
    rotation_order: 6,
    has_login_set: true,
    status: 'active',
    memberType: 'permanent',
    createdAt: '2026-09-01T00:00:00.000Z',
    updatedAt: '2026-09-01T00:00:00.000Z',
  },
];

/**
 * Generates days configuration for September 2026 (30 days)
 * Populated with historical data from `new_vessel_washing_rotation(Timetable).csv` (Sep 1 to Sep 16).
 * Sep 17 and Sep 18 (Today) onwards are clean and ready for live continuation.
 */
export function generateInitialMonthConfig() {
  const days = [];

  for (let day = 1; day <= 30; day++) {
    const dayStr = String(day).padStart(2, '0');
    const dateStr = `2026-09-${dayStr}`;
    const dateObj = new Date(2026, 8, day); // 8 is Sept

    // Default: Both lunch and dinner are UNAVAILABLE
    let lunchProvided = false;
    let dinnerProvided = false;
    let lunchWashers = 1;
    let lunchEaters = [];
    let dinnerEaters = [];

    // Historical records from `new_vessel_washing_rotation(Timetable).csv`
    if (day === 1) {
      // 01-Sep: Dinner came from hotel, no vessels
      dinnerProvided = true;
      dinnerEaters = [];
    } else if (day === 4) {
      // 04-Sep: Lunch (2 washers), all 5 ate
      lunchProvided = true;
      lunchWashers = 2;
      lunchEaters = ['m1', 'm2', 'm3', 'm4', 'm5'];
    } else if (day === 6) {
      // 06-Sep: Lunch (1 washer), Kavipriyan, Ponneelan, Suryakumar
      lunchProvided = true;
      lunchWashers = 1;
      lunchEaters = ['m1', 'm4', 'm5'];
    } else if (day === 8) {
      // 08-Sep: Dinner (1 washer), all 5 ate
      dinnerProvided = true;
      dinnerEaters = ['m1', 'm2', 'm3', 'm4', 'm5'];
    } else if (day === 9) {
      // 09-Sep: Dinner (1 washer), all 5 ate
      dinnerProvided = true;
      dinnerEaters = ['m1', 'm2', 'm3', 'm4', 'm5'];
    } else if (day === 10) {
      // 10-Sep: Dinner (1 washer), all 5 ate
      dinnerProvided = true;
      dinnerEaters = ['m1', 'm2', 'm3', 'm4', 'm5'];
    } else if (day === 15) {
      // 15-Sep: Lunch (1 washer), Kavipriyan, Marudhu, Ponneelan
      lunchProvided = true;
      lunchWashers = 1;
      lunchEaters = ['m1', 'm2', 'm4'];
    } else if (day === 16) {
      // 16-Sep: Dinner (1 washer), Kavipriyan, Ponneelan, Suryakumar
      dinnerProvided = true;
      dinnerEaters = ['m1', 'm4', 'm5'];
    } else if (day === 20) {
      // 20-Sep: Lunch (1 washer), Kavipriyan, Marudhu, Suryakumar
      lunchProvided = true;
      lunchWashers = 1;
      lunchEaters = ['m1', 'm2', 'm5'];
    } else if (day === 21) {
      // 21-Sep: Dinner (1 washer), all 5 ate
      dinnerProvided = true;
      dinnerEaters = ['m1', 'm2', 'm3', 'm4', 'm5'];
    } else if (day === 22) {
      // 22-Sep: Dinner (1 washer), all 5 ate (Last wash before pause)
      dinnerProvided = true;
      dinnerEaters = ['m1', 'm2', 'm3', 'm4', 'm5'];
    }

    days.push({
      date: dateStr,
      dayNumber: day,
      dayOfWeek: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
      lunchProvided,
      lunchWashers,
      dinnerProvided,
      lunchEaters,
      dinnerEaters,
    });
  }

  return days;
}

// Initial Attendance Logs from `new_vessel_washing_rotation(Timetable).csv`
export const INITIAL_ATTENDANCE_LOGS = [
  {
    id: 'att-2026-09-04-lunch-1',
    slotId: '2026-09-04-lunch-1',
    date: '2026-09-04',
    meal: 'lunch',
    slotIndex: 1,
    memberId: 'm1',
    memberName: 'Kavipriyan',
    status: 'present',
    markedAt: '2026-09-04T13:30:00.000Z',
    remarks: 'Lunch Washer 1',
  },
  {
    id: 'att-2026-09-04-lunch-2',
    slotId: '2026-09-04-lunch-2',
    date: '2026-09-04',
    meal: 'lunch',
    slotIndex: 2,
    memberId: 'm2',
    memberName: 'Marudhu',
    status: 'present',
    markedAt: '2026-09-04T13:32:00.000Z',
    remarks: 'Instead of Marudhu -> Suryakumar Washed',
  },
  {
    id: 'att-2026-09-06-lunch-1',
    slotId: '2026-09-06-lunch-1',
    date: '2026-09-06',
    meal: 'lunch',
    slotIndex: 1,
    memberId: 'm4',
    memberName: 'Ponneelan',
    status: 'present',
    markedAt: '2026-09-06T13:45:00.000Z',
    remarks: 'Instead of Ponneelan -> Suryakumar Washed',
  },
  {
    id: 'att-2026-09-08-dinner-1',
    slotId: '2026-09-08-dinner-1',
    date: '2026-09-08',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm5',
    memberName: 'Perumal',
    status: 'present',
    markedAt: '2026-09-08T20:45:00.000Z',
    remarks: 'Dinner Washer',
  },
  {
    id: 'att-2026-09-09-dinner-1',
    slotId: '2026-09-09-dinner-1',
    date: '2026-09-09',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm3',
    memberName: 'Suryakumar',
    status: 'present',
    markedAt: '2026-09-09T20:50:00.000Z',
    remarks: 'Instead of Suryakumar -> Marudhu Washed',
  },
  {
    id: 'att-2026-09-10-dinner-1',
    slotId: '2026-09-10-dinner-1',
    date: '2026-09-10',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm1',
    memberName: 'Kavipriyan',
    status: 'present',
    markedAt: '2026-09-10T20:40:00.000Z',
    remarks: 'Dinner Washer',
  },
  {
    id: 'att-2026-09-15-lunch-1',
    slotId: '2026-09-15-lunch-1',
    date: '2026-09-15',
    meal: 'lunch',
    slotIndex: 1,
    memberId: 'm2',
    memberName: 'Marudhu',
    status: 'present',
    markedAt: '2026-09-15T13:40:00.000Z',
    remarks: 'Lunch Washer',
  },
  {
    id: 'att-2026-09-16-dinner-1',
    slotId: '2026-09-16-dinner-1',
    date: '2026-09-16',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm4',
    memberName: 'Ponneelan',
    status: 'present',
    markedAt: '2026-09-16T20:30:00.000Z',
    remarks: 'Dinner Washer',
  },
  {
    id: 'att-2026-09-20-lunch-1',
    slotId: '2026-09-20-lunch-1',
    date: '2026-09-20',
    meal: 'lunch',
    slotIndex: 1,
    memberId: 'm3',
    memberName: 'Suryakumar',
    status: 'present',
    markedAt: '2026-09-20T13:40:00.000Z',
    remarks: 'Lunch Washer',
  },
  {
    id: 'att-2026-09-21-dinner-1',
    slotId: '2026-09-21-dinner-1',
    date: '2026-09-21',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm5',
    memberName: 'Perumal',
    status: 'present',
    markedAt: '2026-09-21T20:30:00.000Z',
    remarks: 'Dinner Washer',
  },
  {
    id: 'att-2026-09-22-dinner-1',
    slotId: '2026-09-22-dinner-1',
    date: '2026-09-22',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm1',
    memberName: 'Kavipriyan',
    status: 'present',
    markedAt: '2026-09-22T20:40:00.000Z',
    remarks: 'Dinner Washer',
  },
  {
    id: 'att-2026-11-18-dinner-1',
    slotId: '2026-11-18-dinner-1',
    date: '2026-11-18',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm1',
    memberName: 'Kavipriyan',
    status: 'present',
    markedAt: '2026-11-18T21:30:00.000Z',
    remarks: 'Washed by Kavipriyan',
    markedBy: 'Kavipriyan',
  },
  {
    id: 'att-2026-11-19-dinner-1',
    slotId: '2026-11-19-dinner-1',
    date: '2026-11-19',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm2',
    memberName: 'Marudhu',
    status: 'present',
    markedAt: '2026-11-19T21:30:00.000Z',
    remarks: 'Washed by Marudhu',
    markedBy: 'Marudhu',
  },
  {
    id: 'att-2026-11-23-dinner-1',
    slotId: '2026-11-23-dinner-1',
    date: '2026-11-23',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm5',
    memberName: 'Perumal',
    status: 'present',
    markedAt: '2026-11-23T21:30:00.000Z',
    remarks: 'Washed by Perumal',
    markedBy: 'Perumal',
  },
  {
    id: 'att-2026-11-25-dinner-1',
    slotId: '2026-11-25-dinner-1',
    date: '2026-11-25',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm4',
    memberName: 'Ponneelan',
    status: 'present',
    markedAt: '2026-11-25T21:30:00.000Z',
    remarks: 'Washed by Ponneelan',
    markedBy: 'Ponneelan',
  },
  {
    id: 'att-2026-11-26-dinner-1',
    slotId: '2026-11-26-dinner-1',
    date: '2026-11-26',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm3',
    memberName: 'Suryakumar',
    status: 'present',
    markedAt: '2026-11-26T21:30:00.000Z',
    remarks: 'Washed by Suryakumar (Prior cycle completed)',
    markedBy: 'Suryakumar',
  },
  {
    id: 'att-2026-11-27-dinner-1',
    slotId: '2026-11-27-dinner-1',
    date: '2026-11-27',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm2',
    memberName: 'Marudhu',
    status: 'present',
    markedAt: '2026-11-27T21:30:00.000Z',
    remarks: 'Washed by Marudhu (Kavipriyan unavailable at cycle start)',
    markedBy: 'Marudhu',
  },
  {
    id: 'att-2026-11-29-lunch-1',
    slotId: '2026-11-29-lunch-1',
    date: '2026-11-29',
    meal: 'lunch',
    slotIndex: 1,
    memberId: 'm5',
    memberName: 'Perumal',
    status: 'present',
    markedAt: '2026-11-29T13:30:00.000Z',
    remarks: 'Washed by Perumal for Lunch (Dinner no food)',
    markedBy: 'Perumal',
  },
  {
    id: 'att-2026-11-30-dinner-1',
    slotId: '2026-11-30-dinner-1',
    date: '2026-11-30',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm1',
    memberName: 'Kavipriyan',
    status: 'present',
    markedAt: '2026-11-30T21:30:00.000Z',
    remarks: 'Washed by Kavipriyan (Became available in current cycle)',
    markedBy: 'Kavipriyan',
  },
  {
    id: 'att-2026-12-07-dinner-1',
    slotId: '2026-12-07-dinner-1',
    date: '2026-12-07',
    meal: 'dinner',
    slotIndex: 1,
    memberId: 'm1',
    memberName: 'Kavipriyan',
    status: 'present',
    markedAt: '2026-12-07T21:30:00.000Z',
    remarks: 'Washed by Kavipriyan',
    markedBy: 'Kavipriyan',
  },
];

export const INITIAL_ACTIVITY_LOGS = [
  {
    id: 'act-init-1',
    timestamp: '2026-09-01T09:00:00.000Z',
    actorId: 'm1',
    actorName: 'Kavipriyan',
    actorCode: 'M1',
    isAdmin: true,
    actionType: 'SYSTEM_SETUP',
    category: 'system',
    title: 'Rotation System Initialized',
    details: 'Initial queue configured in alphabetical order: Kavipriyan, Marudhu, Perumal, Ponneelan, Suryakumar.',
    targetDate: '2026-09-01',
  },
  {
    id: 'act-init-2',
    timestamp: '2026-09-16T21:00:00.000Z',
    actorId: 'm1',
    actorName: 'Kavipriyan',
    actorCode: 'M1',
    isAdmin: true,
    actionType: 'TIMETABLE_IMPORT',
    category: 'system',
    title: 'Historical Rotation Data Imported',
    details: 'Verified attendance from Excel Timetable (1-Sep to 16-Sep) imported successfully.',
    targetDate: '2026-09-16',
  },
  {
    id: 'act-init-3',
    timestamp: '2026-09-21T09:30:00.000Z',
    actorId: 'm1',
    actorName: 'Kavipriyan',
    actorCode: 'M1',
    isAdmin: true,
    actionType: 'ADMIN_ASSIGNED',
    category: 'member',
    title: 'Admin Role Assigned',
    details: 'Kavipriyan (Member 1) designated as Admin with exclusive edit and management permissions.',
    targetDate: '2026-09-21',
  },
];

const STORAGE_KEYS = {
  MEMBERS: 'vw_app_members_v4',
  DAYS_CONFIG: 'vw_app_days_config_v4',
  ATTENDANCE: 'vw_app_attendance_logs_v4',
  INITIAL_QUEUE: 'vw_app_initial_queue_v4',
  ACTIVITY_LOGS: 'vw_app_activity_logs_v4',
  ADMIN_IDS: 'vw_app_admin_ids_v1',
  BILLS: 'vw_app_reimbursement_bills_v1',
};

export const storage = {
  getAdminUserIds() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ADMIN_IDS);
      const parsed = data ? JSON.parse(data) : ['m1'];
      const arr = Array.isArray(parsed) ? parsed : ['m1'];
      // Enforce Kavipriyan (m1) is permanent Primary Admin; Suryakumar is strictly standard member
      const clean = ['m1', ...arr.filter(id => id !== 'm1' && !isSuryakumar(id))].slice(0, 2);
      return clean;
    } catch (e) {
      return ['m1'];
    }
  },
  saveAdminUserIds(adminIds) {
    try {
      if (typeof localStorage === 'undefined') return;
      const arr = Array.isArray(adminIds) ? adminIds : ['m1'];
      const clean = ['m1', ...arr.filter(id => id !== 'm1' && !isSuryakumar(id))].slice(0, 2);
      localStorage.setItem(STORAGE_KEYS.ADMIN_IDS, JSON.stringify(clean));
    } catch (e) {
      // ignore
    }
  },

  getMembers() {
    try {
      if (typeof localStorage === 'undefined') return INITIAL_MEMBERS;
      const data = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      const list = data ? JSON.parse(data) : INITIAL_MEMBERS;
      return normalizeStoredMembers(list);
    } catch (e) {
      return INITIAL_MEMBERS;
    }
  },
  saveMembers(members) {
    try {
      if (typeof localStorage === 'undefined') return;
      const clean = normalizeStoredMembers(members);
      localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(clean));
    } catch (e) {
      // ignore
    }
  },

  getDaysConfig() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.DAYS_CONFIG);
      return data ? JSON.parse(data) : generateInitialMonthConfig();
    } catch (e) {
      return generateInitialMonthConfig();
    }
  },
  saveDaysConfig(days) {
    localStorage.setItem(STORAGE_KEYS.DAYS_CONFIG, JSON.stringify(days));
  },

  getAttendanceLogs() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
      return data ? JSON.parse(data) : INITIAL_ATTENDANCE_LOGS;
    } catch (e) {
      return INITIAL_ATTENDANCE_LOGS;
    }
  },
  saveAttendanceLogs(logs) {
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(logs));
  },

  getInitialQueue() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.INITIAL_QUEUE);
      return data ? JSON.parse(data) : INITIAL_MEMBERS.map(m => m.id);
    } catch (e) {
      return INITIAL_MEMBERS.map(m => m.id);
    }
  },
  saveInitialQueue(queue) {
    localStorage.setItem(STORAGE_KEYS.INITIAL_QUEUE, JSON.stringify(queue));
  },

  getActivityLogs() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOGS);
      return data ? JSON.parse(data) : INITIAL_ACTIVITY_LOGS;
    } catch (e) {
      return INITIAL_ACTIVITY_LOGS;
    }
  },
  saveActivityLogs(logs) {
    localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify(logs));
  },

  getReimbursementBills() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BILLS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  },
  saveReimbursementBills(bills) {
    localStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills));
  },
  generateNextReceiptId(bills = []) {
    let maxNum = 0;
    if (Array.isArray(bills)) {
      for (const bill of bills) {
        if (bill && bill.receiptId) {
          const cleanStr = String(bill.receiptId).replace('#', '').trim();
          const num = parseInt(cleanStr, 10);
          if (!isNaN(num) && num > maxNum) {
            maxNum = num;
          }
        }
      }
    }
    const nextNum = maxNum + 1;
    return `#${String(nextNum).padStart(5, '0')}`;
  },

  resetToDefault() {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    localStorage.removeItem('vw_app_members_v3');
    localStorage.removeItem('vw_app_days_config_v3');
    localStorage.removeItem('vw_app_attendance_logs_v3');
    localStorage.removeItem('vw_app_initial_queue_v3');
    localStorage.removeItem('vw_app_members_v2');
    localStorage.removeItem('vw_app_days_config_v2');
    localStorage.removeItem('vw_app_attendance_logs_v2');
    localStorage.removeItem('vw_app_initial_queue_v2');
  },
};

export const generateNextReceiptId = storage.generateNextReceiptId;

export function logActivityAction(title, details = '', category = 'general', actionType = 'USER_ACTION', options = {}) {
  try {
    const logs = storage.getActivityLogs() || [];
    const newLog = {
      id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toISOString(),
      actorId: options.actorId || 'system',
      actorName: options.actorName || 'User',
      actorCode: options.actorCode || '',
      isAdmin: Boolean(options.isAdmin),
      actionType: actionType || (category ? `${String(category).toUpperCase()}_ACTION` : 'USER_ACTION'),
      category: category || 'general',
      title: title || 'Activity Logged',
      details: String(details || ''),
      targetDate: options.targetDate || new Date().toISOString().split('T')[0],
    };
    storage.saveActivityLogs([newLog, ...logs]);
    return newLog;
  } catch (err) {
    console.warn('[ActivityLogger] Safe activity log failed:', err);
    return null;
  }
}

function normalizeStoredMembers(list) {
  if (!Array.isArray(list) || list.length === 0) return INITIAL_MEMBERS;
  const defByKey = new Map(CORE_MEMBER_DEFS.map(d => [d.key, d]));

  const filtered = list.filter(m => m && !isTestMember(m) && !isInactiveMember(m));
  const merged = [...filtered];

  INITIAL_MEMBERS.forEach(seedMem => {
    const seedKey = getCanonicalMemberKey(seedMem);
    const exists = merged.some(m => (seedKey && getCanonicalMemberKey(m) === seedKey));
    if (!exists) {
      merged.push({ ...seedMem });
    }
  });

  const seenKeys = new Set();
  const normalized = [];

  for (const m of merged) {
    const cKey = getCanonicalMemberKey(m);
    if (cKey) {
      if (seenKeys.has(cKey)) continue;
      seenKeys.add(cKey);
    }
    const def = cKey ? defByKey.get(cKey) : null;
    const normalizedRole = isKavipriyan(m) ? 'primary_admin' : (isSuryakumar(m) ? 'member' : (m.role || def?.role || 'member'));
    const tenure = resolveMemberTenure(m);
    if (def) {
      normalized.push({
        ...m,
        id: def.id ? def.id : (m.id === 'm3' || m.id === 'm5' ? def.key : (m.id || def.key)),
        code: def.code,
        name: def.name,
        email: m.email || def.email || null,
        rotation_order: def.rotation_order,
        role: normalizedRole,
        memberType: tenure,
        tenure_type: tenure,
        is_temporary: tenure === 'temporary',
        status: 'active',
      });
    } else {
      normalized.push({
        ...m,
        role: normalizedRole,
        memberType: tenure,
        tenure_type: tenure,
        is_temporary: tenure === 'temporary',
      });
    }
  }

  return normalized.sort((a, b) => (a.rotation_order || 999) - (b.rotation_order || 999));
}

const VERIFIED_HISTORICAL_SLOTS = [
  { date: '2026-11-18', meal: 'dinner', memberKey: 'm1', memberName: 'Kavipriyan', remarks: 'Washed by Kavipriyan' },
  { date: '2026-11-19', meal: 'dinner', memberKey: 'm2', memberName: 'Marudhu', remarks: 'Washed by Marudhu' },
  { date: '2026-11-23', meal: 'dinner', memberKey: 'm5', memberName: 'Perumal', remarks: 'Washed by Perumal' },
  { date: '2026-11-25', meal: 'dinner', memberKey: 'm4', memberName: 'Ponneelan', remarks: 'Washed by Ponneelan' },
  { date: '2026-11-26', meal: 'dinner', memberKey: 'm3', memberName: 'Suryakumar', remarks: 'Washed by Suryakumar (Prior cycle completed)' },
  { date: '2026-11-27', meal: 'dinner', memberKey: 'm2', memberName: 'Marudhu', remarks: 'Washed by Marudhu (Kavipriyan unavailable at cycle start)' },
  { date: '2026-11-29', meal: 'lunch', memberKey: 'm5', memberName: 'Perumal', remarks: 'Washed by Perumal for Lunch (Dinner no food)' },
  { date: '2026-11-30', meal: 'dinner', memberKey: 'm1', memberName: 'Kavipriyan', remarks: 'Washed by Kavipriyan (Became available in current cycle)' },
  { date: '2026-12-07', meal: 'dinner', memberKey: 'm1', memberName: 'Kavipriyan', remarks: 'Washed by Kavipriyan' },
];

const NO_WASH_SLOTS = new Set([
  '2026-11-27_lunch',
  '2026-11-28_lunch',
  '2026-11-28_dinner',
  '2026-11-29_dinner',
  '2026-11-30_lunch',
]);

/**
 * Ensures verified historical wash records (Nov 26 Suryakumar M3, Nov 27 Marudhu M2 alone,
 * Nov 29 Lunch Perumal M5, Nov 30 Kavipriyan M1) are present and aligned without stale records.
 */
export function ensureVerifiedHistoricalLogs(logs = [], todayDateStr = '', members = []) {
  const keyToActualId = new Map();
  if (Array.isArray(members)) {
    members.forEach(m => {
      const k = getCanonicalMemberKey(m);
      if (k && m.id && !keyToActualId.has(k)) keyToActualId.set(k, m.id);
    });
  }

  let result = (Array.isArray(logs) ? logs : []).filter(l => {
    if (!l || l.date === '2026-11-24') return false;
    if (NO_WASH_SLOTS.has(`${l.date}_${l.meal}`)) return false;
    return true;
  });

  const verifiedMap = new Map(
    VERIFIED_HISTORICAL_SLOTS
      .filter(v => !todayDateStr || v.date < todayDateStr)
      .map(v => [`${v.date}_${v.meal}`, v])
  );

  result = result.filter(l => {
    const expected = verifiedMap.get(`${l.date}_${l.meal}`);
    if (!expected) return true;
    const expectedId = keyToActualId.get(expected.memberKey) || expected.memberKey;
    const logKey = getCanonicalMemberKey({ id: l.memberId, name: l.memberName });
    return l.memberId === expectedId || logKey === expected.memberKey;
  });

  VERIFIED_HISTORICAL_SLOTS.forEach(entry => {
    if (todayDateStr && entry.date >= todayDateStr) return;
    const resolvedId = keyToActualId.get(entry.memberKey) || entry.memberKey;
    const exists = result.some(l => {
      if (l.date !== entry.date || l.meal !== entry.meal) return false;
      const logKey = getCanonicalMemberKey({ id: l.memberId, name: l.memberName });
      return l.memberId === resolvedId || logKey === entry.memberKey;
    });
    if (!exists) {
      result.push({
        id: `att-${entry.date}-${entry.meal}-1`,
        slotId: `${entry.date}-${entry.meal}-1`,
        date: entry.date,
        meal: entry.meal,
        slotIndex: 1,
        memberId: resolvedId,
        memberName: entry.memberName,
        status: 'present',
        markedAt: `${entry.date}T${entry.meal === 'lunch' ? '13:30:00.000Z' : '21:30:00.000Z'}`,
        remarks: entry.remarks,
        markedBy: entry.memberName,
      });
    }
  });

  return result;
}

