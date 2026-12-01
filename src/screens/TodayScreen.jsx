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
import { useTheme } from '../context/ThemeContext';

/**
 * 3D Sun / Moon Tab Buttons for Lunch & Dinner
 *
 * Two separate, side-by-side 3D tab buttons inside a recessed dark segmented container:
 * - Left side: Lunch button with Sun icon + "Lunch" label; when active, lights up with warm amber 3D inner rim glow.
 * - Right side: Dinner button with Moon + star icon + "Dinner" label; when active, lights up with cool blue 3D inner rim glow.
 */
function SunMoon3DTabs({ selectedMeal, onSelectMeal, sessionMealProvided }) {
  const { isDark } = useTheme();
  const isLunch = selectedMeal === 'lunch';

  return (
    <div
      role="tablist"
      aria-label="Meal session switcher"
      className="relative w-full sm:w-[260px] p-1 rounded-full grid grid-cols-2 gap-1.5 select-none transition-all duration-300"
      style={{
        background: isDark
          ? 'linear-gradient(180deg, #080E1A 0%, #0D1627 50%, #111C2E 100%)'
          : 'linear-gradient(180deg, #E2E8F0 0%, #EBF1F8 50%, #F1F5F9 100%)',
        boxShadow: isDark
          ? 'inset 0 3px 8px rgba(0,0,0,0.85), inset 0 1px 2px rgba(0,0,0,0.95), inset 0 -1px 2px rgba(148,184,232,0.1), 0 2px 6px rgba(0,0,0,0.5)'
          : 'inset 0 2px 5px rgba(11,30,56,0.1), inset 0 1px 2px rgba(11,30,56,0.08), inset 0 -1px 1px rgba(255,255,255,0.9), 0 2px 4px rgba(11,30,56,0.04)',
        border: isDark ? '1px solid rgba(148,184,232,0.16)' : '1px solid #CBD5E1',
      }}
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
            ? 'text-[#1F1400]'
            : isDark
            ? 'text-[#989CA6] hover:text-[#F5F6F8] hover:bg-white/[0.04]'
            : 'text-[#555962] hover:text-[#111216] hover:bg-black/[0.04]'
        }`}
        style={
          isLunch
            ? {
                background: 'radial-gradient(circle at 35% 30%, #FFE99A 0%, #F5C042 45%, #C87E10 100%)',
                boxShadow:
                  '0 4px 12px rgba(0,0,0,0.7), 0 1px 3px rgba(0,0,0,0.9), inset 0 2px 2px rgba(255,255,255,0.85), inset 0 -2px 3px rgba(150,80,5,0.65), 0 0 16px rgba(245,192,66,0.5)',
                border: '1px solid rgba(255,240,180,0.6)',
              }
            : {}
        }
      >
        <Sun
          className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
            isLunch ? 'text-[#1F1400] stroke-[2.6] drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]' : isDark ? 'text-[#848A96]' : 'text-[#64748B]'
          }`}
        />
        <span className="truncate tracking-wide">Lunch</span>
        {sessionMealProvided?.lunch && (
          <span
            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
              isLunch
                ? 'bg-[#1F1400] shadow-[0_0_4px_rgba(0,0,0,0.4)]'
                : 'bg-[#22AC77] dark:bg-[#4ADE80] shadow-[0_0_6px_rgba(74,222,128,0.8)]'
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
            ? 'text-white'
            : isDark
            ? 'text-[#989CA6] hover:text-[#F5F6F8] hover:bg-white/[0.04]'
            : 'text-[#555962] hover:text-[#111216] hover:bg-black/[0.04]'
        }`}
        style={
          !isLunch
            ? {
                background: 'radial-gradient(circle at 35% 30%, #90B8FF 0%, #3B82F6 45%, #183C9E 100%)',
                boxShadow:
                  '0 4px 12px rgba(0,0,0,0.7), 0 1px 3px rgba(0,0,0,0.9), inset 0 2px 2px rgba(255,255,255,0.8), inset 0 -2px 3px rgba(10,25,80,0.65), 0 0 16px rgba(59,130,246,0.5)',
                border: '1px solid rgba(190,220,255,0.6)',
              }
            : {}
        }
      >
        <div className="relative flex items-center justify-center">
          <Moon
            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
              !isLunch ? 'text-white stroke-[2.4] fill-white/20' : isDark ? 'text-[#848A96]' : 'text-[#64748B]'
            }`}
          />
          <Star
            className={`w-2 h-2 absolute -top-1 -right-1 ${
              !isLunch ? 'text-[#FFE58F] fill-[#FFE58F] drop-shadow-[0_0_3px_rgba(255,229,143,0.8)]' : isDark ? 'text-[#848A96]' : 'text-[#64748B]'
            }`}
          />
        </div>
        <span className="truncate tracking-wide">Dinner</span>
        {sessionMealProvided?.dinner && (
          <span
            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
              !isLunch
                ? 'bg-white shadow-[0_0_4px_rgba(255,255,255,0.7)]'
                : 'bg-[#22AC77] dark:bg-[#4ADE80] shadow-[0_0_6px_rgba(74,222,128,0.8)]'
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

  // Multi-stop ambient gradient background for Card 1 (Meal Session Card)
  // Inspired by reference image, adapted to our color system & active meal session:
  // - Lunch (Day) & Light Surface: Soft sunlit warm amber/gold and pale mist gradient blending gently into crisp light surface tones.
  // - Lunch (Day) & Dark Surface: Warm golden ambient radial glow on obsidian graphite.
  // - Dinner (Night) & Light Surface: Soft evening mist and gentle indigo glow blending into crisp light surface.
  // - Dinner (Night) & Dark Surface: Deep obsidian (#0B0C0E) / slate-indigo gradient with subtle ambient glow and metallic gold (#ECBD56) / soft silver accents.
  const mealCardStyle = useMemo(() => {
    if (isDark) {
      if (selectedMeal === 'lunch') {
        return {
          background:
            'radial-gradient(ellipse 90% 60% at 15% -10%, rgba(245, 192, 66, 0.16) 0%, rgba(200, 126, 16, 0.06) 45%, rgba(21, 23, 28, 0) 80%), radial-gradient(ellipse 70% 50% at 90% 110%, rgba(245, 192, 66, 0.08) 0%, rgba(21, 23, 28, 0) 70%), linear-gradient(180deg, #181B22 0%, #121419 100%)',
          boxShadow:
            'inset 0 1px 1px rgba(255, 255, 255, 0.1), 0 8px 24px rgba(0, 0, 0, 0.55), 0 0 32px rgba(245, 192, 66, 0.06)',
          borderColor: 'rgba(255, 255, 255, 0.1)',
        };
      } else {
        return {
          background:
            'radial-gradient(ellipse 90% 60% at 15% -10%, rgba(59, 130, 246, 0.20) 0%, rgba(30, 64, 175, 0.07) 45%, rgba(21, 23, 28, 0) 80%), radial-gradient(ellipse 70% 50% at 90% 110%, rgba(236, 189, 86, 0.08) 0%, rgba(21, 23, 28, 0) 70%), linear-gradient(180deg, #131722 0%, #0D1017 100%)',
          boxShadow:
            'inset 0 1px 1px rgba(255, 255, 255, 0.1), 0 8px 24px rgba(0, 0, 0, 0.55), 0 0 32px rgba(59, 130, 246, 0.08)',
          borderColor: 'rgba(255, 255, 255, 0.1)',
        };
      }
    } else {
      if (selectedMeal === 'lunch') {
        return {
          background:
            'radial-gradient(ellipse 90% 65% at 10% -10%, rgba(254, 243, 199, 0.85) 0%, rgba(253, 230, 138, 0.35) 45%, rgba(255, 255, 255, 0) 80%), radial-gradient(ellipse 70% 50% at 95% 110%, rgba(254, 243, 199, 0.5) 0%, rgba(255, 255, 255, 0) 70%), linear-gradient(180deg, #FFFDF8 0%, #FFFFFF 100%)',
          boxShadow:
            '0 12px 32px rgba(245, 192, 66, 0.12), 0 2px 6px rgba(0, 0, 0, 0.04)',
          borderColor: 'rgba(245, 192, 66, 0.35)',
        };
      } else {
        return {
          background:
            'radial-gradient(ellipse 90% 65% at 10% -10%, rgba(219, 234, 254, 0.85) 0%, rgba(191, 219, 254, 0.35) 45%, rgba(255, 255, 255, 0) 80%), radial-gradient(ellipse 70% 50% at 95% 110%, rgba(254, 243, 199, 0.45) 0%, rgba(255, 255, 255, 0) 70%), linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%)',
          boxShadow:
            '0 12px 32px rgba(59, 130, 246, 0.10), 0 2px 6px rgba(0, 0, 0, 0.04)',
          borderColor: 'rgba(59, 130, 246, 0.25)',
        };
      }
    }
  }, [isDark, selectedMeal]);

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
                  ? 'bg-[#F5C042]/15 text-[#92400E] dark:text-[#F5C042] border-[#F5C042]/30 shadow-[0_0_12px_rgba(245,192,66,0.15)]'
                  : 'bg-[#3B82F6]/15 text-[#1D4ED8] dark:text-[#93C5FD] border-[#3B82F6]/30 shadow-[0_0_12px_rgba(59,130,246,0.15)]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isMealProvided ? 'bg-[#22AC77] dark:bg-[#4ADE80] shadow-[0_0_6px_rgba(74,222,128,0.8)]' : 'bg-[#94A3B8] dark:bg-[#64748B]'
                }`}
              />
              <span className="tabular-nums">
                {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} &bull; {isMealProvided ? 'Food Available' : 'No Food'}
              </span>
            </span>
          </div>
        </header>

        {/* ========================================================================= */}
        {/* CARD 1: UNIFIED MEAL CONTROLS WITH AMBIENT GRADIENT BACKGROUND            */}
        {/* ========================================================================= */}
        {/* CARD 1: UNIFIED MEAL CONTROLS WITH ANIMATED BLURRED GRADIENT BACKGROUND */}
        <section
          style={mealCardStyle}
          className="relative rounded-[26px] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] transition-all duration-500 overflow-hidden divide-y divide-[#E2E8F0]/80 dark:divide-[rgba(148,184,232,0.1)] shadow-[0_12px_32px_rgba(11,30,56,0.06)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_12px_32px_rgba(0,0,0,0.55)]"
        >
          {/* Keyframe styles for gentle drift and pulse motion */}
          <style>{`
            @keyframes mealGradientDrift1 {
              0% { transform: translate(0px, 0px) scale(1); }
              33% { transform: translate(30px, -20px) scale(1.1); }
              66% { transform: translate(-20px, 25px) scale(0.95); }
              100% { transform: translate(0px, 0px) scale(1); }
            }
            @keyframes mealGradientDrift2 {
              0% { transform: translate(0px, 0px) scale(1); }
              33% { transform: translate(-25px, 20px) scale(1.08); }
              66% { transform: translate(25px, -15px) scale(0.96); }
              100% { transform: translate(0px, 0px) scale(1); }
            }
            @keyframes mealGradientPulse {
              0%, 100% { opacity: 0.55; transform: scale(0.98); }
              50% { opacity: 0.85; transform: scale(1.04); }
            }
            @media (prefers-reduced-motion: reduce) {
              .meal-ambient-orb {
                animation: none !important;
              }
            }
          `}</style>

          {/* Animated Soft Blurred Ambient Gradient Background Layer (strictly on Meal Session card alone) */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[26px]" aria-hidden="true">
            {/* Top-Left Ambient Orb */}
            <div
              className="meal-ambient-orb absolute -top-12 -left-12 w-64 sm:w-80 h-64 sm:h-80 rounded-full blur-3xl transition-colors duration-700"
              style={{
                background: selectedMeal === 'lunch'
                  ? isDark
                    ? 'radial-gradient(circle, rgba(245, 192, 66, 0.22) 0%, rgba(200, 126, 16, 0.12) 50%, transparent 70%)'
                    : 'radial-gradient(circle, rgba(254, 215, 170, 0.75) 0%, rgba(253, 230, 138, 0.45) 50%, transparent 70%)'
                  : isDark
                    ? 'radial-gradient(circle, rgba(59, 130, 246, 0.24) 0%, rgba(29, 78, 216, 0.12) 50%, transparent 70%)'
                    : 'radial-gradient(circle, rgba(191, 219, 254, 0.75) 0%, rgba(147, 197, 253, 0.45) 50%, transparent 70%)',
                animation: 'mealGradientDrift1 14s ease-in-out infinite alternate',
              }}
            />

            {/* Bottom-Right Ambient Orb */}
            <div
              className="meal-ambient-orb absolute -bottom-12 -right-12 w-64 sm:w-80 h-64 sm:h-80 rounded-full blur-3xl transition-colors duration-700"
              style={{
                background: selectedMeal === 'lunch'
                  ? isDark
                    ? 'radial-gradient(circle, rgba(245, 158, 11, 0.18) 0%, rgba(180, 83, 9, 0.08) 50%, transparent 70%)'
                    : 'radial-gradient(circle, rgba(253, 230, 138, 0.6) 0%, rgba(254, 243, 199, 0.35) 50%, transparent 70%)'
                  : isDark
                    ? 'radial-gradient(circle, rgba(96, 165, 250, 0.20) 0%, rgba(30, 64, 175, 0.10) 50%, transparent 70%)'
                    : 'radial-gradient(circle, rgba(224, 231, 255, 0.6) 0%, rgba(219, 234, 254, 0.35) 50%, transparent 70%)',
                animation: 'mealGradientDrift2 18s ease-in-out infinite alternate',
              }}
            />

            {/* Center Gentle Breathing Glow */}
            <div
              className="meal-ambient-orb absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 sm:w-96 h-48 sm:h-64 rounded-full blur-[64px] transition-colors duration-700"
              style={{
                background: selectedMeal === 'lunch'
                  ? isDark
                    ? 'radial-gradient(ellipse, rgba(245, 192, 66, 0.10) 0%, transparent 65%)'
                    : 'radial-gradient(ellipse, rgba(254, 240, 138, 0.35) 0%, transparent 65%)'
                  : isDark
                    ? 'radial-gradient(ellipse, rgba(59, 130, 246, 0.12) 0%, transparent 65%)'
                    : 'radial-gradient(ellipse, rgba(191, 219, 254, 0.35) 0%, transparent 65%)',
                animation: 'mealGradientPulse 9s ease-in-out infinite',
              }}
            />

            {/* Day / Night Reference Illustration Atmosphere at Bottom-Right of Meal Card */}
            <div className="absolute -bottom-2 -right-2 sm:bottom-0 sm:right-0 w-36 sm:w-48 h-auto pointer-events-none select-none z-0 opacity-25 dark:opacity-20 rounded-br-[26px] overflow-hidden">
              <img
                src={selectedMeal === 'lunch' ? '/meal-day.jpg' : '/meal-night.jpg'}
                alt=""
                className="w-full h-auto object-cover"
              />
            </div>
          </div>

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
                    ? 'bg-[#F5C042]/15 text-[#92400E] dark:text-[#F5C042] border-[#F5C042]/30'
                    : 'bg-[#3B82F6]/15 text-[#1D4ED8] dark:text-[#93C5FD] border-[#3B82F6]/30'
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
                        ? 'bg-[#22AC77]/20 text-[#166534] dark:text-[#4ADE80] border-[#22AC77]/40 shadow-[0_0_8px_rgba(34,172,119,0.2)]'
                        : 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25'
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
                      ? 'bg-white dark:bg-[#16243B] text-[#475569] dark:text-[#94A3B8] hover:text-red-600 dark:hover:text-red-400 border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] hover:border-red-300 dark:hover:border-red-500/30 shadow-xs'
                      : selectedMeal === 'lunch'
                      ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border border-[#FAD889]/60 border-t-[#FFF3D1] shadow-[0_4px_12px_rgba(245,192,66,0.35),_inset_0_1px_1px_rgba(255,255,255,0.6)] hover:brightness-105'
                      : 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white border border-[#60A5FA]/60 border-t-[#BFDBFE] shadow-[0_4px_12px_rgba(59,130,246,0.35),_inset_0_1px_1px_rgba(255,255,255,0.5)] hover:brightness-110'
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
                <div className="w-full sm:w-auto grid grid-cols-2 p-1.5 rounded-full bg-[#EBF1F8] dark:bg-[#0B1322] border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] shadow-inner text-center">
                  <button
                    type="button"
                    onClick={() => onToggleLunchWashers && onToggleLunchWashers(1)}
                    className={`flex-1 py-1.5 px-3 rounded-full text-xs transition-all cursor-pointer active:translate-y-[1px] ${
                      washersCount === 1
                        ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] font-bold border-t border-[#FFF1BA]/80 shadow-[0_2px_6px_rgba(245,192,66,0.35)]'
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
                        ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] font-bold border-t border-[#FFF1BA]/80 shadow-[0_2px_6px_rgba(245,192,66,0.35)]'
                        : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] font-semibold'
                    }`}
                  >
                    2 Washers
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Part 3: Who Ate? (Attendance Chips) */}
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
                      selectedMeal === 'lunch' ? 'text-[#B45309] dark:text-[#F5C042]' : 'text-[#2563EB] dark:text-[#93C5FD]'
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

            {/* Inner Content Box inside "3. WHO ATE?" matching current theme palette */}
            <div className="p-3.5 sm:p-4 rounded-[20px] bg-[#EBF1F8]/80 dark:bg-[#0B1322]/80 border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.14)] shadow-[inset_0_1px_3px_rgba(11,30,56,0.04)] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]">
              {!isMealProvided ? (
                <div className="py-4 px-3 text-center space-y-1">
                  <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} is currently marked Food Not Available
                  </p>
                  <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                    Tap "Mark Food Available" above to record attending members and assign today's washer.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8]">
                    <span>Tap members to toggle participation:</span>
                    <span className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                      {currentEaters.length} of {activeMembers.length} selected
                    </span>
                  </div>

                  {/* Attendance Selection Chips matching 3D "Mark Food Available" button style */}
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
                                ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border border-[#FAD889]/60 border-t-[#FFF3D1] shadow-[0_4px_12px_rgba(245,192,66,0.35),_inset_0_1px_1px_rgba(255,255,255,0.6)] hover:brightness-105'
                                : 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white border border-[#60A5FA]/60 border-t-[#BFDBFE] shadow-[0_4px_12px_rgba(59,130,246,0.35),_inset_0_1px_1px_rgba(255,255,255,0.5)] hover:brightness-110'
                              : 'bg-gradient-to-b from-[#FFFFFF] to-[#EEF2F7] dark:from-[#1B2B44] dark:to-[#111C2E] hover:brightness-[0.98] dark:hover:brightness-110 text-[#334155] dark:text-[#CBD5E1] border border-[#CBD5E1] dark:border-[rgba(148,184,232,0.2)] border-t-white dark:border-t-[rgba(255,255,255,0.16)] shadow-[0_3px_8px_rgba(15,23,42,0.08),_inset_0_1px_1px_rgba(255,255,255,0.9)] dark:shadow-[0_4px_10px_rgba(0,0,0,0.45),_inset_0_1px_1px_rgba(255,255,255,0.12)]'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold tabular-nums ${
                              ate
                                ? selectedMeal === 'lunch'
                                  ? 'bg-[#111216]/15 text-[#111216] border border-[#111216]/15'
                                  : 'bg-white/20 text-white border border-white/25'
                                : 'bg-[#E2E8F0]/80 dark:bg-[#080E1A]/80 text-[#334155] dark:text-[#94A3B8] border border-[#CBD5E1]/70 dark:border-[rgba(148,184,232,0.16)]'
                            }`}
                          >
                            {member.code}
                          </span>
                          <span>{member.name}</span>
                          {ate ? (
                            <Check
                              className={`w-3.5 h-3.5 stroke-[2.5] shrink-0 ${
                                selectedMeal === 'lunch' ? 'text-[#111216]' : 'text-white'
                              }`}
                            />
                          ) : (
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-current opacity-35 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Bottom-Right Day & Night Reference Image in Meal Card */}
                  <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0]/80 dark:border-[rgba(148,184,232,0.12)]">
                    <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {selectedMeal === 'lunch' ? 'Lunch Session (Day Scenario)' : 'Dinner Session (Night Scenario)'}
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                        {selectedMeal === 'lunch' ? 'Day' : 'Night'}
                      </span>
                      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-[rgba(148,184,232,0.18)] shadow-sm bg-white dark:bg-[#111C2E]">
                        <img
                          src={selectedMeal === 'lunch' ? '/meal-day.jpg' : '/meal-night.jpg'}
                          alt={selectedMeal === 'lunch' ? 'Day Scenario (Lunch)' : 'Night Scenario (Dinner)'}
                          className="w-20 sm:w-24 h-auto object-cover"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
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
