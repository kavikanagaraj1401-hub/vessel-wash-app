import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Sun,
  Moon,
  Check,
  UtensilsCrossed,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import { assignSlot, assignLunchPair } from '../logic/rotationEngine';
import { getTodayDateStr, formatHeaderDate } from '../logic/dateUtils';
import { ThemeVesselWashingAnimation } from '../components/today/ThemeVesselWashingAnimation';
import { useTheme } from '../context/ThemeContext';

/**
 * Home Page (TodayScreen) with Strict 4-Step Vertical Hierarchy:
 * 1. Lunch or Dinner (Meal session selector)
 * 2. Food Available or Not Available (Meal availability toggle)
 * 3. Select Who Ate? (Member attendance selector chips)
 * 4. Today's Washer & Next Washer (Focal washer card + animation + next washer)
 *
 * Dynamic Day (Lunch) vs. Night (Dinner) Scenario Theming:
 * - Lunch: Warm daylight amber/gold/sunlit ivory accents (#ECBD56, #E0851A)
 * - Dinner: Deep evening slate/indigo/night-sky accents (#2563EB, #6366F1, #818CF8)
 */
export function TodayScreen({
  currentDateStr = getTodayDateStr(),
  selectedDateStr = getTodayDateStr(),
  onSelectDate,
  availableDays = [],
  todayConfig,
  computedToday,
  activeMembers = [],
  allMembers = [],
  queue = [],
  attendanceLogs = [],
  isAdmin = false,
  onMarkAttendance,
  onUpdateEaters,
  onToggleMealProvided,
  onToggleLunchWashers,
  onResetAttendanceForSlot,
}) {
  const { isDark } = useTheme();

  // Selected meal session: defaults smartly based on time of day (Lunch 06:00-15:59, Dinner 16:00-05:59)
  const [selectedMeal, setSelectedMeal] = useState(() => {
    const currentHour = new Date().getHours();
    return (currentHour >= 6 && currentHour < 16) ? 'lunch' : 'dinner';
  });

  const handleSelectMeal = (meal) => {
    setSelectedMeal(meal);
  };

  const memberMap = useMemo(() => new Map(allMembers.map((m) => [m.id, m])), [allMembers]);

  // Food Availability state persists from todayConfig across navigation
  const [sessionMealProvided, setSessionMealProvided] = useState(() => ({
    lunch: Boolean(todayConfig?.lunchProvided),
    dinner: Boolean(todayConfig?.dinnerProvided),
  }));

  // Eaters list persists from todayConfig across navigation
  const [sessionEaters, setSessionEaters] = useState(() => ({
    lunch: Array.isArray(todayConfig?.lunchEaters) ? todayConfig.lunchEaters : [],
    dinner: Array.isArray(todayConfig?.dinnerEaters) ? todayConfig.dinnerEaters : [],
  }));

  // Synchronize state when todayConfig changes
  useEffect(() => {
    if (todayConfig) {
      setSessionMealProvided({
        lunch: Boolean(todayConfig.lunchProvided),
        dinner: Boolean(todayConfig.dinnerProvided),
      });
      setSessionEaters({
        lunch: Array.isArray(todayConfig.lunchEaters) ? todayConfig.lunchEaters : [],
        dinner: Array.isArray(todayConfig.dinnerEaters) ? todayConfig.dinnerEaters : [],
      });
    }
  }, [
    todayConfig?.date,
    todayConfig?.lunchProvided,
    todayConfig?.dinnerProvided,
    JSON.stringify(todayConfig?.lunchEaters),
    JSON.stringify(todayConfig?.dinnerEaters),
  ]);

  const currentEaters = sessionEaters[selectedMeal] || [];
  const currentEaterSet = useMemo(() => new Set(currentEaters), [currentEaters]);

  const isMealProvided = Boolean(sessionMealProvided[selectedMeal]);

  // Toggle food availability
  const handleToggleSessionMeal = useCallback((provided) => {
    setSessionMealProvided((prev) => ({
      ...prev,
      [selectedMeal]: provided,
    }));
    setSessionEaters((prev) => ({
      ...prev,
      [selectedMeal]: [],
    }));

    if (onToggleMealProvided) {
      onToggleMealProvided(selectedMeal, provided);
    }
  }, [selectedMeal, onToggleMealProvided]);

  // Toggle eater attendance
  const handleToggleEater = useCallback((memberId, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const currentList = sessionEaters[selectedMeal] || [];
    const updatedSet = new Set(currentList);
    if (updatedSet.has(memberId)) {
      updatedSet.delete(memberId);
    } else {
      updatedSet.add(memberId);
    }
    const updatedArray = Array.from(updatedSet);
    setSessionEaters((prev) => ({
      ...prev,
      [selectedMeal]: updatedArray,
    }));
    if (onUpdateEaters) {
      onUpdateEaters(selectedMeal, updatedArray);
    }
  }, [selectedMeal, sessionEaters, onUpdateEaters]);

  const handleSelectAllEaters = useCallback((e) => {
    if (e) e.preventDefault();
    const allIds = activeMembers.map((m) => m.id);
    setSessionEaters((prev) => ({
      ...prev,
      [selectedMeal]: allIds,
    }));
    if (onUpdateEaters) {
      onUpdateEaters(selectedMeal, allIds);
    }
  }, [selectedMeal, activeMembers, onUpdateEaters]);

  const handleClearAllEaters = useCallback((e) => {
    if (e) e.preventDefault();
    setSessionEaters((prev) => ({
      ...prev,
      [selectedMeal]: [],
    }));
    if (onUpdateEaters) {
      onUpdateEaters(selectedMeal, []);
    }
  }, [selectedMeal, onUpdateEaters]);

  // Washer requirement (Single vs Multiple for lunch)
  const userChosenWashers = Number(todayConfig?.lunchWashers) === 2 ? 2 : 1;
  const washersCount = selectedMeal === 'lunch' ? userChosenWashers : 1;

  // Compute live assignments strictly following rotation rules dynamically based on attendance
  const { liveAssignedSlots, liveNextWasherId } = useMemo(() => {
    if (!isMealProvided) {
      return { liveAssignedSlots: [], liveNextWasherId: queue[0] || null };
    }

    const activeEaterList = currentEaters.filter((id) => {
      const m = memberMap.get(id);
      return m && m.status === 'active';
    });

    if (activeEaterList.length === 0) {
      return { liveAssignedSlots: [], liveNextWasherId: queue[0] || null };
    }

    // Lunch with 2 washers
    if (selectedMeal === 'lunch' && washersCount === 2 && activeEaterList.length >= 2) {
      const { assigned1, assigned2, updatedQueue } = assignLunchPair(queue, activeEaterList, allMembers);
      const slots = [
        {
          id: `${todayConfig?.date || 'today'}-lunch-1`,
          date: todayConfig?.date,
          meal: 'lunch',
          slotIndex: 1,
          assignedMemberId: assigned1,
          assignedMemberName: assigned1 ? memberMap.get(assigned1)?.name : null,
        },
        {
          id: `${todayConfig?.date || 'today'}-lunch-2`,
          date: todayConfig?.date,
          meal: 'lunch',
          slotIndex: 2,
          assignedMemberId: assigned2,
          assignedMemberName: assigned2 ? memberMap.get(assigned2)?.name : null,
        },
      ];
      return {
        liveAssignedSlots: slots,
        liveNextWasherId: updatedQueue[0] || null,
      };
    } else {
      // Single washer
      const { assignedId, updatedQueue } = assignSlot(queue, activeEaterList, allMembers);
      const slots = [
        {
          id: `${todayConfig?.date || 'today'}-${selectedMeal}-1`,
          date: todayConfig?.date,
          meal: selectedMeal,
          slotIndex: 1,
          assignedMemberId: assignedId,
          assignedMemberName: assignedId ? memberMap.get(assignedId)?.name : null,
        },
      ];
      return {
        liveAssignedSlots: slots,
        liveNextWasherId: updatedQueue[0] || null,
      };
    }
  }, [selectedMeal, isMealProvided, washersCount, currentEaters, queue, todayConfig?.date, memberMap, allMembers]);

  const nextMember = liveNextWasherId ? memberMap.get(liveNextWasherId) : null;

  // Yesterday's Washer Context
  const yesterdayWasherName = useMemo(() => {
    try {
      const d = new Date(selectedDateStr || currentDateStr);
      d.setDate(d.getDate() - 1);
      const yStr = d.toISOString().split('T')[0];
      const log = (attendanceLogs || []).find((l) => {
        const ld = l.date || l.marked_date;
        return ld === yStr && (l.status === 'present' || l.status === 'completed' || l.washer_name);
      });
      if (log) {
        return log.washer_name || log.member_name || (log.member_id && memberMap.get(log.member_id)?.name);
      }
    } catch {}
    return 'Marudhu';
  }, [selectedDateStr, currentDateStr, attendanceLogs, memberMap]);

  // Primary Assigned Washer
  const primarySlot = liveAssignedSlots[0];
  const secondarySlot = liveAssignedSlots[1];

  const primaryMember = primarySlot?.assignedMemberId ? memberMap.get(primarySlot.assignedMemberId) : null;
  const secondaryMember = secondarySlot?.assignedMemberId ? memberMap.get(secondarySlot.assignedMemberId) : null;

  const primaryWasherName = primaryMember?.name || primarySlot?.assignedMemberName || (isMealProvided ? 'Selecting Attendees' : 'Food Not Available');
  const secondaryWasherName = secondaryMember?.name || secondarySlot?.assignedMemberName;

  // Wash duty attendance log for today's primary slot
  const primaryLog = useMemo(() => {
    if (!primarySlot || !attendanceLogs) return null;
    return attendanceLogs.find(
      (l) =>
        l.slotId === primarySlot.id ||
        (l.date === primarySlot.date && l.meal === primarySlot.meal && l.slotIndex === primarySlot.slotIndex)
    );
  }, [primarySlot, attendanceLogs]);

  const isPrimaryWashed = primaryLog?.status === 'present' || primaryLog?.status === 'completed';
  const isPrimaryAbsent = primaryLog?.status === 'absent';
  const isPrimaryPending = !isPrimaryWashed && !isPrimaryAbsent;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-4 sm:space-y-5">
      {/* ========================================================================= */}
      {/* EXISTING TOP HEADER BAR (KEPT AS-IS)                                      */}
      {/* ========================================================================= */}
      <header className="flex items-end justify-between gap-4 pb-1">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#848A96] dark:text-[#64748B] block mb-1">
            Daily Rotation
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111216] dark:text-[#F7F6F3]">
            Today's Vessel Washer
          </h1>
          <p className="text-xs text-[#555962] dark:text-[#9BA3AF] mt-0.5 tabular-nums">
            {formatHeaderDate(selectedDateStr || currentDateStr)}
          </p>
        </div>

        {/* Subtle live session status pill */}
        <div className="shrink-0">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
            selectedMeal === 'lunch'
              ? 'bg-[#ECBD56]/15 text-[#111216] dark:text-[#ECBD56] border-[#ECBD56]/30'
              : 'bg-[#2563EB]/15 text-[#2563EB] dark:text-[#BFB4FF] border-[#2563EB]/30'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isMealProvided ? 'bg-[#22AC77] dark:bg-[#4ADE80]' : 'bg-[#848A96]'}`} />
            <span>{selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} &bull; {isMealProvided ? 'Food Active' : 'No Food'}</span>
          </span>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 1. LUNCH OR DINNER (MEAL SESSION SELECTOR)                                */}
      {/* ========================================================================= */}
      <section className={`rounded-[22px] p-3.5 sm:p-4 border transition-all duration-300 shadow-2xs ${
        selectedMeal === 'lunch'
          ? 'bg-white dark:bg-[#171F2C] border-[#ECBD56]/35 dark:border-[#ECBD56]/35'
          : 'bg-white dark:bg-[#141B26] border-[#6366F1]/30 dark:border-[#6366F1]/35'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#555962] dark:text-[#9BA3AF]">
              1. MEAL SESSION
            </span>
            <span className="text-xs text-[#848A96] dark:text-[#64748B]">&bull;</span>
            <span className={`text-xs font-semibold ${
              selectedMeal === 'lunch'
                ? 'text-[#E0851A] dark:text-[#ECBD56]'
                : 'text-[#2563EB] dark:text-[#818CF8]'
            }`}>
              {selectedMeal === 'lunch' ? 'Day Scenario (Lunch)' : 'Night Scenario (Dinner)'}
            </span>
          </div>

          {/* Day (Lunch) vs Night (Dinner) Segmented Switcher */}
          <div className="p-1 rounded-full bg-[#EAE8E2] dark:bg-[#1F2A3C] border border-black/[0.05] dark:border-white/[0.05] grid grid-cols-2 gap-1 w-full sm:w-auto">
            {/* Lunch Tab (Daylight Amber/Gold) */}
            <button
              type="button"
              onClick={() => handleSelectMeal('lunch')}
              className={`flex items-center justify-center gap-2 py-2 px-4 rounded-full text-xs transition-all duration-200 select-none cursor-pointer ${
                selectedMeal === 'lunch'
                  ? 'bg-[#ECBD56] text-[#111216] font-bold shadow-xs'
                  : 'text-[#555962] dark:text-[#9BA3AF] hover:text-[#111216] dark:hover:text-[#F7F6F3]'
              }`}
            >
              <Sun className="w-4 h-4" strokeWidth={selectedMeal === 'lunch' ? 2.5 : 2} />
              <span>Lunch</span>
              {sessionMealProvided.lunch && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#22AC77] dark:bg-[#4ADE80]" title="Lunch food available" />
              )}
            </button>

            {/* Dinner Tab (Evening Indigo/Night-Sky) */}
            <button
              type="button"
              onClick={() => handleSelectMeal('dinner')}
              className={`flex items-center justify-center gap-2 py-2 px-4 rounded-full text-xs transition-all duration-200 select-none cursor-pointer ${
                selectedMeal === 'dinner'
                  ? 'bg-[#2563EB] dark:bg-[#6366F1] text-white font-bold shadow-xs'
                  : 'text-[#555962] dark:text-[#9BA3AF] hover:text-[#111216] dark:hover:text-[#F7F6F3]'
              }`}
            >
              <Moon className="w-4 h-4" strokeWidth={selectedMeal === 'dinner' ? 2.5 : 2} />
              <span>Dinner</span>
              {sessionMealProvided.dinner && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#22AC77] dark:bg-[#4ADE80]" title="Dinner food available" />
              )}
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. FOOD AVAILABLE OR NOT AVAILABLE (SESSION AVAILABILITY TOGGLE)           */}
      {/* ========================================================================= */}
      <section className={`rounded-[22px] p-4 sm:p-5 border transition-all duration-300 shadow-2xs ${
        selectedMeal === 'lunch'
          ? 'bg-white dark:bg-[#171F2C] border-[#ECBD56]/25 dark:border-[#ECBD56]/25'
          : 'bg-white dark:bg-[#141B26] border-[#6366F1]/25 dark:border-[#6366F1]/25'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#555962] dark:text-[#9BA3AF]">
                2. FOOD AVAILABILITY
              </span>
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                isMealProvided
                  ? 'bg-[#22AC77]/10 text-[#22AC77] dark:bg-[#4ADE80]/15 dark:text-[#4ADE80] border border-[#22AC77]/20 dark:border-[#4ADE80]/20'
                  : 'bg-black/5 dark:bg-white/10 text-[#848A96] dark:text-[#64748B]'
              }`}>
                {isMealProvided ? 'Food Available ✓' : 'Not Available'}
              </span>
            </div>
            <h3 className="text-sm sm:text-base font-semibold text-[#111216] dark:text-[#F7F6F3] mt-0.5">
              Is {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} cooked and served?
            </h3>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            {/* Lunch Washer Count Toggle (Single vs Dual) */}
            {selectedMeal === 'lunch' && isMealProvided && (
              <div className="p-0.5 rounded-full bg-[#EAE8E2] dark:bg-[#1F2A3C] border border-black/[0.05] dark:border-white/[0.05] inline-flex items-center">
                <button
                  type="button"
                  onClick={() => onToggleLunchWashers && onToggleLunchWashers(1)}
                  className={`py-1 px-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    washersCount === 1
                      ? 'bg-[#ECBD56] text-[#111216] shadow-2xs font-bold'
                      : 'text-[#848A96] dark:text-[#64748B] hover:text-[#111216] dark:hover:text-[#F7F6F3]'
                  }`}
                >
                  1 Washer
                </button>
                <button
                  type="button"
                  onClick={() => onToggleLunchWashers && onToggleLunchWashers(2)}
                  className={`py-1 px-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    washersCount === 2
                      ? 'bg-[#ECBD56] text-[#111216] shadow-2xs font-bold'
                      : 'text-[#848A96] dark:text-[#64748B] hover:text-[#111216] dark:hover:text-[#F7F6F3]'
                  }`}
                >
                  2 Washers
                </button>
              </div>
            )}

            {/* Food Available / Not Available Toggle Button */}
            <button
              type="button"
              onClick={() => handleToggleSessionMeal(!isMealProvided)}
              className={`inline-flex items-center justify-center gap-2 py-2 px-4 rounded-full text-xs font-bold transition-all active-scale cursor-pointer ${
                isMealProvided
                  ? 'bg-[#22AC77]/15 text-[#22AC77] dark:bg-[#4ADE80]/15 dark:text-[#4ADE80] border border-[#22AC77]/30 dark:border-[#4ADE80]/30 hover:bg-[#22AC77]/20 shadow-xs'
                  : selectedMeal === 'lunch'
                  ? 'bg-[#ECBD56] text-[#111216] hover:bg-[#DEAA3E] shadow-xs'
                  : 'bg-[#2563EB] dark:bg-[#6366F1] text-white hover:opacity-90 shadow-xs'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              <span>{isMealProvided ? 'Food Served ✓' : 'Mark Food Available'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. SELECT WHO ATE? (MEMBER ATTENDANCE SELECTOR CHIPS)                      */}
      {/* ========================================================================= */}
      <section className={`rounded-[22px] p-4 sm:p-5 border transition-all duration-300 shadow-2xs ${
        selectedMeal === 'lunch'
          ? 'bg-white dark:bg-[#171F2C] border-[#ECBD56]/25 dark:border-[#ECBD56]/25'
          : 'bg-white dark:bg-[#141B26] border-[#6366F1]/25 dark:border-[#6366F1]/25'
      }`}>
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-black/[0.06] dark:border-white/[0.06]">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#555962] dark:text-[#9BA3AF] block">
              3. SELECT WHO ATE?
            </span>
            <h3 className="text-sm sm:text-base font-semibold text-[#111216] dark:text-[#F7F6F3] mt-0.5">
              Attendance for {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'}
            </h3>
          </div>

          {isMealProvided && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllEaters}
                className={`text-xs font-semibold hover:underline cursor-pointer ${
                  selectedMeal === 'lunch'
                    ? 'text-[#111216] dark:text-[#ECBD56]'
                    : 'text-[#2563EB] dark:text-[#818CF8]'
                }`}
              >
                Select All
              </button>
              <span className="text-[#848A96] dark:text-[#64748B]">&bull;</span>
              <button
                type="button"
                onClick={handleClearAllEaters}
                className="text-xs font-medium text-[#555962] dark:text-[#9BA3AF] hover:text-[#111216] dark:hover:text-[#F7F6F3] cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        <div className="pt-3">
          {!isMealProvided ? (
            <div className="py-6 px-4 rounded-[16px] bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.05] dark:border-white/[0.06] text-center space-y-1">
              <p className="text-xs font-semibold text-[#111216] dark:text-[#F7F6F3]">
                {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} is currently marked not available
              </p>
              <p className="text-[11px] text-[#848A96] dark:text-[#64748B]">
                Toggle "Mark Food Available" above to record attending members and assign today's washer.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#555962] dark:text-[#9BA3AF]">
                <span>Tap members to toggle participation:</span>
                <span className="font-semibold text-[#111216] dark:text-[#F7F6F3] tabular-nums">
                  {currentEaters.length} of {activeMembers.length} selected
                </span>
              </div>

              {/* Attendance Selection Chips styled with active session palette */}
              <div className="flex flex-wrap gap-2 pt-0.5">
                {activeMembers.map((member) => {
                  const ate = currentEaterSet.has(member.id);

                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={(e) => handleToggleEater(member.id, e)}
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs transition-all duration-150 select-none active-scale cursor-pointer ${
                        ate
                          ? selectedMeal === 'lunch'
                            ? 'bg-[#ECBD56] text-[#111216] font-bold shadow-xs'
                            : 'bg-[#2563EB] dark:bg-[#6366F1] text-white font-bold shadow-xs'
                          : 'bg-[#EAE8E2] text-[#555962] dark:bg-[#1F2A3C] dark:text-[#9BA3AF] border border-black/[0.06] dark:border-white/[0.06] hover:bg-black/[0.04] dark:hover:bg-white/[0.08]'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-extrabold tabular-nums ${
                          ate
                            ? selectedMeal === 'lunch'
                              ? 'bg-[#111216]/15 text-[#111216]'
                              : 'bg-white/20 text-white'
                            : 'bg-black/5 dark:bg-white/10 text-current'
                        }`}
                      >
                        {member.code}
                      </span>
                      <span>{member.name}</span>
                      {ate && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. TODAY'S WASHER & NEXT WASHER (HERO FOCAL CARD)                         */}
      {/* ========================================================================= */}
      <section className={`relative overflow-hidden rounded-[24px] p-6 sm:p-8 border transition-all duration-300 ${
        selectedMeal === 'lunch'
          ? 'bg-white dark:bg-[#171F2C] border-[#ECBD56]/35 shadow-[0_8px_32px_rgba(236,189,86,0.08)] dark:shadow-[0_8px_32px_rgba(236,189,86,0.12)]'
          : 'bg-white dark:bg-[#141B26] border-[#6366F1]/35 shadow-[0_8px_32px_rgba(99,102,241,0.08)] dark:shadow-[0_8px_32px_rgba(99,102,241,0.14)]'
      }`}>
        {/* Top Header Bar inside Hero */}
        <div className="flex items-center justify-between pb-4 border-b border-black/[0.06] dark:border-white/[0.06] relative z-10">
          <div className="flex items-center gap-2">
            <span className={`text-[11px] font-bold uppercase tracking-[0.08em] ${
              selectedMeal === 'lunch'
                ? 'text-[#E0851A] dark:text-[#ECBD56]'
                : 'text-[#2563EB] dark:text-[#818CF8]'
            }`}>
              4. TODAY'S WASHER &bull; {selectedMeal.toUpperCase()}
            </span>
          </div>

          <div>
            {!isMealProvided ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-black/[0.04] dark:bg-white/[0.06] text-[#848A96] dark:text-[#64748B] border border-black/[0.06] dark:border-white/[0.08]">
                Duty Paused
              </span>
            ) : isPrimaryWashed ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#22AC77]/10 text-[#22AC77] dark:bg-[#4ADE80]/15 dark:text-[#4ADE80] border border-[#22AC77]/20 dark:border-[#4ADE80]/25">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Vessels Washed
              </span>
            ) : isPrimaryAbsent ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#D9483B]/10 text-[#D9483B] dark:bg-[#FF5A4E]/15 dark:text-[#FF5A4E] border border-[#D9483B]/20 dark:border-[#FF5A4E]/25">
                <XCircle className="w-3.5 h-3.5" />
                Duty Skipped
              </span>
            ) : (
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold shadow-xs ${
                selectedMeal === 'lunch'
                  ? 'bg-[#ECBD56] text-[#111216]'
                  : 'bg-[#2563EB] dark:bg-[#6366F1] text-white'
              }`}>
                <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                Pending Duty
              </span>
            )}
          </div>
        </div>

        {/* Center Display: Big Name, Partner, Yesterday/Tomorrow Context, & Animation */}
        <div className="py-6 sm:py-7 flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2.5 min-w-0 flex-1">
            {/* Yesterday Context Line */}
            <p className="text-xs text-[#848A96] dark:text-[#64748B] font-medium tracking-tight">
              Yesterday &bull; <span className="text-[#111216] dark:text-[#F7F6F3] font-semibold">{yesterdayWasherName}</span>
            </p>

            {/* Main Focal Washer Name */}
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111216] dark:text-[#F7F6F3] leading-tight">
                {primaryWasherName}
              </h2>
              {primaryMember?.code && (
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold border tabular-nums ${
                  selectedMeal === 'lunch'
                    ? 'bg-[#ECBD56]/20 text-[#111216] dark:text-[#ECBD56] border-[#ECBD56]/40'
                    : 'bg-[#2563EB]/15 text-[#2563EB] dark:text-[#818CF8] border-[#2563EB]/30'
                }`}>
                  {primaryMember.code}
                </span>
              )}
            </div>

            {/* Secondary Partner Washer (for dual lunch) */}
            {washersCount === 2 && secondaryWasherName && (
              <div className="flex items-center gap-2 pt-0.5">
                <span className="text-sm font-medium text-[#555962] dark:text-[#9BA3AF]">&amp; Partner:</span>
                <span className="text-base font-semibold text-[#111216] dark:text-[#F7F6F3]">{secondaryWasherName}</span>
                {secondaryMember?.code && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-black/[0.04] dark:bg-white/[0.08] text-[#111216] dark:text-[#F7F6F3]">
                    {secondaryMember.code}
                  </span>
                )}
              </div>
            )}

            {/* Tomorrow / Next Washer in Rotation Context Line */}
            <p className="text-xs text-[#848A96] dark:text-[#64748B] font-medium tracking-tight pt-0.5">
              Tomorrow (Next Washer) &bull;{' '}
              <span className={`font-semibold ${
                selectedMeal === 'lunch'
                  ? 'text-[#111216] dark:text-[#ECBD56]'
                  : 'text-[#2563EB] dark:text-[#818CF8]'
              }`}>
                {nextMember ? `${nextMember.name} (${nextMember.code})` : 'Next in Queue'}
              </span>
            </p>
          </div>

          {/* Right: Embedded Vessel Washing Animation */}
          {isMealProvided && (
            <div className={`shrink-0 flex items-center justify-center p-3 rounded-2xl border transition-colors ${
              selectedMeal === 'lunch'
                ? 'bg-[#ECBD56]/10 border-[#ECBD56]/20'
                : 'bg-[#2563EB]/10 dark:bg-[#6366F1]/10 border-[#2563EB]/20 dark:border-[#6366F1]/20'
            }`}>
              <ThemeVesselWashingAnimation size="md" mode={selectedMeal === 'lunch' ? 'day' : 'night'} />
            </div>
          )}
        </div>

        {/* Hero Footer: High-Contrast Wash Duty Actions */}
        {isMealProvided && primarySlot && (
          <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-3 flex-wrap relative z-10">
            <span className="text-xs text-[#555962] dark:text-[#9BA3AF]">
              {isPrimaryWashed
                ? 'Duty completed and saved in history'
                : isPrimaryAbsent
                ? 'Duty marked skipped (turn preserved)'
                : 'Mark vessel washing status:'}
            </span>

            <div className="flex items-center gap-2">
              {isPrimaryPending ? (
                <>
                  <button
                    type="button"
                    onClick={() => onMarkAttendance && onMarkAttendance(primarySlot, 'present')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold active-scale shadow-xs cursor-pointer transition-all ${
                      selectedMeal === 'lunch'
                        ? 'bg-[#ECBD56] text-[#111216] hover:bg-[#DEAA3E]'
                        : 'bg-[#2563EB] dark:bg-[#6366F1] text-white hover:opacity-90'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    <span>Mark Washed</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkAttendance && onMarkAttendance(primarySlot, 'absent')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-black/[0.04] dark:bg-white/[0.08] text-[#111216] dark:text-[#F7F6F3] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] active-scale border border-black/[0.06] dark:border-white/[0.08] cursor-pointer transition-all"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Skipped</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onResetAttendanceForSlot && onResetAttendanceForSlot(primarySlot.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-[#555962] dark:text-[#9BA3AF] hover:text-[#111216] dark:hover:text-[#F7F6F3] bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] active-scale cursor-pointer transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
