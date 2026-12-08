import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { TopAppBar } from './components/navigation/TopAppBar';
import { BottomNav } from './components/navigation/BottomNav';
import { SettingsModal } from './components/common/SettingsModal';
import { GentleReminderBanner } from './components/common/GentleReminderBanner';

import { TodayScreen } from './screens/TodayScreen';
import { ActivityScreen } from './screens/ActivityScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { MembersScreen } from './screens/MembersScreen';
import { BillScreen } from './screens/BillScreen';
import { AuthScreen } from './components/auth/AuthScreen';
import {
  extractNameFromEmail,
  extractUsername,
  isKavipriyanEmail,
  isKavipriyan,
  isSuryakumar,
  isSuryakumarEmail,
  isArun,
  isArunEmail,
  isTestMember,
  isInactiveMember,
  resolveMemberTenure,
  resolveMemberUuid,
  ARUN_MEMBER_ID,
  getNextMemberSequence,
} from './logic/authUtils';

import { storage, INITIAL_MEMBERS, INITIAL_ATTENDANCE_LOGS, ensureVerifiedHistoricalLogs } from './logic/storage';
import { logActivityAction as defaultLogActivityAction, safeLogActivity } from './logic/activityLogger';
import {
  computeMonthRotation,
  insertNewMemberIntoQueue,
  assignSlot,
  assignLunchPair,
  getStandardCycleOrder,
} from './logic/rotationEngine';
import {
  getTodayDateStr,
  formatHeaderDate,
  ensureDaysCoverDate,
  ensureMultiYearCoverage,
} from './logic/dateUtils';
import { notificationService } from './services/notificationService';
import { supabaseService, mergeDatabaseBillsWithMetadata } from './services/supabaseService';
import { isSupabaseConfigured } from './services/supabaseClient';

const VALID_TABS = ['today', 'members', 'bill', 'history', 'activity'];

