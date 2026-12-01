import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import {
  Sun,
  Moon,
  Star,
  Check,
  UtensilsCrossed,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import { assignSlot, assignLunchPair, getStandardCycleOrder } from '../logic/rotationEngine';
import { getTodayDateStr, formatHeaderDate } from '../logic/dateUtils';
import { ThemeVesselWashingAnimation } from '../components/today/ThemeVesselWashingAnimation';
import { MealSkyScene } from '../components/today/MealSkyScene';
import { useTheme } from '../context/ThemeContext';

/**
 * 3D Sun / Moon Tab Buttons for Lunch & Dinner
 *
 * Two separate, side-by-side 3D tab buttons inside a clean flat segmented container:
 * - Left side: Lunch button with Sun icon + "Lunch" label (soft honey-amber Day tone).
 * - Right side: Dinner button with Moon + star icon + "Dinner" label (soft slate-blue Night tone).
 */
function SunMoon3DTabs({ selectedMeal, onSelectMeal, sessionMealProvided }) {
  const { isDark } = useTheme();
  const isLunch = selectedMeal === 'lunch';

  return (
    <div
      role="tablist"
      aria-label="Meal session switcher"
      className={`relative w-full sm:w-[260px] p-1 rounded-full grid grid-cols-2 gap-1.5 select-none transition-all duration-300 border ${
        isDark
          ? 'bg-[#0B1322] border-[rgba(148,184,232,0.16)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)]'
          : 'bg-[#EBF1F8] border-[#CBD5E1] shadow-[inset_0_2px_4px_rgba(15,23,42,0.08)]'
      }`}
    >
      {/* Lunch Tab Button */}
      <button
        type="button"
        role="tab"
        aria-selected={isLunch}
        aria-label="Lunch session"
        onClick={() => onSelectMeal('lunch')}
        className={`relative flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-all duration-300 select-none cursor-pointer outline-none active:translate-y-[1px] ${
          isLunch
            ? 'bg-[#F4D57A] dark:bg-[#E2BD59] text-[#3B2A04] border border-[#DFBE62] dark:border-[#C9A443] border-t-[#FFF4CC] dark:border-t-[#F8E29B] shadow-[0_3px_8px_rgba(180,130,30,0.18),_inset_0_1px_0_rgba(255,255,255,0.65)]'
            : isDark
            ? 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04]'
            : 'text-[#475569] hover:text-[#0F172A] hover:bg-black/[0.04]'
        }`}
      >
        <Sun
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isLunch ? 'text-[#4A3405] stroke-[2.5]' : isDark ? 'text-[#848A96]' : 'text-[#64748B]'
          }`}
        />
        <span className="truncate tracking-wide">Lunch</span>
        {sessionMealProvided?.lunch && (
          <span
            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
              isLunch
                ? 'bg-[#4A3405]'
                : 'bg-[#10B981] dark:bg-[#34D399]'
            }`}
            title="Lunch food available"
          />
        )}
      </button>

      {/* Dinner Tab Button */}
      <button
        type="button"
        role="tab"
        aria-selected={!isLunch}
        aria-label="Dinner session"
        onClick={() => onSelectMeal('dinner')}
        className={`relative flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-bold transition-all duration-300 select-none cursor-pointer outline-none active:translate-y-[1px] ${
          !isLunch
            ? 'bg-[#567ED1] dark:bg-[#446BBF] text-white border border-[#466AB8] dark:border-[#5D84D6] border-t-[#8BAEEB] dark:border-t-[#7BA0EB] shadow-[0_3px_8px_rgba(45,82,160,0.22),_inset_0_1px_0_rgba(255,255,255,0.35)]'
            : isDark
            ? 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.04]'
            : 'text-[#475569] hover:text-[#0F172A] hover:bg-black/[0.04]'
        }`}
      >
        <div className="relative flex items-center justify-center">
          <Moon
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
              !isLunch ? 'text-white stroke-[2.3] fill-white/15' : isDark ? 'text-[#848A96]' : 'text-[#64748B]'
            }`}
          />
          <Star
            className={`w-2 h-2 absolute -top-1 -right-1 ${
              !isLunch ? 'text-[#FDE68A] fill-[#FDE68A]' : isDark ? 'text-[#848A96]' : 'text-[#64748B]'
            }`}
          />
        </div>
        <span className="truncate tracking-wide">Dinner</span>
        {sessionMealProvided?.dinner && (
          <span
            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
              !isLunch
                ? 'bg-white'
                : 'bg-[#10B981] dark:bg-[#34D399]'
            }`}
            title="Dinner food available"
          />
        )}
      </button>
    </div>
  );
}

/**
 * Home Page (TodayScreen) with Strict 4-Step Vertical Hierarchy:
 * 1. Lunch or Dinner (3D Sun/Moon meal switcher)
 * 2. Food Available or Not Available (Meal availability toggle)
 * 3. Select Who Ate? (Member attendance selector chips)
 * 4. Today's Washer & Next Washer (3D focal washer card + animation + next washer)
 *
 * Tactile 3D Dark Mode on Home page alone:
 * - Deep recessed obsidian/charcoal backdrop (#0B0C0E / #101216)
 * - Multi-layered dark 3D cards (#15171C / #1B1E24)
 * - Subtle top/inner bevel highlights (rgba(255,255,255,0.08) - rgba(255,255,255,0.16))
 * - Soft drop shadows with high-contrast text (#F5F6F8 primary, #989CA6 secondary)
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
    const activeDateStr = todayConfig?.date || selectedDateStr || currentDateStr;
    const isCycleTracked = Boolean(computedToday?.cycleMode) || String(activeDateStr) >= '2026-11-27';
    const standardOrder = isCycleTracked
      ? (Array.isArray(computedToday?.standardCycleOrder) && computedToday.standardCycleOrder.length > 0
          ? computedToday.standardCycleOrder
          : getStandardCycleOrder(allMembers))
      : null;

    // When inspecting Dinner on a day that also has Lunch provided, advance the queue through Lunch first
    let queueForSession = Array.isArray(queue) ? [...queue] : [];
    if (selectedMeal === 'dinner' && sessionMealProvided.lunch) {
      const lunchActiveEaters = (sessionEaters.lunch || []).filter((id) => {
        const m = memberMap.get(id);
        return m && m.status === 'active';
      });
      if (lunchActiveEaters.length > 0) {
        if (userChosenWashers === 2 && lunchActiveEaters.length >= 2) {
          queueForSession = assignLunchPair(queueForSession, lunchActiveEaters, allMembers, standardOrder).updatedQueue;
        } else {
          queueForSession = assignSlot(queueForSession, lunchActiveEaters, allMembers, standardOrder).updatedQueue;
        }
      }
    }

    if (!isMealProvided) {
      return { liveAssignedSlots: [], liveNextWasherId: queueForSession[0] || null };
    }

    const activeEaterList = currentEaters.filter((id) => {
      const m = memberMap.get(id);
      return m && m.status === 'active';
    });

    if (activeEaterList.length === 0) {
      return { liveAssignedSlots: [], liveNextWasherId: queueForSession[0] || null };
    }

    // Lunch with 2 washers
    if (selectedMeal === 'lunch' && washersCount === 2 && activeEaterList.length >= 2) {
      const { assigned1, assigned2, updatedQueue } = assignLunchPair(
        queueForSession,
        activeEaterList,
        allMembers,
        standardOrder
      );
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
      const { assignedId, updatedQueue } = assignSlot(
        queueForSession,
        activeEaterList,
        allMembers,
        standardOrder
      );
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
  }, [
    selectedMeal,
    isMealProvided,
    washersCount,
    userChosenWashers,
    currentEaters,
    sessionMealProvided.lunch,
    sessionEaters.lunch,
    queue,
    todayConfig?.date,
    selectedDateStr,
    currentDateStr,
    computedToday?.cycleMode,
    computedToday?.standardCycleOrder,
    memberMap,
    allMembers,
  ]);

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
    <div className="w-full min-h-full bg-[#F5F7FA] dark:bg-[#080E1A] text-[#0F172A] dark:text-[#F8FAFC] font-sans transition-colors duration-200">
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-4 sm:space-y-5">
        {/* ========================================================================= */}
        {/* TOP HEADER BAR (RESPONSIVE DUAL-THEME FINISH)                              */}
        {/* ========================================================================= */}
        <header className="flex items-end justify-between gap-4 pb-1">
          <div>
            <span className="micro-label text-[#475569] dark:text-[#94A3B8] block mb-1">
              Daily Rotation
            </span>
            <h1 className="font-display heading-title text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
              Today's Vessel Washer
            </h1>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5 tabular-nums">
              {formatHeaderDate(selectedDateStr || currentDateStr)}
            </p>
          </div>

          {/* Subtle live session status pill */}
          <div className="shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                selectedMeal === 'lunch'
                  ? 'bg-[#FEF7E0] dark:bg-[#2A2314] text-[#85580A] dark:text-[#ECC968] border-[#F0D999] dark:border-[#6B5422]'
                  : 'bg-[#EDF3FC] dark:bg-[#17243B] text-[#284B8C] dark:text-[#A3C2FA] border-[#CADAF7] dark:border-[#36578A]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isMealProvided ? 'bg-[#10B981] dark:bg-[#34D399]' : 'bg-[#94A3B8] dark:bg-[#64748B]'
                }`}
              />
              <span className="tabular-nums">
                {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} &bull; {isMealProvided ? 'Food Available' : 'No Food'}
              </span>
            </span>
          </div>
        </header>

        {/* ========================================================================= */}
        {/* CARD 1: UNIFIED MEAL CONTROLS (CLEAN SOLID/FLAT SURFACE, NO GRADIENTS)    */}
        {/* ========================================================================= */}
        <section className="relative rounded-[26px] bg-white dark:bg-[#111C2E] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] transition-colors duration-300 overflow-hidden divide-y divide-[#E2E8F0]/80 dark:divide-[rgba(148,184,232,0.1)] shadow-[0_6px_20px_rgba(15,23,42,0.05)] dark:shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
          {/* Pure CSS Keyframes for Seamless Day (Sun/Clouds) & Night (Moon/Stars/Clouds) Motion */}
          <style>{`
            @keyframes skySunFloat {
              0%, 100% { transform: translateY(0px) scale(1); }
              50% { transform: translateY(-4px) scale(1.025); }
            }
            @keyframes skySunPulse {
              0%, 100% { transform: scale(0.96); opacity: 0.35; }
              50% { transform: scale(1.07); opacity: 0.55; }
            }
            @keyframes skyMoonGlow {
              0%, 100% { transform: scale(0.97); opacity: 0.20; }
              50% { transform: scale(1.06); opacity: 0.36; }
            }
            @keyframes skyCloudDrift {
              0% { transform: translate3d(-16px, 0px, 0); }
              25% { transform: translate3d(-2px, -3px, 0); }
              50% { transform: translate3d(14px, 0px, 0); }
              75% { transform: translate3d(0px, 3px, 0); }
              100% { transform: translate3d(-16px, 0px, 0); }
            }
            @keyframes skyCloudSlow {
              0% { transform: translate3d(14px, 0px, 0); }
              50% { transform: translate3d(-14px, -2.5px, 0); }
              100% { transform: translate3d(14px, 0px, 0); }
            }
            @keyframes skyStarTwinkle {
              0%, 100% { opacity: 0.25; transform: scale(0.82); }
              50% { opacity: 1; transform: scale(1.25); }
            }
            .sky-sun-float { transform-box: fill-box; transform-origin: center; animation: skySunFloat 6s ease-in-out infinite; }
            .sky-sun-pulse { transform-box: fill-box; transform-origin: center; animation: skySunPulse 5.5s ease-in-out infinite; }
            .sky-moon-glow { transform-box: fill-box; transform-origin: center; animation: skyMoonGlow 6.5s ease-in-out infinite; }
            .sky-cloud-drift { animation: skyCloudDrift 16s linear infinite; }
            .sky-cloud-slow { animation: skyCloudSlow 20s ease-in-out infinite; }
            .sky-star-1 { transform-box: fill-box; transform-origin: center; animation: skyStarTwinkle 3.2s ease-in-out infinite; }
            .sky-star-2 { transform-box: fill-box; transform-origin: center; animation: skyStarTwinkle 4.4s ease-in-out 0.8s infinite; }
            .sky-star-3 { transform-box: fill-box; transform-origin: center; animation: skyStarTwinkle 3.8s ease-in-out 1.5s infinite; }
            @media (prefers-reduced-motion: reduce) {
              .sky-sun-float, .sky-sun-pulse, .sky-moon-glow, .sky-cloud-drift, .sky-cloud-slow, .sky-star-1, .sky-star-2, .sky-star-3 {
                animation: none !important;
              }
            }
          `}</style>

          {/* Part 1: Meal Session Toggle (3D Sun/Moon with Lunch & Dinner inside) */}
          <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 relative z-10">
            <div className="flex items-center gap-2.5">
              <span className="micro-label text-[#475569] dark:text-[#94A3B8]">
                1. MEAL SESSION
              </span>
              <span className="text-xs text-[#94A3B8]/60">&bull;</span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border transition-colors ${
                  selectedMeal === 'lunch'
                    ? 'bg-[#FEF7E0] dark:bg-[#2A2314] text-[#85580A] dark:text-[#ECC968] border-[#F0D999] dark:border-[#6B5422]'
                    : 'bg-[#EDF3FC] dark:bg-[#17243B] text-[#284B8C] dark:text-[#A3C2FA] border-[#CADAF7] dark:border-[#36578A]'
                }`}
              >
                {selectedMeal === 'lunch' ? 'Day Scenario (Lunch)' : 'Night Scenario (Dinner)'}
              </span>
            </div>

            {/* 3D Sun / Moon Tab Buttons for Lunch & Dinner (Full-width on mobile viewports) */}
            <div className="w-full sm:w-auto">
              <SunMoon3DTabs
                selectedMeal={selectedMeal}
                onSelectMeal={handleSelectMeal}
                sessionMealProvided={sessionMealProvided}
              />
            </div>
          </div>

          {/* Part 2: Food Availability */}
          <div className="p-4 sm:p-5 flex flex-col gap-3.5 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="micro-label text-[#475569] dark:text-[#94A3B8]">
                    2. FOOD AVAILABILITY
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border transition-colors ${
                      isMealProvided
                        ? 'bg-[#ECFDF5] dark:bg-[#122B24] text-[#166534] dark:text-[#6EE7B7] border-[#A7F3D0] dark:border-[#245A48]'
                        : 'bg-[#FEF2F2] dark:bg-[#2B151A] text-[#B91C1C] dark:text-[#FCA5A5] border-[#FECACA] dark:border-[#6B2832]'
                    }`}
                  >
                    {isMealProvided ? 'Food Available' : 'Food Not Available'}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
                  Is {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} cooked and served?
                </h3>
              </div>

              {/* Food Availability CTA Button */}
              <div className="w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleToggleSessionMeal(!isMealProvided)}
                  className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs font-bold transition-all cursor-pointer active:translate-y-[1px] ${
                    isMealProvided
                      ? 'bg-[#F8FAFC] dark:bg-[#16243B] text-[#475569] dark:text-[#CBD5E1] hover:text-[#DC2626] dark:hover:text-[#FCA5A5] border border-[#CBD5E1] dark:border-[rgba(148,184,232,0.18)] hover:border-red-300 dark:hover:border-red-500/35 shadow-2xs'
                      : selectedMeal === 'lunch'
                      ? 'bg-[#F4D57A] dark:bg-[#E2BD59] text-[#3B2A04] border border-[#DFBE62] dark:border-[#C9A443] border-t-[#FFF4CC] dark:border-t-[#F8E29B] shadow-[0_3px_8px_rgba(180,130,30,0.18),_inset_0_1px_0_rgba(255,255,255,0.65)] hover:brightness-[0.98]'
                      : 'bg-[#567ED1] dark:bg-[#446BBF] text-white border border-[#466AB8] dark:border-[#5D84D6] border-t-[#8BAEEB] dark:border-t-[#7BA0EB] shadow-[0_3px_8px_rgba(45,82,160,0.22),_inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-105'
                  }`}
                >
                  {isMealProvided ? (
                    <UtensilsCrossed className="w-3.5 h-3.5" />
                  ) : (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  )}
                  <span>{isMealProvided ? 'Mark Food Not Available' : 'Mark Food Available'}</span>
                </button>
              </div>
            </div>

            {/* Lunch Washer Count Toggle (Single vs Dual) - Full-width tabs on mobile when food is available */}
            {selectedMeal === 'lunch' && isMealProvided && (
              <div className="pt-1">
                <div className="w-full sm:w-auto grid grid-cols-2 p-1.5 rounded-full bg-[#EBF1F8] dark:bg-[#0B1322] border border-[#CBD5E1] dark:border-[rgba(148,184,232,0.14)] shadow-inner text-center">
                  <button
                    type="button"
                    onClick={() => onToggleLunchWashers && onToggleLunchWashers(1)}
                    className={`flex-1 py-1.5 px-3 rounded-full text-xs transition-all cursor-pointer active:translate-y-[1px] ${
                      washersCount === 1
                        ? 'bg-[#F4D57A] dark:bg-[#E2BD59] text-[#3B2A04] font-bold border border-[#DFBE62] border-t-[#FFF4CC] shadow-[0_2px_6px_rgba(180,130,30,0.18)]'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] font-semibold'
                    }`}
                  >
                    1 Washer
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLunchWashers && onToggleLunchWashers(2)}
                    className={`flex-1 py-1.5 px-3 rounded-full text-xs transition-all cursor-pointer active:translate-y-[1px] ${
                      washersCount === 2
                        ? 'bg-[#F4D57A] dark:bg-[#E2BD59] text-[#3B2A04] font-bold border border-[#DFBE62] border-t-[#FFF4CC] shadow-[0_2px_6px_rgba(180,130,30,0.18)]'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] font-semibold'
                    }`}
                  >
                    2 Washers
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Part 3: Who Ate? (Meal Attendance Card with Animated Day & Night Sky Scene) */}
          <div className="p-4 sm:p-5 space-y-3.5 relative z-10">
            <div className="flex items-center justify-between gap-3 pb-2 border-b border-[#E2E8F0]/80 dark:border-[rgba(148,184,232,0.1)]">
              <div>
                <span className="micro-label text-[#475569] dark:text-[#94A3B8] block">
                  3. WHO ATE?
                </span>
                <h3 className="text-sm sm:text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
                  Attendance for {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'}
                </h3>
              </div>

              {isMealProvided && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllEaters}
                    className={`text-xs font-semibold hover:underline cursor-pointer ${
                      selectedMeal === 'lunch' ? 'text-[#966509] dark:text-[#ECC968]' : 'text-[#2E5AAC] dark:text-[#9DBEF8]'
                    }`}
                  >
                    Select All
                  </button>
                  <span className="text-[#94A3B8]/60">&bull;</span>
                  <button
                    type="button"
                    onClick={handleClearAllEaters}
                    className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            {/* Inner Meal Attendance Container with Full-Bleed Animated Day & Night Sky Scene */}
            <div
              className={`relative overflow-hidden p-4 sm:p-5 rounded-[20px] border transition-colors duration-300 ${
                selectedMeal === 'lunch'
                  ? 'bg-[#D6EBFE] dark:bg-[#162944] border-[#B4D7FA] dark:border-[rgba(148,184,232,0.20)] shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]'
                  : 'bg-[#24344D] dark:bg-[#0F1929] border-[#384C6C] dark:border-[rgba(148,184,232,0.18)] shadow-[inset_0_1px_3px_rgba(0,0,0,0.25)] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.55)]'
              }`}
            >
              {/* Full-Container Animated Day (Sun upper-left + Clouds) or Night (Moon upper-left + Twinkling Stars + Clouds) */}
              <MealSkyScene selectedMeal={selectedMeal} isDark={isDark} />

              <div className="relative z-10">
                {!isMealProvided ? (
                  <div className="space-y-3">
                    <div className="py-4 px-3 text-center space-y-1">
                      <p
                        className={`text-xs font-bold ${
                          selectedMeal === 'lunch'
                            ? 'text-[#0F172A] dark:text-[#F8FAFC]'
                            : 'text-[#F8FAFC] drop-shadow-[0_1px_2px_rgba(15,23,42,0.65)]'
                        }`}
                      >
                        {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} is currently marked Food Not Available
                      </p>
                      <p
                        className={`text-[11px] font-medium ${
                          selectedMeal === 'lunch'
                            ? 'text-[#1E293B] dark:text-[#E2E8F0]'
                            : 'text-[#E2E8F0] drop-shadow-[0_1px_1px_rgba(15,23,42,0.55)]'
                        }`}
                      >
                        Tap "Mark Food Available" above to record attending members and assign today's washer.
                      </p>
                    </div>
                    <div
                      className={`flex items-center justify-between pt-3 border-t ${
                        selectedMeal === 'lunch'
                          ? 'border-[#0F172A]/10 dark:border-white/15'
                          : 'border-white/15'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                          selectedMeal === 'lunch'
                            ? 'text-[#1E293B] dark:text-[#E2E8F0]'
                            : 'text-[#E2E8F0] drop-shadow-[0_1px_1px_rgba(15,23,42,0.5)]'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {selectedMeal === 'lunch' ? 'Lunch Session (Day)' : 'Dinner Session (Night)'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div
                      className={`flex items-center justify-between text-xs font-medium ${
                        selectedMeal === 'lunch'
                          ? 'text-[#1E293B] dark:text-[#E2E8F0]'
                          : 'text-[#E2E8F0] drop-shadow-[0_1px_1px_rgba(15,23,42,0.55)]'
                      }`}
                    >
                      <span>Tap members to toggle participation:</span>
                      <span
                        className={`font-bold tabular-nums ${
                          selectedMeal === 'lunch' ? 'text-[#0F172A] dark:text-[#F8FAFC]' : 'text-white'
                        }`}
                      >
                        {currentEaters.length} of {activeMembers.length} selected
                      </span>
                    </div>

                    {/* Attendance Selection Chips matching softer 3D "Mark Food Available" button style */}
                    <div className="flex flex-wrap gap-2.5 pt-0.5">
                      {activeMembers.map((member) => {
                        const ate = currentEaterSet.has(member.id);

                        return (
                          <button
                            key={member.id}
                            type="button"
                            onClick={(e) => handleToggleEater(member.id, e)}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all duration-150 select-none cursor-pointer active:translate-y-[1px] ${
                              ate
                                ? selectedMeal === 'lunch'
                                  ? 'bg-[#F4D57A] dark:bg-[#E2BD59] text-[#3B2A04] border border-[#DFBE62] dark:border-[#C9A443] border-t-[#FFF4CC] dark:border-t-[#F8E29B] shadow-[0_3px_8px_rgba(180,130,30,0.22),_inset_0_1px_0_rgba(255,255,255,0.65)] hover:brightness-[0.98]'
                                  : 'bg-[#567ED1] dark:bg-[#446BBF] text-white border border-[#466AB8] dark:border-[#5D84D6] border-t-[#8BAEEB] dark:border-t-[#7BA0EB] shadow-[0_3px_8px_rgba(15,23,42,0.35),_inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-105'
                                : 'bg-white dark:bg-[#17253B] hover:bg-[#F8FAFC] dark:hover:bg-[#1D2E48] text-[#1E293B] dark:text-[#E2E8F0] border border-[#CBD5E1] dark:border-[rgba(148,184,232,0.22)] border-t-white dark:border-t-[rgba(255,255,255,0.14)] shadow-[0_2px_6px_rgba(15,23,42,0.10)] dark:shadow-[0_3px_8px_rgba(0,0,0,0.4)]'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold tabular-nums ${
                                ate
                                  ? selectedMeal === 'lunch'
                                    ? 'bg-[#3B2A04]/12 text-[#3B2A04] border border-[#3B2A04]/15'
                                    : 'bg-white/20 text-white border border-white/25'
                                  : 'bg-[#E2E8F0]/90 dark:bg-[#080E1A]/85 text-[#1E293B] dark:text-[#CBD5E1] border border-[#CBD5E1]/70 dark:border-[rgba(148,184,232,0.18)]'
                              }`}
                            >
                              {member.code}
                            </span>
                            <span>{member.name}</span>
                            {ate ? (
                              <Check
                                className={`w-3.5 h-3.5 stroke-[2.5] shrink-0 ${
                                  selectedMeal === 'lunch' ? 'text-[#3B2A04]' : 'text-white'
                                }`}
                              />
                            ) : (
                              <span className="w-3.5 h-3.5 rounded-full border-2 border-current opacity-40 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Clean Session Footer Label */}
                    <div
                      className={`flex items-center justify-between pt-3 border-t ${
                        selectedMeal === 'lunch'
                          ? 'border-[#0F172A]/10 dark:border-white/15'
                          : 'border-white/15'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                          selectedMeal === 'lunch'
                            ? 'text-[#1E293B] dark:text-[#E2E8F0]'
                            : 'text-[#E2E8F0] drop-shadow-[0_1px_1px_rgba(15,23,42,0.5)]'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {selectedMeal === 'lunch' ? 'Lunch Session (Day)' : 'Dinner Session (Night)'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. TODAY'S WASHER & NEXT WASHER (HERO 3D CARD)                           */}
        {/* ========================================================================= */}
        <section
          className={`relative overflow-hidden rounded-[26px] p-6 sm:p-8 border transition-all duration-300 ${
            isDark
              ? `border-white/[0.1] border-t-white/[0.2] bg-gradient-to-b from-[#181B22] to-[#121419] ${
                  selectedMeal === 'lunch'
                    ? 'shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.12),_0_16px_36px_rgba(0,0,0,0.7),_0_0_40px_rgba(245,192,66,0.09)]'
                    : 'shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.12),_0_16px_36px_rgba(0,0,0,0.7),_0_0_40px_rgba(59,130,246,0.13)]'
                }`
              : `border-black/[0.08] bg-white ${
                  selectedMeal === 'lunch'
                    ? 'shadow-[0_12px_36px_rgba(245,192,66,0.12),_0_2px_8px_rgba(0,0,0,0.03)]'
                    : 'shadow-[0_12px_36px_rgba(59,130,246,0.10),_0_2px_8px_rgba(0,0,0,0.03)]'
                }`
          }`}
        >
          {/* Top Header Bar inside Hero - Prominent Title without Status Badge/Pill */}
          <div className="flex items-center justify-between pb-3.5 border-b border-[#E2E8F0] dark:border-[rgba(148,184,232,0.12)] relative z-10">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="font-display text-sm sm:text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                TODAY'S VESSEL WASHER &amp; NEXT WASHER
              </h3>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${
                  selectedMeal === 'lunch'
                    ? 'bg-[#F5C042]/15 text-[#92400E] dark:text-[#F5C042] border-[#F5C042]/30'
                    : 'bg-[#3B82F6]/15 text-[#1D4ED8] dark:text-[#93C5FD] border-[#3B82F6]/30'
                }`}
              >
                {selectedMeal}
              </span>
            </div>
          </div>

          {/* Center Display: Big Name, Partner, Today's/Tomorrow Context, & Animation */}
          <div className="py-6 sm:py-7 flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2.5 min-w-0 flex-1">
              {/* Today's Washer Label */}
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] font-medium tracking-tight">
                Today's Washer &bull;
              </p>

              {/* Main Focal Washer Name */}
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-display heading-hero text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.1)] dark:drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]">
                  {primaryWasherName}
                </h2>
                {primaryMember?.code && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold border tabular-nums shadow-[0_2px_4px_rgba(0,0,0,0.1)] dark:shadow-[0_2px_4px_rgba(0,0,0,0.5)] ${
                      selectedMeal === 'lunch'
                        ? 'bg-[#F5C042]/20 text-[#B45309] dark:text-[#F5C042] border-[#F5C042]/50 shadow-[0_0_12px_rgba(245,192,66,0.2)]'
                        : 'bg-[#3B82F6]/20 text-[#2563EB] dark:text-[#93C5FD] border-[#3B82F6]/50 shadow-[0_0_12px_rgba(59,130,246,0.2)]'
                    }`}
                  >
                    {primaryMember.code}
                  </span>
                )}
              </div>

              {/* Secondary Partner Washer (for dual lunch) */}
              {washersCount === 2 && secondaryWasherName && (
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-sm font-medium text-[#475569] dark:text-[#94A3B8]">&amp; Partner:</span>
                  <span className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{secondaryWasherName}</span>
                  {secondaryMember?.code && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EBF1F8] dark:bg-[#16243B] text-[#0B1E38] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] tabular-nums">
                      {secondaryMember.code}
                    </span>
                  )}
                </div>
              )}

              {/* Tomorrow / Next Washer in Rotation Context Line */}
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] font-medium tracking-tight pt-0.5">
                Tomorrow (Next Washer) &bull;{' '}
                <span
                  className={`font-semibold tabular-nums ${
                    selectedMeal === 'lunch' ? 'text-[#B45309] dark:text-[#F5C042]' : 'text-[#2563EB] dark:text-[#93C5FD]'
                  }`}
                >
                  {nextMember ? `${nextMember.name} (${nextMember.code})` : 'Next in Queue'}
                </span>
              </p>
            </div>

            {/* Right: Embedded Vessel Washing Animation in a recessed cavity */}
            {isMealProvided && (
              <div
                className={`shrink-0 flex items-center justify-center p-3.5 rounded-2xl border transition-all duration-300 ${
                  isPrimaryWashed
                    ? 'bg-emerald-500/10 dark:bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_20px_rgba(34,172,119,0.15)]'
                    : selectedMeal === 'lunch'
                    ? 'bg-[#F5F7FA] dark:bg-[#080E1A] border-[#F5C042]/30 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_3px_8px_rgba(0,0,0,0.8),_0_0_20px_rgba(245,192,66,0.12)]'
                    : 'bg-[#F5F7FA] dark:bg-[#080E1A] border-[#3B82F6]/30 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_3px_8px_rgba(0,0,0,0.8),_0_0_20px_rgba(59,130,246,0.15)]'
                }`}
              >
                <ThemeVesselWashingAnimation
                  size="md"
                  mode={selectedMeal === 'lunch' ? 'day' : 'night'}
                  isWashed={isPrimaryWashed}
                />
              </div>
            )}
          </div>

          {/* Hero Footer: High-Contrast Wash Duty Actions */}
          {isMealProvided && primarySlot && (
            <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-3 flex-wrap relative z-10">
              <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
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
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer active:translate-y-[1px] ${
                        selectedMeal === 'lunch'
                          ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border border-[#FAD889]/60 border-t-[#FFF3D1] shadow-[0_4px_12px_rgba(245,192,66,0.35),_inset_0_1px_1px_rgba(255,255,255,0.6)] hover:brightness-105'
                          : 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white border border-[#60A5FA]/60 border-t-[#BFDBFE] shadow-[0_4px_12px_rgba(59,130,246,0.35),_inset_0_1px_1px_rgba(255,255,255,0.5)] hover:brightness-110'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Mark Washed</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkAttendance && onMarkAttendance(primarySlot, 'absent')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#EBF1F8] dark:bg-[#16243B] hover:bg-[#DCE6F2] dark:hover:bg-[#1B2B44] text-[#0F172A] dark:text-[#F8FAFC] active:translate-y-[1px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] shadow-[0_2px_4px_rgba(0,0,0,0.06)] dark:shadow-[0_2px_4px_rgba(0,0,0,0.5)] cursor-pointer transition-all"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Skipped</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onResetAttendanceForSlot && onResetAttendanceForSlot(primarySlot.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] bg-[#EBF1F8] dark:bg-[#16243B] hover:bg-[#DCE6F2] dark:hover:bg-[#1B2B44] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] active:translate-y-[1px] cursor-pointer transition-all"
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
    </div>
  );
}