function getInitialNavState() {
  try {
    const rawHash = (window.location.hash || '').replace(/^#\/?/, '').toLowerCase().trim();
    if (rawHash === 'settings') {
      const savedTab = sessionStorage.getItem('vw_active_tab');
      return {
        tab: VALID_TABS.includes(savedTab) ? savedTab : 'today',
        settings: true,
      };
    }
    if (VALID_TABS.includes(rawHash)) {
      return { tab: rawHash, settings: false };
    }
    const saved = sessionStorage.getItem('vw_active_tab');
    if (VALID_TABS.includes(saved)) {
      return { tab: saved, settings: false };
    }
  } catch {
    // ignore
  }
  return { tab: 'today', settings: false };
}

export default function App() {
  const initialNav = useMemo(() => getInitialNavState(), []);
  const [activeTab, setActiveTab] = useState(initialNav.tab); // 'today' | 'members' | 'bill' | 'history' | 'activity'
  const [settingsOpen, setSettingsOpen] = useState(initialNav.settings);

  const handleTabChange = useCallback((tab) => {
    if (!VALID_TABS.includes(tab)) return;
    setActiveTab(tab);
    setSettingsOpen(false);
    try {
      sessionStorage.setItem('vw_active_tab', tab);
      window.history.replaceState(null, '', `#${tab}`);
    } catch {
      // ignore
    }
  }, []);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpen(true);
    try {
      window.history.replaceState(null, '', '#settings');
    } catch {
      // ignore
    }
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
    try {
      const currentTab = sessionStorage.getItem('vw_active_tab') || activeTab || 'today';
      window.history.replaceState(null, '', `#${currentTab}`);
    } catch {
      // ignore
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      if (!window.location.hash) {
        window.history.replaceState(null, '', settingsOpen ? '#settings' : `#${activeTab}`);
      }
    } catch {}

    const onHashChange = () => {
      const rawHash = (window.location.hash || '').replace(/^#\/?/, '').toLowerCase().trim();
      if (rawHash === 'settings') {
        setSettingsOpen(true);
      } else if (VALID_TABS.includes(rawHash)) {
        setActiveTab(rawHash);
        setSettingsOpen(false);
        try {
          sessionStorage.setItem('vw_active_tab', rawHash);
        } catch {}
      }
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [activeTab, settingsOpen]);

  // Dynamic Live Today date (resolves to user's real current date, e.g. 2026-09-23)
  const actualTodayDateStr = useMemo(() => getTodayDateStr(), []);

  // Dynamic Selected Date (defaults to live today)
  const [selectedDateStr, setSelectedDateStr] = useState(actualTodayDateStr);

  // Supabase Authentication Session State
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Admin Mode override state
  const [isAdminMode, setIsAdminMode] = useState(() => {
    try {
      const saved = localStorage.getItem('vw_admin_mode');
      return saved !== null ? saved === 'true' : true;
    } catch {
      return true;
    }
  });

  const handleToggleAdminMode = (enabled) => {
    setIsAdminMode(enabled);
    try {
      localStorage.setItem('vw_admin_mode', String(enabled));
    } catch {
      // ignore
    }
  };

  // Application Persistent State
  const [members, setMembers] = useState(() => storage.getMembers());
  const [daysConfig, setDaysConfig] = useState(() => {
    const initialDays = storage.getDaysConfig();
    return ensureMultiYearCoverage(initialDays, actualTodayDateStr);
  });
  const [attendanceLogs, setAttendanceLogs] = useState(() => {
    let loaded = storage.getAttendanceLogs() || [];

    // Ensure all baseline historical wash records from INITIAL_ATTENDANCE_LOGS are present
    const existingKeys = new Set(loaded.map(l => l.id || `${l.date}-${l.meal}-${l.memberId}`));
    INITIAL_ATTENDANCE_LOGS.forEach(l => {
      const key = l.id || `${l.date}-${l.meal}-${l.memberId}`;
      if (!existingKeys.has(key) && l.date !== '2026-11-24') {
        loaded.push(l);
        existingKeys.add(key);
      }
    });

    loaded = ensureVerifiedHistoricalLogs(loaded, actualTodayDateStr, storage.getMembers());
    // Never allow an unconfirmed pre-seeded log for today
    loaded = loaded.filter(l => l.date !== actualTodayDateStr || l.manuallyMarked === true);
    storage.saveAttendanceLogs(loaded);
    return loaded;
  });
  const [initialQueue, setInitialQueue] = useState(() => storage.getInitialQueue());
  const [activityLogs, setActivityLogs] = useState(() => storage.getActivityLogs());
  const [adminUserIds, setAdminUserIds] = useState(() => storage.getAdminUserIds());
  const [bills, setBills] = useState(() => storage.getReimbursementBills());

  const unsubscribeRealtimeRef = useRef(null);
  const lastLocalEditTimeRef = useRef(0);
  const syncTimeoutRef = useRef(null);
  const hasInitializedRef = useRef(false);
  const syncInFlightRef = useRef(null);
  const lastSyncedTokenRef = useRef(undefined);
  const selectedDateStrRef = useRef(selectedDateStr);

  useEffect(() => {
    selectedDateStrRef.current = selectedDateStr;
  }, [selectedDateStr]);

  // Centralized Real-time payload handler across all tables (attendance_history, washer_activity, members, application_settings)
  const handleRealtimePayload = useCallback((table, payload) => {
    if (table === 'attendance_history') {
      const rec = payload.new;
      if (!rec) {
        if (payload.old && payload.old.date) {
          const delDate = payload.old.date;
          const delMeal = payload.old.meal || payload.old.meal_type || 'lunch';
          setDaysConfig(prev =>
            prev.map(d => {
              if (d.date !== delDate) return d;
              return {
                ...d,
                [`${delMeal}Provided`]: false,
                [`${delMeal}Eaters`]: [],
              };
            })
          );
        }
        return;
      }

      const targetDate = rec.date;
      const meal = rec.meal || rec.meal_type;
      if (!targetDate || !meal) return;
      if (targetDate === '2026-11-24') return;

      // Ignore realtime echo if this client made local edits in the last 6 seconds
      if (Date.now() - lastLocalEditTimeRef.current < 6000) {
        return;
      }

      const isProvided = rec.is_provided !== undefined ? Boolean(rec.is_provided) : true;
      const eaters = Array.isArray(rec.eaters) ? rec.eaters : [];
      const washersCount = rec.washers_count || 1;

      setDaysConfig(prev =>
        prev.map(d => {
          if (d.date !== targetDate) return d;
          return {
            ...d,
            [meal === 'lunch' ? 'lunchProvided' : 'dinnerProvided']: isProvided,
            [meal === 'lunch' ? 'lunchEaters' : 'dinnerEaters']: eaters,
            ...(meal === 'lunch' && washersCount ? { lunchWashers: washersCount } : {}),
          };
        })
      );
    } else if (table === 'washer_activity') {
      const rec = payload.new;
      if (!rec || !rec.date) return;
      const targetDate = rec.date;
      const meal = rec.meal || rec.meal_type || 'meal';
      const washerNames = Array.isArray(rec.assigned_washer_names)
        ? rec.assigned_washer_names.join(', ')
        : (rec.assigned_washer_names || 'Assigned Member');

      // Update attendanceLogs live across all devices
      if (Array.isArray(rec.assigned_washer_ids) && rec.assigned_washer_ids.length > 0) {
        setAttendanceLogs(prev => {
          const map = new Map((prev || []).map(l => [l.id || `${l.date}-${l.meal}-${l.memberId}`, l]));
          const washerNameList = Array.isArray(rec.assigned_washer_names) ? rec.assigned_washer_names : [];
          rec.assigned_washer_ids.forEach((wId, idx) => {
            const key = `att-${targetDate}-${meal}-${wId}`;
            map.set(key, {
              id: key,
              slotId: `${targetDate}-${meal}-${idx + 1}`,
              date: targetDate,
              meal,
              slotIndex: idx + 1,
              memberId: wId,
              memberName: washerNameList[idx] || 'Washer',
              status: 'present',
              markedAt: rec.updated_at || new Date().toISOString(),
              markedBy: 'Live Sync',
            });
          });
          const updated = Array.from(map.values()).sort((a, b) => new Date(b.markedAt || 0) - new Date(a.markedAt || 0));
          storage.saveAttendanceLogs(updated);
          return updated;
        });
      }

      setActivityLogs(prev => {
        const logId = `rt-wash-${rec.id || (targetDate + '-' + meal)}`;
        if (prev.some(l => l.id === logId)) return prev;
        const entry = {
          id: logId,
          timestamp: rec.updated_at || new Date().toISOString(),
          actorName: 'Supabase Realtime',
          actorCode: 'SYNC',
          actionType: 'WASHER_ASSIGNED',
          category: 'wash',
          title: `${meal.toUpperCase()} Washer Assigned: ${washerNames}`,
          details: `Live sync for ${targetDate}. Next in line: ${rec.next_washer_name || 'Rotation queue'}.`,
          targetDate,
        };
        return [entry, ...prev.slice(0, 49)];
      });
    } else if (table === 'members') {
      if (payload.eventType === 'INSERT') {
        const m = payload.new;
        if (isTestMember(m) || isInactiveMember(m)) return;
        setMembers(prev => {
          const matchIndex = prev.findIndex(
            existing =>
              existing.id === m.id ||
              (existing.name &&
                m.full_name &&
                existing.name.trim().toLowerCase() === m.full_name.trim().toLowerCase())
          );
          const tenure = resolveMemberTenure(m);
          const mappedMember = {
            id: isArun(m) ? ARUN_MEMBER_ID : m.id,
            name: m.full_name || m.name,
            code: isArun(m) ? 'M6' : (m.code || (matchIndex !== -1 ? prev[matchIndex].code : `M${m.rotation_order || prev.length + 1}`)),
            email: m.email || (matchIndex !== -1 ? prev[matchIndex].email : null),
            role: isKavipriyan(m) ? 'primary_admin' : (isSuryakumar(m) ? 'member' : (m.role || (matchIndex !== -1 ? prev[matchIndex].role : 'member'))),
            status: m.is_active !== undefined ? (m.is_active ? 'active' : 'inactive') : (m.status || 'active'),
            memberType: tenure,
            tenure_type: tenure,
            is_temporary: tenure === 'temporary',
            rotation_order: isArun(m) ? 6 : (m.rotation_order || (matchIndex !== -1 ? prev[matchIndex].rotation_order : prev.length + 1)),
            createdAt: m.created_at || new Date().toISOString(),
            updatedAt: m.updated_at || new Date().toISOString(),
          };
          if (matchIndex !== -1) {
            const updated = [...prev];
            updated[matchIndex] = { ...updated[matchIndex], ...mappedMember };
            return supabaseService.deduplicateMembers(updated);
          }
          return supabaseService.deduplicateMembers([...prev, mappedMember]);
        });
      } else if (payload.eventType === 'UPDATE') {
        const m = payload.new;
        const hasRemoteTenure =
          m.memberType !== undefined ||
          m.member_type !== undefined ||
          m.tenure_type !== undefined ||
          m.is_temporary !== undefined;
        setMembers(prev =>
          supabaseService.deduplicateMembers(
            prev.map(existing => {
              const isMatch =
                existing.id === m.id ||
                (existing.name &&
                  m.full_name &&
                  existing.name.trim().toLowerCase() === m.full_name.trim().toLowerCase());
              if (!isMatch) return existing;
              const nextTenure = hasRemoteTenure ? resolveMemberTenure(m) : resolveMemberTenure(existing);
              const nextObj = {
                ...existing,
                id: isArun(m) ? ARUN_MEMBER_ID : (m.id || existing.id),
                name: m.full_name || m.name || existing.name,
                code: isArun(m) ? 'M6' : (m.code || existing.code),
                email: m.email !== undefined ? m.email : existing.email,
                role: isKavipriyan(m) ? 'primary_admin' : (isSuryakumar(m) ? 'member' : (m.role || existing.role || 'member')),
                status:
                  m.is_active !== undefined
                    ? (m.is_active ? 'active' : 'inactive')
                    : (m.status || existing.status),
                memberType: nextTenure,
                tenure_type: nextTenure,
                is_temporary: nextTenure === 'temporary',
                rotation_order: isArun(m) ? 6 : (m.rotation_order || existing.rotation_order),
                updatedAt: m.updated_at || new Date().toISOString(),
              };
              return nextObj;
            })
          )
        );
      } else if (payload.eventType === 'DELETE') {
        const m = payload.old;
        setMembers(prev => prev.filter(existing => existing.id !== m.id));
      }
    } else if (table === 'application_settings') {
      const setting = payload.new;
      const key = setting?.setting_key || setting?.key;
      const val = setting?.setting_value || setting?.value;
      if (key === 'days_config' && Array.isArray(val)) {
        if (Date.now() - lastLocalEditTimeRef.current < 6000) return;
        const covered = ensureMultiYearCoverage(val, actualTodayDateStr);
        setDaysConfig(covered);
        storage.saveDaysConfig(covered);
      } else if (key === 'initial_queue' && Array.isArray(val)) {
        setInitialQueue(val);
      } else if (key === 'admin_user_ids' && Array.isArray(val)) {
        const cleanAdmins = ['m1', ...val.filter(id => id !== 'm1' && !isSuryakumar(id))].slice(0, 2);
        setAdminUserIds(cleanAdmins);
        storage.saveAdminUserIds(cleanAdmins);
      } else if (key === 'attendance_logs' && Array.isArray(val)) {
        setAttendanceLogs(prev => {
          const map = new Map();
          (prev || []).forEach(l => { if (l && l.id) map.set(l.id, l); });
          (val || []).forEach(l => { if (l && l.id) map.set(l.id, l); });
          const merged = Array.from(map.values()).sort((a, b) => new Date(b.markedAt || 0) - new Date(a.markedAt || 0));
          storage.saveAttendanceLogs(merged);
          return merged;
        });
      } else if (key === 'reimbursement_bills' && Array.isArray(val)) {
        if (Date.now() - lastLocalEditTimeRef.current < 6000) return;
        const currentMembersList = storage.getMembers();
        setBills(prev => {
          const existingDbRows = (prev || [])
            .filter(b => b && b.supabaseBillId)
            .map(b => ({
              id: b.supabaseBillId,
              created_by_member_id: b.created_by_member_id,
              title: b.title || b.expenseType,
              amount: b.totalAmount ?? b.amount,
              bill_date: b.bill_date,
              created_at: b.createdAt,
            }));
          const merged = mergeDatabaseBillsWithMetadata(existingDbRows, val, currentMembersList);
          storage.saveReimbursementBills(merged);
          return merged;
        });
      } else if (key === 'members_list' && Array.isArray(val) && val.length > 0) {
        setMembers(prev => {
          const deduplicated = supabaseService.deduplicateMembers(val);
          storage.saveMembers(deduplicated);
          return deduplicated;
        });
      }
    } else if (table === 'bills') {
      if (Date.now() - lastLocalEditTimeRef.current < 6000) return;
      const currentMembersList = storage.getMembers();
      supabaseService.fetchBills(currentMembersList).then((freshBills) => {
        if (Array.isArray(freshBills)) {
          setBills(freshBills);
          storage.saveReimbursementBills(freshBills);
        }
      }).catch(() => {});
    }
  }, [actualTodayDateStr]);

  // Fetch initial remote data and explicitly subscribe to real-time channels
  const syncRealtimeAndData = useCallback(async (activeSession) => {
    if (!isSupabaseConfigured) return;

    // Deduplicate concurrent sync calls (e.g. mount + auth listener)
    if (syncInFlightRef.current) {
      return syncInFlightRef.current;
    }

    const runSync = async () => {
      // Attach auth token if available
      if (activeSession?.access_token) {
        supabaseService.setRealtimeAuth(activeSession.access_token);
      }

      // Clean previous subscription before re-binding
      if (unsubscribeRealtimeRef.current) {
        try {
          unsubscribeRealtimeRef.current();
        } catch (e) {
          // ignore
        }
        unsubscribeRealtimeRef.current = null;
      }

      // Fetch latest fresh data
      try {
        const remote = await supabaseService.fetchInitialData();
        if (remote.success) {
          if (remote.members && remote.members.length > 0) {
            const localMembers = storage.getMembers() || [];
            const combined = supabaseService.deduplicateMembers([...localMembers, ...remote.members]);
            const normalized = combined.map(m => {
              if (isKavipriyan(m)) return { ...m, role: 'primary_admin' };
              if (isSuryakumar(m)) return { ...m, role: 'member' };
              return m;
            });
            setMembers(normalized);
            storage.saveMembers(normalized);
          }

          // Merge remote.daysConfig and remote.attendanceHistory in a single O(N + M) pass
          if (Date.now() - lastLocalEditTimeRef.current >= 6000) {
            const hasRemoteDays = remote.daysConfig && Array.isArray(remote.daysConfig) && remote.daysConfig.length > 0;
            const hasRemoteHistory = remote.attendanceHistory && Array.isArray(remote.attendanceHistory) && remote.attendanceHistory.length > 0;

            if (hasRemoteDays || hasRemoteHistory) {
              setDaysConfig(prev => {
                let updated = hasRemoteDays
                  ? ensureMultiYearCoverage(remote.daysConfig, actualTodayDateStr)
                  : [...prev];

                if (hasRemoteHistory) {
                  const dateIndexMap = new Map();
                  updated.forEach((d, idx) => {
                    if (d?.date) dateIndexMap.set(d.date, idx);
                  });

                  remote.attendanceHistory.forEach(rec => {
                    const targetDate = rec.date;
                    const meal = rec.meal || rec.meal_type;
                    if (!targetDate || !meal || targetDate === '2026-11-24') return;
                    const idx = dateIndexMap.get(targetDate);
                    if (idx === undefined) return;
                    const d = updated[idx];
                    updated[idx] = {
                      ...d,
                      [meal === 'lunch' ? 'lunchProvided' : 'dinnerProvided']:
                        rec.is_provided !== undefined ? Boolean(rec.is_provided) : true,
                      [meal === 'lunch' ? 'lunchEaters' : 'dinnerEaters']:
                        Array.isArray(rec.eaters)
                          ? rec.eaters
                          : (d[meal === 'lunch' ? 'lunchEaters' : 'dinnerEaters'] || []),
                      ...(meal === 'lunch' && rec.washers_count ? { lunchWashers: rec.washers_count } : {}),
                    };
                  });
                }

                return ensureMultiYearCoverage(updated, actualTodayDateStr);
              });
            }
          }

          if (remote.initialQueue && Array.isArray(remote.initialQueue) && remote.initialQueue.length > 0) {
            setInitialQueue(remote.initialQueue);
          }
          if (remote.adminUserIds && Array.isArray(remote.adminUserIds)) {
            const cleanAdmins = ['m1', ...remote.adminUserIds.filter(id => id !== 'm1' && !isSuryakumar(id))].slice(0, 2);
            setAdminUserIds(cleanAdmins);
            storage.saveAdminUserIds(cleanAdmins);
          }

        // Build robust attendanceLogs combining remote.attendanceLogs, remote.washerActivity, and local storage
        const logMap = new Map();

        // 1. From remote attendanceLogs (application_settings)
        if (Array.isArray(remote.attendanceLogs)) {
          remote.attendanceLogs.forEach(l => {
            if (l && l.date && l.date !== '2026-11-24') {
              const key = l.id || `${l.date}-${l.meal}-${l.memberId}`;
              logMap.set(key, l);
            }
          });
        }

        // 2. From remote washer_activity (database table)
        if (Array.isArray(remote.washerActivity)) {
          remote.washerActivity.forEach(rec => {
            if (!rec || !rec.date || rec.date === '2026-11-24') return;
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
        }

        // 3. Fallback from baseline INITIAL_ATTENDANCE_LOGS
        INITIAL_ATTENDANCE_LOGS.forEach(l => {
          if (l && l.date && l.date !== '2026-11-24') {
            const key = l.id || `${l.date}-${l.meal}-${l.memberId}`;
            if (!logMap.has(key)) logMap.set(key, l);
          }
        });

        // 4. Existing local logs fallback
        (storage.getAttendanceLogs() || []).forEach(l => {
          if (l && l.date && l.date !== '2026-11-24') {
            const key = l.id || `${l.date}-${l.meal}-${l.memberId}`;
            if (!logMap.has(key)) logMap.set(key, l);
          }
        });

        const logsToSave = ensureVerifiedHistoricalLogs(Array.from(logMap.values()), actualTodayDateStr, storage.getMembers());

        setAttendanceLogs(logsToSave);
        storage.saveAttendanceLogs(logsToSave);
        const hasRemoteDec07Kavipriyan = Array.isArray(remote.attendanceLogs) && remote.attendanceLogs.some(
          l => l && l.date === '2026-12-07' && l.meal === 'dinner' && l.status === 'present' &&
            (l.memberId === 'm1' || String(l.memberName || '').toLowerCase().includes('kavipriyan'))
        );
        if (!Array.isArray(remote.attendanceLogs) || logsToSave.length !== remote.attendanceLogs.length || (actualTodayDateStr > '2026-12-07' && !hasRemoteDec07Kavipriyan)) {
          supabaseService.saveAttendanceLogs(logsToSave).catch(() => {});
        }

        // Ensure Nov 29, 2026 remote attendance_history matches Perumal (m5) & Ponneelan (m4) for Lunch
        const nov29Hist = (remote.attendanceHistory || []).find(r => r && r.date === '2026-11-29' && (r.meal === 'lunch' || r.meal_type === 'lunch'));
        const nov29EatersStr = Array.isArray(nov29Hist?.eaters) ? [...nov29Hist.eaters].sort().join(',') : '';
        if (actualTodayDateStr > '2026-11-29' && nov29EatersStr !== 'm4,m5') {
          supabaseService.saveAttendanceAndWasherActivity({
            date: '2026-11-29',
            meal: 'lunch',
            isProvided: true,
            eaters: ['m4', 'm5'],
            washersCount: 1,
            assignedSlots: [{ assignedMemberId: 'm5', assignedMemberName: 'Perumal' }],
            nextWasherId: 'm1',
            nextWasherName: 'Kavipriyan',
          }).catch(() => {});
        }

        // Ensure Dec 7, 2026 remote attendance_history & washer_activity record Kavipriyan (m1) as washed and Marudhu (m2) next
        const dec07Wash = (remote.washerActivity || []).find(r => r && r.date === '2026-12-07' && (r.meal === 'dinner' || r.meal_type === 'dinner'));
        const dec07WashIds = Array.isArray(dec07Wash?.assigned_washer_ids) ? dec07Wash.assigned_washer_ids : [];
        if (actualTodayDateStr > '2026-12-07' && !dec07WashIds.includes('m1')) {
          supabaseService.saveAttendanceAndWasherActivity({
            date: '2026-12-07',
            meal: 'dinner',
            isProvided: true,
            eaters: ['m1', 'm2', 'm3', 'm4', 'm5'],
            washersCount: 1,
            assignedSlots: [{ assignedMemberId: 'm1', assignedMemberName: 'Kavipriyan' }],
            nextWasherId: 'm2',
            nextWasherName: 'Marudhu',
          }).catch(() => {});
        }

        // Ensure daysConfig harmonizes with verified wash dates and multi-year coverage rules
        setDaysConfig(prev => {
          const logDates = new Set(logsToSave.map(l => `${l.date}_${l.meal}`));
          let changed = false;
          const updated = prev.map(d => {
            const hasLunchLog = logDates.has(`${d.date}_lunch`);
            const hasDinnerLog = logDates.has(`${d.date}_dinner`);
            if (d.date === '2026-11-29' && Array.isArray(d.lunchEaters) && d.lunchEaters.includes('m2')) {
              changed = true;
            }
            if (d.date === '2026-12-07' && actualTodayDateStr > '2026-12-07' && !d.dinnerProvided) {
              changed = true;
            }
            if ((hasLunchLog && !d.lunchProvided) || (hasDinnerLog && !d.dinnerProvided)) {
              changed = true;
              return {
                ...d,
                lunchProvided: d.lunchProvided || hasLunchLog,
                dinnerProvided: d.dinnerProvided || hasDinnerLog,
              };
            }
            return d;
          });
          const harmonized = ensureMultiYearCoverage(updated, actualTodayDateStr);
          if (changed) {
            storage.saveDaysConfig(harmonized);
            supabaseService.saveApplicationRules({ daysConfig: harmonized }).catch(() => {});
          }
          return harmonized;
        });

        // Merge local bills with remote bills (from public.bills & application_settings) without creating duplicates
        const localBills = storage.getReimbursementBills() || [];
        const remoteBills = Array.isArray(remote.reimbursementBills) ? remote.reimbursementBills : [];
        const activeMembersForBills = remote.members && remote.members.length > 0 ? remote.members : storage.getMembers();
        const combinedMeta = [];
        const seenBillKeys = new Set();
        [...remoteBills, ...localBills].forEach(b => {
          if (!b) return;
          const uniqueKey = b.supabaseBillId || b.id;
          if (uniqueKey && seenBillKeys.has(String(uniqueKey))) return;
          if (uniqueKey) seenBillKeys.add(String(uniqueKey));
          combinedMeta.push(b);
        });
        const mergedBills = mergeDatabaseBillsWithMetadata(
          Array.isArray(remote.dbBills) ? remote.dbBills : [],
          combinedMeta,
          activeMembersForBills
        );
        setBills(mergedBills);
        storage.saveReimbursementBills(mergedBills);
        if (localBills.some(lb => !remoteBills.some(rb => rb.id === lb.id || (lb.supabaseBillId && rb.supabaseBillId === lb.supabaseBillId)))) {
          supabaseService.saveReimbursementBills(mergedBills).catch(() => {});
        }

        // Auto-seed if database is empty on first connection and user is authenticated
        if (activeSession && (!remote.members || remote.members.length === 0)) {
          try {
            console.info('🌱 Seeding initial members & roster into Supabase...');
            await supabaseService.upsertMembersFromRoster(storage.getMembers(), storage.getInitialQueue());
            await supabaseService.saveApplicationRules({
              daysConfig: storage.getDaysConfig(),
              initialQueue: storage.getInitialQueue(),
              adminUserIds: ['m1'],
              rosterRules: { initialSeed: true },
            });
            const refreshed = await supabaseService.fetchInitialData();
            if (refreshed.success && refreshed.members) {
              setMembers(refreshed.members);
              setInitialQueue(refreshed.members.map(m => m.id));
            }
          } catch (seedErr) {
            console.warn('Auto-seed non-fatal warning:', seedErr);
          }
        }
      }
      } catch (err) {
        console.warn('Initial remote fetch warning:', err);
      }

      // Explicitly subscribe to real-time channels: attendance_history, members, washer_activity, and application_settings
      unsubscribeRealtimeRef.current = supabaseService.subscribeToRosterRealtime(
        (table, payload) => {
          handleRealtimePayload(table, payload);
        },
        activeSession
      );
    };

    const promise = runSync().finally(() => {
      if (syncInFlightRef.current === promise) {
        syncInFlightRef.current = null;
      }
    });
    syncInFlightRef.current = promise;
    return promise;
  }, [handleRealtimePayload, actualTodayDateStr]);

  // Fresh fetch of members from Supabase to prevent duplicates and keep list synchronized
  const handleRefreshMembers = useCallback(async () => {
    try {
      const freshMembers = await supabaseService.fetchMembers();
      if (freshMembers && freshMembers.length > 0) {
        setMembers(freshMembers);
        storage.saveMembers(freshMembers);
        await supabaseService.saveMembersList(freshMembers);
      }
    } catch (err) {
      console.warn('Failed to refresh members list:', err);
    }
  }, []);

  // Universal Realtime Sync on App Mount & Auth State Listeners
  useEffect(() => {
    let isMounted = true;

    // 1. Check existing auth session first, then sync once with the resolved session
    async function checkAuthSession() {
      try {
        const currentSession = await supabaseService.getSession();
        if (isMounted) {
          setSession(currentSession);
          setAuthLoading(false);
          const token = currentSession?.access_token || null;
          if (!hasInitializedRef.current || lastSyncedTokenRef.current !== token) {
            hasInitializedRef.current = true;
            lastSyncedTokenRef.current = token;
            syncRealtimeAndData(currentSession).catch(err => {
              console.warn('[Sync] Non-fatal sync error before login:', err);
            });
          }
        }
      } catch (err) {
        console.warn('Session check error:', err);
        if (isMounted) {
          setAuthLoading(false);
          if (!hasInitializedRef.current) {
            hasInitializedRef.current = true;
            lastSyncedTokenRef.current = null;
            syncRealtimeAndData(null).catch(syncErr => {
              console.warn('[Sync] Non-fatal fallback sync error:', syncErr);
            });
          }
        }
      }
    }

    checkAuthSession();

    const { data: authSubscription } = supabaseService.onAuthStateChange((event, newSession) => {
      if (!isMounted) return;
      console.info('🔑 [Supabase Auth Event]:', event, newSession?.user?.email || 'no session');
      setSession(newSession);
      setAuthLoading(false);

      const nextToken = newSession?.access_token || null;
      if (event === 'INITIAL_SESSION' && hasInitializedRef.current && lastSyncedTokenRef.current === nextToken) {
        return;
      }

      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        hasInitializedRef.current = true;
        lastSyncedTokenRef.current = nextToken;
        syncRealtimeAndData(newSession).catch(err => {
          console.warn('[Sync] Non-fatal auth change sync error:', err);
        });
      } else if (event === 'SIGNED_OUT') {
        hasInitializedRef.current = true;
        lastSyncedTokenRef.current = null;
        syncRealtimeAndData(null).catch(err => {
          console.warn('[Sync] Non-fatal logout sync error:', err);
        });
      }
    });

    return () => {
      isMounted = false;
      if (authSubscription?.subscription?.unsubscribe) {
        authSubscription.subscription.unsubscribe();
      }
      if (unsubscribeRealtimeRef.current) {
        try {
          unsubscribeRealtimeRef.current();
        } catch (e) {
          // ignore
        }
      }
    };
  }, [syncRealtimeAndData]);

  // Resolve logged-in user profile, email & role
  const userEmail = session?.user?.email || '';
  // Extract display name from portion before '@' (e.g. "kavipriyan" from "kavipriyan@gmail.com")
  const extractedUserName = useMemo(() => {
    if (userEmail) return extractUsername(userEmail);
    return 'Kavipriyan';
  }, [userEmail]);

  // Direct role and active status state fetched from Supabase members database table
  const [dbUserRole, setDbUserRole] = useState(null);
  const [dbUserActive, setDbUserActive] = useState(true);

  useEffect(() => {
    let isCurrent = true;
    async function loadRoleFromDatabase() {
      if (userEmail) {
        const profile = await supabaseService.fetchMemberProfile(userEmail);
        if (isCurrent && profile) {
          setDbUserRole(profile.role || 'member');
          setDbUserActive(profile.is_active !== undefined ? profile.is_active : true);
        }
      } else {
        setDbUserRole(null);
        setDbUserActive(true);
      }
    }
    loadRoleFromDatabase();
    return () => {
      isCurrent = false;
    };
  }, [userEmail]);

  const isUserKavipriyan = isKavipriyanEmail(userEmail);

  const loggedInMember = useMemo(() => {
    if (userEmail) {
      const emailLower = userEmail.toLowerCase();
      const extractedLower = extractedUserName.toLowerCase();
      return members.find(
        m =>
          (m.email && m.email.toLowerCase() === emailLower) ||
          (isArunEmail(emailLower) && isArun(m)) ||
          (m.name && m.name.toLowerCase() === extractedLower) ||
          (m.email && m.email.split('@')[0].toLowerCase() === extractedLower)
      );
    }
    return null;
  }, [members, userEmail, extractedUserName]);

  // Display name in header profile badge is extracted name from email
  const userName = loggedInMember?.name || extractedUserName || 'Kavipriyan';

  // Role Access Control: Fetch role from members table. If role === 'admin' or 'primary_admin', unlock admin settings.
  // Kavipriyan (M1) is permanent sole Primary Admin. Suryakumar (M3) & Arun (M6) are strictly standard Members.
  const isPrimaryAdmin = useMemo(() => {
    if (
      isSuryakumar(loggedInMember) ||
      isArun(loggedInMember) ||
      (userEmail && (isSuryakumarEmail(userEmail) || isArunEmail(userEmail)))
    ) {
      return false;
    }
    return isUserKavipriyan || isKavipriyan(loggedInMember);
  }, [isUserKavipriyan, loggedInMember, userEmail]);

  const isAdmin = useMemo(() => {
    if (!isAdminMode) return false;
    // Suryakumar (M3) is strictly a regular member - never admin or primary admin
    if (isSuryakumar(loggedInMember) || (userEmail && isSuryakumarEmail(userEmail))) {
      return false;
    }
    if (isPrimaryAdmin) return true;
    if (dbUserRole === 'admin' || dbUserRole === 'primary_admin') return true;
    if (loggedInMember?.role === 'admin' || loggedInMember?.role === 'primary_admin') return true;
    if (loggedInMember?.id && adminUserIds.includes(loggedInMember.id)) return true;
    return false;
  }, [isAdminMode, isPrimaryAdmin, dbUserRole, loggedInMember, adminUserIds, userEmail]);

  // Current logged in member representation for activity & bill attribution
  const currentMember = useMemo(() => {
    if (loggedInMember) {
      const authUuid = loggedInMember.auth_id || resolveMemberUuid(loggedInMember, members);
      return authUuid ? { ...loggedInMember, auth_id: authUuid } : loggedInMember;
    }
    if (userEmail && isArunEmail(userEmail)) {
      return {
        id: ARUN_MEMBER_ID,
        auth_id: ARUN_MEMBER_ID,
        name: 'Arun',
        code: 'M6',
        email: userEmail.toLowerCase().trim(),
        role: 'member',
      };
    }
    if (isAdmin) {
      const adminUuid = resolveMemberUuid('m1', members);
      return {
        id: 'm1',
        auth_id: adminUuid,
        name: userName || 'Kavipriyan',
        code: 'M1',
      };
    }
    return {
      id: `usr-${userEmail ? userEmail.split('@')[0] : 'member'}`,
      name: userName || 'Standard Member',
      code: 'MB',
    };
  }, [loggedInMember, isAdmin, userName, userEmail, members]);

  // Log Out / Sign Out Handler
  const handleSignOut = async () => {
    await supabaseService.signOut();
    setSession(null);
  };

  const hourlyContextRef = useRef({ washerName: '', meal: '' });

  // Request notification permissions, register service worker, and run 1-hour recurring push scheduler
  useEffect(() => {
    notificationService.registerServiceWorker().catch(() => {});
    if (notificationService.isSupported() && notificationService.getPermissionStatus() === 'default') {
      notificationService.requestPermission().catch(() => {});
    }

    const checkAndNotifyHourly = () => {
      notificationService.checkHourlyReminder(hourlyContextRef.current);
    };

    checkAndNotifyHourly();
    const hourlyTimer = setInterval(checkAndNotifyHourly, 30000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkAndNotifyHourly();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(hourlyTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    storage.saveMembers(members);
  }, [members]);

  useEffect(() => {
    storage.saveDaysConfig(daysConfig);
  }, [daysConfig]);

  useEffect(() => {
    storage.saveAttendanceLogs(attendanceLogs);
  }, [attendanceLogs]);

  useEffect(() => {
    storage.saveInitialQueue(initialQueue);
  }, [initialQueue]);

  useEffect(() => {
    storage.saveActivityLogs(activityLogs);
  }, [activityLogs]);

  useEffect(() => {
    storage.saveReimbursementBills(bills);
  }, [bills]);



  // Activity Audit Logger Helper
  const logUserActivity = useCallback((actionType, category, title, details, targetDate = selectedDateStr) => {
    try {
      const newLog = {
        id: `act-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp: new Date().toISOString(),
        actorId: currentMember?.id || 'unknown',
        actorName: currentMember?.name || 'User',
        actorCode: currentMember?.code || '',
        isAdmin: Boolean(isAdmin),
        actionType: actionType || 'USER_ACTION',
        category: category || 'general',
        title: title || 'Activity Logged',
        details: String(details || ''),
        targetDate: targetDate || selectedDateStr,
      };
      setActivityLogs(prev => [newLog, ...(Array.isArray(prev) ? prev : [])]);
      return newLog;
    } catch (err) {
      console.warn('[ActivityLogger] logUserActivity caught error:', err);
      return null;
    }
  }, [currentMember, isAdmin, selectedDateStr]);

  // Safe Action-level activity logger helper
  const logActivityAction = useCallback(async (titleOrConfig, details = '', category = 'general', actionType = 'USER_ACTION', targetDate = selectedDateStr) => {
    try {
      if (typeof titleOrConfig === 'object' && titleOrConfig !== null) {
        return defaultLogActivityAction(titleOrConfig);
      }
      const title = titleOrConfig || 'Activity Logged';
      const safeActionType = actionType || (category ? `${String(category).toUpperCase()}_ACTION` : 'USER_ACTION');
      return logUserActivity(safeActionType, category, title, details, targetDate);
    } catch (err) {
      console.warn('[ActivityLogger] Safe logActivityAction fallback caught error:', err);
      return null;
    }
  }, [logUserActivity, selectedDateStr]);

  // Date selection handler ensuring target day is covered in configuration
  const handleSelectDate = (dateStr) => {
    setDaysConfig(prev => {
      const ensured = ensureDaysCoverDate(prev, dateStr);
      storage.saveDaysConfig(ensured);
      return ensured;
    });
    setSelectedDateStr(dateStr);
  };

  // Admin role toggle handler: allows ONLY Primary Admin (Kavipriyan) to change member roles
  // Saves these changes directly to the `role` column in the Supabase `members` table
  const handleToggleAdminRole = async (targetMemberId, explicitRole = null) => {
    // Sole permission restriction: ONLY Kavipriyan (Primary Admin) can grant or revoke admin access
    if (!isPrimaryAdmin) {
      alert('Only the Primary Administrator (Kavipriyan) can grant or revoke admin privileges.');
      return;
    }
    const target = members.find(m => m.id === targetMemberId);
    if (!target) return;

    // Kavipriyan is permanent Primary Administrator and cannot be demoted
    if (isKavipriyan(target)) {
      alert('Kavipriyan is the Primary Administrator and cannot be demoted.');
      return;
    }

    // Suryakumar is strictly a regular Member and can never be promoted to Admin
    if (isSuryakumar(target)) {
      alert('Suryakumar is designated as a standard Member and cannot be promoted to Admin.');
      return;
    }

    const isCurrentlyAdmin = target.role === 'admin' || adminUserIds.includes(targetMemberId);
    const newRole = explicitRole ? explicitRole : (isCurrentlyAdmin ? 'member' : 'admin');

    // Enforce Maximum 2 Admins constraint (Kavipriyan + 1 Co-Admin) when promoting to admin
    if (newRole === 'admin' && !isCurrentlyAdmin && adminUserIds.length >= 2) {
      alert('Only two members can have an admin role. Please remove the existing Co-Admin before designating a new one.');
      return;
    }

    const updatedAdminIds = newRole === 'admin'
      ? (adminUserIds.includes(targetMemberId) ? adminUserIds : [...adminUserIds, targetMemberId])
      : adminUserIds.filter(id => id !== targetMemberId);

    // Sanitize to always guarantee Kavipriyan is present and Suryakumar is never present
    const cleanAdminIds = ['m1', ...updatedAdminIds.filter(id => id !== 'm1' && !isSuryakumar(id))].slice(0, 2);

    setAdminUserIds(cleanAdminIds);
    storage.saveAdminUserIds(cleanAdminIds);

    // 1. Update local members state with new role
    const updatedMembers = members.map(m => {
      if (isKavipriyan(m)) return { ...m, role: 'primary_admin' };
      if (isSuryakumar(m)) return { ...m, role: 'member' };
      return m.id === targetMemberId ? { ...m, role: newRole } : m;
    });
    setMembers(updatedMembers);
    storage.saveMembers(updatedMembers);

    // 2. Save directly to the role column in the Supabase members table
    await supabaseService.updateMemberRole(targetMemberId, newRole);

    // 3. Save adminUserIds into application_settings
    await supabaseService.saveAdminUserIds(updatedAdminIds);

    // 4. Save updated members_list into application_settings
    await supabaseService.saveMembersList(updatedMembers);

    logUserActivity(
      'ADMIN_ROLE_CHANGE',
      'admin',
      newRole === 'admin' ? `Designated ${target.name} as Co-Admin` : `Changed ${target.name} role to Member`,
      `${currentMember.name} changed role of ${target.name} to ${newRole}. (Total Admins: ${updatedAdminIds.length}/2)`,
      selectedDateStr
    );
  };

  // Compute rotation simulation across all days in the month
  const { computedDays, finalQueue } = useMemo(() => {
    return computeMonthRotation(members, daysConfig, initialQueue);
  }, [members, daysConfig, initialQueue]);

  // Extract selected day configuration and computed assignments
  const currentDayConfig = useMemo(() => {
    return daysConfig.find(d => d.date === selectedDateStr) || daysConfig[0];
  }, [daysConfig, selectedDateStr]);

  const computedCurrentDay = useMemo(() => {
    return computedDays.find(d => d.date === selectedDateStr) || computedDays[0];
  }, [computedDays, selectedDateStr]);

  // Current queue order at start of selected date
  const currentDayQueue = computedCurrentDay?.queueBefore || finalQueue;

  // Keep hourly notification context fresh without restarting the interval
  useEffect(() => {
    const hour = new Date().getHours();
    const meal = hour >= 6 && hour < 16 ? 'lunch' : 'dinner';
    const todayComputed = computedDays.find(d => d.date === actualTodayDateStr);
    const washerName = (todayComputed?.slots || [])
      .filter(s => s && s.meal === meal && s.assignedMemberName && s.assignedMemberName !== '-')
      .map(s => s.assignedMemberName)
      .join(' & ');
    hourlyContextRef.current = { washerName, meal };
  }, [actualTodayDateStr, computedDays]);

  // Synchronize attendance and recalculate washer assignment to Supabase
  const syncAttendanceAndWasher = useCallback(async (dateStr, meal, isProvided, eaters, washersCount, nextDaysConfig) => {
    try {
      lastLocalEditTimeRef.current = Date.now();
      const activeDays = nextDaysConfig || daysConfig;
      const compDay = computedDays.find(d => d.date === dateStr);
      const dayConfigObj = activeDays.find(d => d.date === dateStr);
      const standardOrder = compDay?.cycleMode || dateStr >= '2026-11-27'
        ? (compDay?.standardCycleOrder || getStandardCycleOrder(members, initialQueue))
        : null;

      let queueForMeal = compDay?.queueBefore || initialQueue;
      if (meal === 'dinner' && dayConfigObj?.lunchProvided && Array.isArray(dayConfigObj.lunchEaters) && dayConfigObj.lunchEaters.length > 0) {
        const activeLunchEaters = dayConfigObj.lunchEaters.filter(id => {
          const m = members.find(mem => mem.id === id);
          return m && m.status === 'active';
        });
        if (activeLunchEaters.length > 0) {
          if (Number(dayConfigObj.lunchWashers) === 2 && activeLunchEaters.length >= 2) {
            queueForMeal = assignLunchPair(queueForMeal, activeLunchEaters, members, standardOrder).updatedQueue;
          } else {
            queueForMeal = assignSlot(queueForMeal, activeLunchEaters, members, standardOrder).updatedQueue;
          }
        }
      }

      const activeEaterList = (eaters || []).filter(id => {
        const m = members.find(mem => mem.id === id);
        return m && m.status === 'active';
      });

      let assignedSlots = [];
      let nextWasherId = queueForMeal[0] || null;

      if (isProvided && activeEaterList.length > 0) {
        if (meal === 'lunch' && washersCount === 2 && activeEaterList.length >= 2) {
          const { assigned1, assigned2, updatedQueue } = assignLunchPair(queueForMeal, activeEaterList, members, standardOrder);
          assignedSlots = [
            {
              assignedMemberId: assigned1,
              assignedMemberName: members.find(m => m.id === assigned1)?.name || null,
            },
            {
              assignedMemberId: assigned2,
              assignedMemberName: members.find(m => m.id === assigned2)?.name || null,
            },
          ];
          nextWasherId = updatedQueue[0] || null;
        } else {
          const { assignedId, updatedQueue } = assignSlot(queueForMeal, activeEaterList, members, standardOrder);
          assignedSlots = [
            {
              assignedMemberId: assignedId,
              assignedMemberName: members.find(m => m.id === assignedId)?.name || null,
            },
          ];
          nextWasherId = updatedQueue[0] || null;
        }
      }

      const nextWasherName = nextWasherId ? members.find(m => m.id === nextWasherId)?.name || null : null;

      await supabaseService.saveAttendanceAndWasherActivity({
        date: dateStr,
        meal,
        isProvided,
        eaters,
        washersCount,
        assignedSlots,
        nextWasherId,
        nextWasherName,
      });

      // Persist latest configuration to application_settings
      await supabaseService.saveApplicationRules({
        daysConfig: activeDays,
        initialQueue,
        adminUserIds,
      });
      lastLocalEditTimeRef.current = Date.now();
    } catch (err) {
      console.warn('Failed to sync attendance/washer to Supabase:', err);
    }
  }, [daysConfig, computedDays, initialQueue, members, adminUserIds]);

  // Debounced Supabase sync to eliminate race conditions and rapid-selection self-refreshes
  const debouncedSyncAttendanceAndWasher = useCallback((dateStr, meal, isProvided, eaters, washersCount, nextDaysConfig) => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }
    syncTimeoutRef.current = setTimeout(() => {
      syncAttendanceAndWasher(dateStr, meal, isProvided, eaters, washersCount, nextDaysConfig);
    }, 350);
  }, [syncAttendanceAndWasher]);

  // Handlers with Activity Logging
  const handleMarkAttendance = (slot, status, remarks = '', markedBy = '') => {
    const actorLabel = markedBy || (currentMember.id === 'm1' ? 'Admin Kavipriyan' : currentMember.name);
    const newRecord = {
      id: `att-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      slotId: slot.id,
      date: slot.date,
      meal: slot.meal,
      slotIndex: slot.slotIndex,
      memberId: slot.assignedMemberId,
      memberName: slot.assignedMemberName,
      status: status, // 'present' | 'absent'
      markedAt: new Date().toISOString(),
      markedBy: actorLabel,
      remarks: remarks || (status === 'present' ? 'Washed successfully' : 'Marked absent'),
    };

    // Remove existing log for this slot if any and add new
    const updated = attendanceLogs.filter(l => l.slotId !== slot.id && !(l.date === slot.date && l.meal === slot.meal && l.slotIndex === slot.slotIndex));
    const nextLogs = [newRecord, ...updated];
    setAttendanceLogs(nextLogs);
    storage.saveAttendanceLogs(nextLogs);
    supabaseService.saveAttendanceLogs(nextLogs);

    logUserActivity(
      status === 'present' ? 'MARK_WASHED' : 'MARK_NOT_WASHED',
      'attendance',
      status === 'present'
        ? `Marked Washed: ${slot.meal.toUpperCase()} (Slot ${slot.slotIndex})`
        : `Marked Not Washed: ${slot.meal.toUpperCase()} (Slot ${slot.slotIndex})`,
      `${slot.assignedMemberName} duty was marked as ${status === 'present' ? 'Washed' : 'Not Washed'} by ${actorLabel}${remarks ? ` - "${remarks}"` : ''}.`,
      slot.date
    );
  };

  const handleResetAttendanceForSlot = (slotId) => {
    const existingLog = attendanceLogs.find(l => l.slotId === slotId);
    const nextLogs = attendanceLogs.filter(l => l.slotId !== slotId);
    setAttendanceLogs(nextLogs);
    storage.saveAttendanceLogs(nextLogs);
    supabaseService.saveAttendanceLogs(nextLogs);

    if (existingLog) {
      logUserActivity(
        'RESET_WASH',
        'attendance',
        `Duty Reset: ${existingLog.meal.toUpperCase()} (Slot ${existingLog.slotIndex})`,
        `Washing duty record for ${existingLog.memberName} was reset by ${currentMember.name}.`,
        existingLog.date
      );
    }
  };

  const handleDeleteAttendanceLog = async (logId) => {
    if (!isAdmin) return;
    const existingLog = attendanceLogs.find(l => l.id === logId || l.slotId === logId);
    const nextLogs = attendanceLogs.filter(l => l.id !== logId && l.slotId !== logId);
    setAttendanceLogs(nextLogs);
    storage.saveAttendanceLogs(nextLogs);
    await supabaseService.deleteAttendanceLog(logId);

    if (existingLog) {
      logUserActivity(
        'DELETE_WASH_LOG',
        'attendance',
        `Deleted Wash Log: ${existingLog.date} ${existingLog.meal?.toUpperCase()}`,
        `Wash duty record for ${existingLog.memberName} (${existingLog.date} ${existingLog.meal}) was removed by ${currentMember?.name || 'Admin'}.`,
        existingLog.date
      );
    }
  };

  const handleUpdateEaters = (meal, eaterIds) => {
    lastLocalEditTimeRef.current = Date.now();
    const eatersKey = meal === 'lunch' ? 'lunchEaters' : 'dinnerEaters';

    setDaysConfig(prev => {
      const updatedDays = prev.map(day => {
        if (day.date !== selectedDateStr) return day;
        return {
          ...day,
          [eatersKey]: eaterIds,
        };
      });
      storage.saveDaysConfig(updatedDays);

      const currentDay = updatedDays.find(d => d.date === selectedDateStr);
      const isProvided = meal === 'lunch' ? Boolean(currentDay?.lunchProvided) : Boolean(currentDay?.dinnerProvided);
      const washersCount = meal === 'lunch' ? (Number(currentDay?.lunchWashers) === 2 ? 2 : 1) : 1;

      debouncedSyncAttendanceAndWasher(selectedDateStr, meal, isProvided, eaterIds, washersCount, updatedDays);

      return updatedDays;
    });

    const mealTitle = meal === 'lunch' ? 'Lunch' : 'Dinner';
    logUserActivity(
      'EATERS_UPDATE',
      'eaters',
      `Updated ${mealTitle} Eaters (${eaterIds.length} members)`,
      `${mealTitle} eaters list updated to ${eaterIds.length} members by ${currentMember?.name || 'User'}.`,
      selectedDateStr
    );
  };

  const handleToggleMealProvided = (meal, provided) => {
    lastLocalEditTimeRef.current = Date.now();
    const eatersKey = meal === 'lunch' ? 'lunchEaters' : 'dinnerEaters';

    setDaysConfig(prev => {
      const updatedDays = prev.map(day => {
        if (day.date !== selectedDateStr) return day;
        return {
          ...day,
          [meal === 'lunch' ? 'lunchProvided' : 'dinnerProvided']: Boolean(provided),
          [eatersKey]: [],
        };
      });
      storage.saveDaysConfig(updatedDays);

      const currentDay = updatedDays.find(d => d.date === selectedDateStr);
      const eaterIds = [];
      const washersCount = meal === 'lunch' ? (Number(currentDay?.lunchWashers) === 2 ? 2 : 1) : 1;

      debouncedSyncAttendanceAndWasher(selectedDateStr, meal, Boolean(provided), eaterIds, washersCount, updatedDays);

      return updatedDays;
    });

    const mealTitle = meal === 'lunch' ? 'Lunch' : 'Dinner';
    logUserActivity(
      'MEAL_TOGGLE',
      'meal_status',
      `${mealTitle} Set to ${provided ? 'Available' : 'Not Available'}`,
      `${mealTitle} marked as ${provided ? 'Available / Cooked' : 'Not Available / Cancelled'} by ${currentMember?.name || 'User'}.`,
      selectedDateStr
    );
  };

  const handleToggleLunchWashers = (washersCount) => {
    lastLocalEditTimeRef.current = Date.now();
    setDaysConfig(prev => {
      const updatedDays = prev.map(day => {
        if (day.date !== selectedDateStr) return day;
        return {
          ...day,
          lunchWashers: washersCount,
        };
      });
      storage.saveDaysConfig(updatedDays);

      const currentDay = updatedDays.find(d => d.date === selectedDateStr);
      const isProvided = Boolean(currentDay?.lunchProvided);
      const eaterIds = currentDay?.lunchEaters || [];

      debouncedSyncAttendanceAndWasher(selectedDateStr, 'lunch', isProvided, eaterIds, washersCount, updatedDays);

      return updatedDays;
    });

    logUserActivity(
      'MEAL_TOGGLE',
      'meal_status',
      `Lunch Washer Count: ${washersCount}`,
      `Lunch washer requirement changed to ${washersCount} person(s) by ${currentMember?.name || 'User'}.`,
      selectedDateStr
    );
  };

  const handleAddMember = async ({ name, code, status, memberType = 'permanent', tenure_type, is_temporary }) => {
    if (!isAdmin) return;
    const seq = getNextMemberSequence(members);
    const assignedCode = code || seq.code;
    const assignedId = seq.id;
    const assignedOrder = seq.rotationOrder || seq.nextNum;
    const tenure = resolveMemberTenure({ memberType, tenure_type, is_temporary });

    const newMember = {
      id: assignedId,
      code: assignedCode,
      name,
      role: 'member',
      status: status || 'active',
      memberType: tenure,
      tenure_type: tenure,
      is_temporary: tenure === 'temporary',
      rotation_order: tenure === 'permanent' ? assignedOrder : null,
      has_login_set: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const isPermanent = tenure === 'permanent';
    const updatedQueue = isPermanent
      ? insertNewMemberIntoQueue(initialQueue, assignedId, 'permanent')
      : [...initialQueue];
    const rotationPosition = isPermanent ? updatedQueue.indexOf(assignedId) + 1 : null;

    // Persist new member to Supabase (if members table is reachable)
    const dbRecord = await supabaseService.addMemberToDatabase(newMember, rotationPosition);
    if (dbRecord?.id) {
      newMember.id = dbRecord.id;
    }
    const finalId = newMember.id;

    const finalQueue = isPermanent
      ? updatedQueue.map(id => (id === assignedId ? finalId : id))
      : [...initialQueue];
    const updatedMembers = supabaseService.deduplicateMembers([...members, newMember]);
    setMembers(updatedMembers);
    storage.saveMembers(updatedMembers);
    setInitialQueue(finalQueue);
    storage.saveInitialQueue(finalQueue);

    const updatedDays = daysConfig.map(day => {
      if (day.date && day.date < actualTodayDateStr) return day;
      return {
        ...day,
        lunchEaters: day.lunchEaters ? [...day.lunchEaters, finalId] : [finalId],
        dinnerEaters: day.dinnerEaters ? [...day.dinnerEaters, finalId] : [finalId],
      };
    });
    setDaysConfig(updatedDays);
    storage.saveDaysConfig(updatedDays);

    await supabaseService.saveApplicationRules({
      daysConfig: updatedDays,
      initialQueue: finalQueue,
    });

    // Persist to application_settings 'members_list' for 100% durable cloud persistence
    await supabaseService.saveMembersList(updatedMembers);

    logUserActivity(
      'MEMBER_ADD',
      'member',
      `Added New ${isPermanent ? 'Permanent' : 'Temporary'} Member: ${name}`,
      `${name} (${assignedCode}, ${isPermanent ? 'Permanent' : 'Temporary'}) was added ${isPermanent ? `to rotation queue at position #${rotationPosition}` : 'as attendance-based duty washer'} by Admin ${currentMember.name}.`,
      selectedDateStr
    );
  };

  const handleEditMember = async (id, newName, newMemberType) => {
    if (!isAdmin) return;
    const target = members.find(m => m.id === id);
    const oldName = target?.name || id;

    const updatedMembers = members.map(m => {
      if (m.id !== id) return m;
      const nextTenure = newMemberType
        ? (newMemberType === 'temporary' ? 'temporary' : 'permanent')
        : resolveMemberTenure(m);
      return {
        ...m,
        name: newName || m.name,
        role: isKavipriyan(m) ? 'primary_admin' : (isSuryakumar(m) ? 'member' : m.role),
        memberType: nextTenure,
        tenure_type: nextTenure,
        is_temporary: nextTenure === 'temporary',
        updatedAt: new Date().toISOString(),
      };
    });
    setMembers(updatedMembers);
    storage.saveMembers(updatedMembers);

    // Update queue if memberType changed
    let updatedQueue = [...initialQueue];
    if (newMemberType === 'permanent' && !updatedQueue.includes(id)) {
      updatedQueue.push(id);
      setInitialQueue(updatedQueue);
      storage.saveInitialQueue(updatedQueue);
    } else if (newMemberType === 'temporary') {
      updatedQueue = updatedQueue.filter(qId => qId !== id);
      setInitialQueue(updatedQueue);
      storage.saveInitialQueue(updatedQueue);
    }

    await supabaseService.saveMembersList(updatedMembers);

    const updatedTarget = updatedMembers.find(m => m.id === id);
    if (updatedTarget) {
      await supabaseService.updateMemberInDatabase(updatedTarget);
    }

    logUserActivity(
      'MEMBER_EDIT',
      'member',
      `Renamed Member: ${oldName} → ${newName}${newMemberType ? ` (${newMemberType})` : ''}`,
      `Member name was updated from "${oldName}" to "${newName}" by Admin ${currentMember.name}.`,
      selectedDateStr
    );
  };

  const handleToggleMemberStatus = async (id) => {
    if (!isAdmin) return;
    const target = members.find(m => m.id === id);
    const newStatus = target?.status === 'active' ? 'inactive' : 'active';

    const updatedMembers = members.map(m =>
      m.id === id
        ? {
            ...m,
            status: newStatus,
            updatedAt: new Date().toISOString(),
          }
        : m
    );
    setMembers(updatedMembers);
    storage.saveMembers(updatedMembers);
    await supabaseService.saveMembersList(updatedMembers);

    const updatedTarget = updatedMembers.find(m => m.id === id);
    if (updatedTarget) {
      await supabaseService.updateMemberInDatabase(updatedTarget);
    }

    logUserActivity(
      'MEMBER_STATUS',
      'member',
      `${newStatus === 'active' ? 'Reactivated' : 'Deactivated'} Member: ${target?.name}`,
      `${target?.name} (${target?.code}) status changed to ${newStatus} by Admin ${currentMember.name}.`,
      selectedDateStr
    );
  };

  const handleRemoveMember = async (id) => {
    if (!isAdmin) return;
    const target = members.find(m => m.id === id);
    if (!target) return;

    // Safety guard: Kavipriyan / primary admin cannot be removed
    const isPrimary = id === 'm1' || isKavipriyan(target);
    if (isPrimary) {
      alert('The primary administrator cannot be removed.');
      return;
    }

    const updatedMembers = members.filter(m => m.id !== id);
    const updatedQueue = initialQueue.filter(qId => qId !== id);
    const updatedAdmins = adminUserIds.filter(aId => aId !== id);

    const updatedDays = daysConfig.map(day => ({
      ...day,
      lunchEaters: (day.lunchEaters || []).filter(eId => eId !== id),
      dinnerEaters: (day.dinnerEaters || []).filter(eId => eId !== id),
    }));

    setMembers(updatedMembers);
    storage.saveMembers(updatedMembers);
    setInitialQueue(updatedQueue);
    setAdminUserIds(updatedAdmins);
    setDaysConfig(updatedDays);

    // Persist updated rules to Supabase
    await supabaseService.saveApplicationRules({
      daysConfig: updatedDays,
      initialQueue: updatedQueue,
      adminUserIds: updatedAdmins,
    });

    // Persist updated members_list to application_settings
    await supabaseService.saveMembersList(updatedMembers);

    // Delete member record from Supabase members table
    await supabaseService.deleteMemberFromDatabase(id, target.name);

    logUserActivity(
      'MEMBER_REMOVED',
      'member',
      `Removed Member: ${target.name}`,
      `Member ${target.name} (${target.code}) was removed from the roster and rotation queue by Admin ${currentMember.name}.`,
      selectedDateStr
    );
  };

  const handleClearActivityLogs = () => {
    if (!isAdmin) return;
    storage.saveActivityLogs([]);
    setActivityLogs([]);
  };

  const handleImportExcel = async (parsedData) => {
    if (!isAdmin) return;
    if (parsedData.daysConfig && parsedData.daysConfig.length > 0) {
      setDaysConfig(parsedData.daysConfig);
    }
    if (parsedData.attendanceLogs) {
      setAttendanceLogs(parsedData.attendanceLogs);
    }
    if (parsedData.detectedMembers && parsedData.detectedMembers.length > 0) {
      setMembers(parsedData.detectedMembers);
    }

    const rosterMembers = parsedData.detectedMembers && parsedData.detectedMembers.length > 0
      ? parsedData.detectedMembers
      : members;

    // Persist members with rotation order to Supabase
    await supabaseService.upsertMembersFromRoster(rosterMembers, initialQueue);

    // Store timetable matrix and rules in application_settings
    await supabaseService.saveApplicationRules({
      daysConfig: parsedData.daysConfig || daysConfig,
      initialQueue: initialQueue,
      adminUserIds,
      rosterRules: {
        sheetName: parsedData.sheetName,
        totalRows: parsedData.totalRows,
        lastMarkedDate: parsedData.lastMarkedDate,
      },
    });

    logUserActivity(
      'SYSTEM_IMPORT',
      'system',
      `Imported Timetable Excel (${parsedData.sheetName})`,
      `Synced ${parsedData.totalRows} days and ${parsedData.attendanceLogs?.length || 0} historical records (last marked: ${parsedData.lastMarkedDate || 'None'}) from uploaded Excel by Admin ${currentMember.name}.`,
      selectedDateStr
    );
  };

  const handleResetData = async () => {
    if (!isAdmin) return;
    storage.resetToDefault();
    setMembers(INITIAL_MEMBERS);
    const initialDays = ensureDaysCoverDate(storage.getDaysConfig(), actualTodayDateStr);
    const initialQ = INITIAL_MEMBERS.map(m => m.id);
    const defaultAdmins = ['m5'];
    setDaysConfig(initialDays);
    setAttendanceLogs(storage.getAttendanceLogs());
    setInitialQueue(initialQ);
    setActivityLogs(storage.getActivityLogs());
    setAdminUserIds(defaultAdmins);
    setSelectedDateStr(actualTodayDateStr);

    // Sync reset seed data to Supabase
    await supabaseService.upsertMembersFromRoster(INITIAL_MEMBERS, initialQ);
    await supabaseService.saveApplicationRules({
      daysConfig: initialDays,
      initialQueue: initialQ,
      adminUserIds: defaultAdmins,
      rosterRules: { resetToDefault: true },
    });
  };

  // Handle Create Reimbursement Bill (persists to public.bills against initiating member UUID + metadata)
  const handleCreateBill = useCallback(async (billData) => {
    lastLocalEditTimeRef.current = Date.now();
    const existing = storage.getReimbursementBills() || [];
    const nextReceiptId = storage.generateNextReceiptId(existing);
    const initiatorUuid = resolveMemberUuid(
      billData.created_by_member_id || currentMember || billData.paidByMemberId,
      members
    );
    const rawDateTime = billData.billDateTime || new Date().toISOString();
    const billDateYmd = String(billData.bill_date || rawDateTime).slice(0, 10);
    const billTitle = String(billData.title || billData.expenseType || 'General Expense').trim();
    const billAmount = Number(billData.totalAmount ?? billData.amount ?? 0) || 0;

    const newBill = {
      id: `bill-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      supabaseBillId: null,
      receiptId: nextReceiptId,
      billDateTime: rawDateTime,
      bill_date: billDateYmd,
      created_by_member_id: initiatorUuid || currentMember?.auth_id || null,
      title: billTitle,
      amount: billAmount,
      paidByMemberId: billData.paidByMemberId || currentMember?.id || 'm1',
      paidByMemberName: billData.paidByMemberName || currentMember?.name || 'Member',
      paidByMemberCode: billData.paidByMemberCode || currentMember?.code || 'M1',
      expenseType: billTitle,
      lineItems: Array.isArray(billData.lineItems) ? billData.lineItems : [],
      splitMembers: Array.isArray(billData.splitMembers) ? billData.splitMembers : [],
      totalAmount: billAmount,
      createdBy: currentMember?.id || 'unknown',
      creatorName: currentMember?.name || 'Member',
      creatorEmail: userEmail || '',
      createdAt: new Date().toISOString(),
    };

    setBills(prev => {
      const filtered = (prev || []).filter(b => b.id !== newBill.id);
      const nextList = [newBill, ...filtered];
      storage.saveReimbursementBills(nextList);
      return nextList;
    });

    let persistedBill = newBill;
    try {
      const dbResult = await supabaseService.createBillInDatabase(newBill, members);
      if (dbResult?.bill) {
        persistedBill = dbResult.bill;
        setBills(prev => {
          const nextList = (prev || []).map(b => (b.id === newBill.id ? persistedBill : b));
          storage.saveReimbursementBills(nextList);
          return nextList;
        });
      }
    } catch (dbErr) {
      console.warn('[BillScreen] Non-fatal: Supabase sync error for new bill:', dbErr);
    }

    try {
      if (typeof logActivityAction === 'function') {
        await logActivityAction(
          'Bill Created',
          `Expense receipt ${nextReceiptId} for ₹${persistedBill.totalAmount.toLocaleString('en-IN')} (${persistedBill.expenseType}) recorded by ${currentMember?.name || 'User'}.`,
          'bill'
        );
      }
    } catch (actErr) {
      console.warn('[BillScreen] Non-fatal: Activity log error on bill create:', actErr);
    }

    return persistedBill;
  }, [currentMember, members, userEmail, logActivityAction]);

  // Handle Delete Reimbursement Bill
  const handleDeleteBill = useCallback(async (billId) => {
    lastLocalEditTimeRef.current = Date.now();
    const cachedBills = storage.getReimbursementBills() || [];
    let target = cachedBills.find(b => b.id === billId) || null;
    setBills(prev => {
      if (!target) target = (prev || []).find(b => b.id === billId) || null;
      const remaining = (prev || []).filter(b => b.id !== billId);
      storage.saveReimbursementBills(remaining);
      return remaining;
    });

    try {
      await supabaseService.deleteReimbursementBill(billId, target?.supabaseBillId || null);
    } catch (dbErr) {
      console.warn('[BillScreen] Non-fatal: Supabase sync error on bill delete:', dbErr);
    }

    if (target) {
      try {
        if (typeof logActivityAction === 'function') {
          await logActivityAction(
            'Bill Deleted',
            `Receipt ${target.receiptId} (₹${Number(target.totalAmount || 0).toLocaleString('en-IN')}) was removed by ${currentMember?.name || 'User'}.`,
            'bill'
          );
        }
      } catch (actErr) {
        console.warn('[BillScreen] Non-fatal: Activity log error on bill delete:', actErr);
      }
    }
  }, [currentMember, logActivityAction]);

  const activeMembers = members.filter(m => m && !isTestMember(m) && !isInactiveMember(m) && m.status === 'active');

  // 1. Initial Session Loading Indicator
  if (authLoading) {
    return (
      <div className="min-h-screen w-full bg-[#F5F7FA] dark:bg-[#080E1A] flex flex-col items-center justify-center p-4 selection:bg-[#007BFF]/20 dark:selection:bg-[#00C8FF]/30 selection:text-current font-sans">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#00C8FF] via-[#007BFF] to-[#0066FF] text-white border border-[#00E5FF]/40 flex items-center justify-center font-bold text-xl shadow-[0_6px_20px_rgba(0,123,255,0.35)] animate-pulse">
            VW
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-bold font-display tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">Vessel Wash System</h2>
            <div className="flex items-center justify-center gap-2 text-xs text-[#475569] dark:text-[#94A3B8] font-medium">
              <span className="w-3.5 h-3.5 border-2 border-black/20 dark:border-white/20 border-t-black dark:border-t-white rounded-full animate-spin" />
              <span>Verifying authentication session...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Unauthenticated Screen (Strict Supabase Auth Login)
  if (!session) {
    return (
      <AuthScreen
        onAuthSuccess={(newSession) => setSession(newSession)}
        members={members}
      />
    );
  }

  return (
    <div className="w-full h-full min-h-[100dvh] max-h-[100dvh] overflow-hidden flex flex-col items-center bg-[#F5F7FA] dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] selection:bg-[#0B1E38]/20 dark:selection:bg-[#3B82F6]/30 selection:text-current font-sans">
      {/* Locked Full-Viewport Shell Container (Mobile: full-width / max 430px, Tablet: md:max-w-3xl, Desktop: lg:max-w-6xl) */}
      <div className="w-full max-w-full sm:max-w-[430px] md:max-w-3xl lg:max-w-6xl h-full max-h-[100dvh] flex flex-col bg-[#F5F7FA] dark:bg-[#080E1A] shadow-2xl relative border-x-0 sm:border-x border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] overflow-hidden">
        {/* Top Header: strictly static (shrink-0) */}
        <TopAppBar
          title="Vessel Washing"
          currentDateStr={formatHeaderDate(actualTodayDateStr)}
          isAdmin={isAdmin}
          userName={userName}
          userEmail={userEmail}
          currentMember={currentMember}
          memberCode={currentMember?.code}
          onSignOut={handleSignOut}
          onToggleAdminMode={handleToggleAdminMode}
          allMembers={members}
          adminUserIds={adminUserIds}
          onSettingsClick={handleOpenSettings}
          isLiveConnected={isSupabaseConfigured}
        />

        {/* Middle Content Area (Confine all vertical scrolling exclusively here) */}
        <main className="flex-1 overflow-y-auto overscroll-contain w-full min-h-0">
          {activeTab === 'today' && (
            <TodayScreen
              currentDateStr={actualTodayDateStr}
              selectedDateStr={selectedDateStr}
              onSelectDate={handleSelectDate}
              availableDays={daysConfig}
              todayConfig={currentDayConfig}
              computedToday={computedCurrentDay}
              activeMembers={activeMembers}
              allMembers={members}
              queue={currentDayQueue}
              attendanceLogs={attendanceLogs}
              isAdmin={isAdmin}
              onMarkAttendance={handleMarkAttendance}
              onUpdateEaters={handleUpdateEaters}
              onToggleMealProvided={handleToggleMealProvided}
              onToggleLunchWashers={handleToggleLunchWashers}
              onResetAttendanceForSlot={handleResetAttendanceForSlot}
            />
          )}

          {activeTab === 'members' && (
            <MembersScreen
              members={members}
              queue={currentDayQueue}
              attendanceLogs={attendanceLogs}
              isAdmin={isAdmin}
              isPrimaryAdmin={isPrimaryAdmin}
              adminUserIds={adminUserIds}
              onToggleAdminRole={handleToggleAdminRole}
              onAddMember={handleAddMember}
              onEditMember={handleEditMember}
              onToggleMemberStatus={handleToggleMemberStatus}
              onRemoveMember={handleRemoveMember}
              onRefreshMembers={handleRefreshMembers}
            />
          )}

          {activeTab === 'bill' && (
            <BillScreen
              bills={bills}
              members={members}
              currentMember={currentMember}
              isAdmin={isAdmin}
              userEmail={userEmail}
              onSaveBill={handleCreateBill}
              onDeleteBill={handleDeleteBill}
              todayDateStr={actualTodayDateStr}
            />
          )}

          {activeTab === 'history' && (
            <HistoryScreen
              attendanceLogs={attendanceLogs}
              members={members}
              daysConfig={daysConfig}
              computedDays={computedDays}
              selectedDateStr={selectedDateStr}
              onSelectDate={handleSelectDate}
              onTabChange={handleTabChange}
              todayDateStr={actualTodayDateStr}
              isAdmin={isAdmin}
              currentMember={currentMember}
            />
          )}

          {activeTab === 'activity' && (
            <ActivityScreen
              activityLogs={activityLogs}
              members={members}
              isAdmin={isAdmin}
              onClearLogs={handleClearActivityLogs}
            />
          )}
        </main>

        {/* Bottom Navigation */}
        <BottomNav
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onOpenSettings={handleOpenSettings}
        />

        {/* Settings & Management Hub */}
        <SettingsModal
          isOpen={settingsOpen}
          onClose={handleCloseSettings}
          onTabChange={handleTabChange}
          isAdmin={isAdmin}
          isPrimaryAdmin={isPrimaryAdmin}
          userName={userName}
          userEmail={userEmail}
          onSignOut={handleSignOut}
          members={members}
          queue={currentDayQueue}
          attendanceLogs={attendanceLogs}
          computedDays={computedDays}
          todayDateStr={actualTodayDateStr}
          adminUserIds={adminUserIds}
          onToggleAdminRole={handleToggleAdminRole}
          onAddMember={handleAddMember}
          onEditMember={handleEditMember}
          onToggleMemberStatus={handleToggleMemberStatus}
          onRemoveMember={handleRemoveMember}
          onRefreshMembers={handleRefreshMembers}
          onImportExcel={handleImportExcel}
          onResetData={handleResetData}
          activityLogs={activityLogs}
          onClearLogs={handleClearActivityLogs}
        />
      </div>
    </div>
  );
}
