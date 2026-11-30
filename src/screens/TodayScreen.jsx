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
import { assignSlot, assignLunchPair } from '../logic/rotationEngine';
import { getTodayDateStr, formatHeaderDate } from '../logic/dateUtils';
import { ThemeVesselWashingAnimation } from '../components/today/ThemeVesselWashingAnimation';
import { useTheme } from '../context/ThemeContext';

/**
 * 3D Sun / Moon Switcher for Lunch & Dinner
 *
 * Built as a tactile 3D pill track with a raised circular thumb knob:
 * - Left side represents Lunch (Sun icon) with warm amber/orange inner rim light and glow when active.
 * - Right side represents Dinner (Moon + star icon) with cool blue inner rim light and deep night-blue orb glow when active.
 * - Clicking either side, sliding/dragging the circular thumb, or clicking clear "Lunch" / "Dinner" labels smoothly switches the active session.
 */
function SunMoon3DSwitcher({ selectedMeal, onSelectMeal, sessionMealProvided }) {
  const isLunch = selectedMeal === 'lunch';
  const trackRef = useRef(null);
  const [isPointerDown, setIsPointerDown] = useState(false);

  const handlePointerSelect = (e) => {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const targetMeal = clickX < rect.width / 2 ? 'lunch' : 'dinner';
    if (targetMeal !== selectedMeal) {
      onSelectMeal(targetMeal);
    }
  };

  const handlePointerDown = (e) => {
    setIsPointerDown(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    handlePointerSelect(e);
  };

  const handlePointerMove = (e) => {
    if (!isPointerDown) return;
    handlePointerSelect(e);
  };

  const handlePointerUp = (e) => {
    setIsPointerDown(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const handleKeyDown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      onSelectMeal(isLunch ? 'dinner' : 'lunch');
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onSelectMeal('lunch');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onSelectMeal('dinner');
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
      {/* 3D Pill Track with Raised Circular Thumb Knob */}
      <div
        ref={trackRef}
        role="switch"
        aria-checked={!isLunch}
        aria-label={`Meal session switcher. Currently selected: ${isLunch ? 'Lunch' : 'Dinner'}`}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setIsPointerDown(false)}
        className="relative w-[156px] h-[50px] rounded-full p-1 cursor-pointer select-none transition-all duration-300 outline-none focus-visible:ring-2 focus-visible:ring-[#F5C042]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0C0E]"
        style={{
          background: 'linear-gradient(180deg, #090A0D 0%, #11141A 50%, #171A22 100%)',
          boxShadow: isLunch
            ? 'inset 0 3px 8px rgba(0,0,0,0.92), inset 0 1px 2px rgba(0,0,0,0.95), inset 6px 0 16px rgba(245,192,66,0.22), inset 0 -1px 2px rgba(255,255,255,0.06), 0 2px 6px rgba(0,0,0,0.6)'
            : 'inset 0 3px 8px rgba(0,0,0,0.92), inset 0 1px 2px rgba(0,0,0,0.95), inset -6px 0 16px rgba(59,130,246,0.25), inset 0 -1px 2px rgba(255,255,255,0.06), 0 2px 6px rgba(0,0,0,0.6)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        {/* Left Side: Warm amber/orange inner rim light and glow when active */}
        <div
          className={`absolute left-0 top-0 bottom-0 w-1/2 rounded-l-full pointer-events-none transition-opacity duration-300 ${
            isLunch ? 'opacity-100' : 'opacity-20'
          }`}
          style={{
            background: 'radial-gradient(circle at 35% 50%, rgba(245, 192, 66, 0.35) 0%, rgba(224, 133, 26, 0.12) 60%, transparent 100%)',
          }}
        />

        {/* Right Side: Cool blue inner rim light and deep night-blue glow when active */}
        <div
          className={`absolute right-0 top-0 bottom-0 w-1/2 rounded-r-full pointer-events-none transition-opacity duration-300 ${
            !isLunch ? 'opacity-100' : 'opacity-20'
          }`}
          style={{
            background: 'radial-gradient(circle at 65% 50%, rgba(59, 130, 246, 0.35) 0%, rgba(30, 64, 175, 0.15) 60%, transparent 100%)',
          }}
        />

        {/* Track Icons: Sun on left, Moon + star on right */}
        <div className="absolute inset-0 flex items-center justify-between px-3.5 pointer-events-none">
          {/* Left: Sun icon */}
          <div className={`flex items-center justify-center transition-all duration-300 ${
            isLunch ? 'text-[#F5C042] scale-105' : 'text-[#555962] scale-95'
          }`}>
            <Sun className="w-4 h-4 stroke-[2.2]" />
          </div>

          {/* Right: Moon + Star icon */}
          <div className={`flex items-center justify-center transition-all duration-300 ${
            !isLunch ? 'text-[#93C5FD] scale-105' : 'text-[#555962] scale-95'
          }`}>
            <div className="relative flex items-center">
              <Moon className="w-4 h-4 stroke-[2.2]" />
              <Star className="w-2 h-2 fill-current absolute -top-1 -right-1" />
            </div>
          </div>
        </div>

        {/* Raised Circular 3D Thumb Knob */}
        <div
          className="absolute top-[3px] left-[3px] w-[42px] h-[42px] rounded-full flex items-center justify-center cursor-pointer select-none transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          style={{
            transform: isLunch ? 'translateX(0px)' : 'translateX(106px)',
            background: isLunch
              ? 'radial-gradient(circle at 35% 30%, #FFE99A 0%, #F5C042 45%, #C87E10 100%)'
              : 'radial-gradient(circle at 35% 30%, #90B8FF 0%, #3B82F6 45%, #183C9E 100%)',
            boxShadow: isLunch
              ? '0 6px 14px rgba(0,0,0,0.7), 0 2px 4px rgba(0,0,0,0.9), inset 0 2px 2px rgba(255,255,255,0.85), inset 0 -2.5px 3px rgba(150,80,5,0.65), 0 0 20px rgba(245,192,66,0.6)'
              : '0 6px 14px rgba(0,0,0,0.7), 0 2px 4px rgba(0,0,0,0.9), inset 0 2px 2px rgba(255,255,255,0.8), inset 0 -2.5px 3px rgba(10,25,80,0.65), 0 0 20px rgba(59,130,246,0.65)',
            border: isLunch
              ? '1px solid rgba(255,240,180,0.6)'
              : '1px solid rgba(190,220,255,0.6)',
          }}
        >
          {isLunch ? (
            <Sun className="w-5 h-5 text-[#2A1800] stroke-[2.6] drop-shadow-[0_1px_1px_rgba(255,255,255,0.5)] transition-transform duration-200" />
          ) : (
            <div className="relative flex items-center justify-center">
              <Moon className="w-4 h-4 text-white stroke-[2.4] fill-white/20 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] transition-transform duration-200" />
              <Star className="w-2 h-2 text-[#FFE58F] fill-[#FFE58F] absolute -top-1.5 -right-1 drop-shadow-[0_0_3px_rgba(255,229,143,0.8)]" />
            </div>
          )}
        </div>
      </div>

      {/* Clear Accessible Labels beside 3D toggle */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSelectMeal('lunch')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer active:translate-y-[1px] ${
            isLunch
              ? 'bg-[#F5C042]/20 text-[#F5C042] border border-[#F5C042]/40 shadow-[0_0_12px_rgba(245,192,66,0.25)]'
              : 'text-[#989CA6] hover:text-[#F5F6F8] bg-[#1B1E24]/60 border border-white/[0.04]'
          }`}
        >
          <span>Lunch</span>
          {sessionMealProvided?.lunch && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] shadow-[0_0_6px_rgba(74,222,128,0.8)]" title="Lunch food available" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectMeal('dinner')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer active:translate-y-[1px] ${
            !isLunch
              ? 'bg-[#3B82F6]/25 text-[#93C5FD] border border-[#3B82F6]/40 shadow-[0_0_12px_rgba(59,130,246,0.25)]'
              : 'text-[#989CA6] hover:text-[#F5F6F8] bg-[#1B1E24]/60 border border-white/[0.04]'
          }`}
        >
          <span>Dinner</span>
          {sessionMealProvided?.dinner && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80] shadow-[0_0_6px_rgba(74,222,128,0.8)]" title="Dinner food available" />
          )}
        </button>
      </div>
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
    <div className="w-full min-h-full bg-[#0B0C0E] text-[#F5F6F8]">
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-4 sm:space-y-5">
        {/* ========================================================================= */}
        {/* TOP HEADER BAR (3D DARK MODE FINISH)                                      */}
        {/* ========================================================================= */}
        <header className="flex items-end justify-between gap-4 pb-1">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#989CA6] block mb-1">
              Daily Rotation
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6F8]">
              Today's Vessel Washer
            </h1>
            <p className="text-xs text-[#989CA6] mt-0.5 tabular-nums">
              {formatHeaderDate(selectedDateStr || currentDateStr)}
            </p>
          </div>

          {/* Subtle live session status pill */}
          <div className="shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                selectedMeal === 'lunch'
                  ? 'bg-[#F5C042]/15 text-[#F5C042] border-[#F5C042]/30 shadow-[0_0_12px_rgba(245,192,66,0.15)]'
                  : 'bg-[#3B82F6]/15 text-[#93C5FD] border-[#3B82F6]/30 shadow-[0_0_12px_rgba(59,130,246,0.15)]'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isMealProvided ? 'bg-[#4ADE80] shadow-[0_0_6px_rgba(74,222,128,0.8)]' : 'bg-[#989CA6]'
                }`}
              />
              <span>
                {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} &bull; {isMealProvided ? 'Food Active' : 'No Food'}
              </span>
            </span>
          </div>
        </header>

        {/* ========================================================================= */}
        {/* 1. LUNCH OR DINNER (3D SUN/MOON MEAL SWITCHER)                           */}
        {/* ========================================================================= */}
        <section className="rounded-[24px] p-4 sm:p-5 border border-white/[0.08] border-t-white/[0.16] bg-[#15171C] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_8px_24px_rgba(0,0,0,0.55),_0_2px_4px_rgba(0,0,0,0.4)] transition-all duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#989CA6]">
                1. MEAL SESSION
              </span>
              <span className="text-xs text-[#989CA6]/60">&bull;</span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border transition-colors ${
                  selectedMeal === 'lunch'
                    ? 'bg-[#F5C042]/15 text-[#F5C042] border-[#F5C042]/30'
                    : 'bg-[#3B82F6]/15 text-[#93C5FD] border-[#3B82F6]/30'
                }`}
              >
                {selectedMeal === 'lunch' ? 'Day Scenario (Lunch)' : 'Night Scenario (Dinner)'}
              </span>
            </div>

            {/* 3D Sun / Moon Switcher */}
            <SunMoon3DSwitcher
              selectedMeal={selectedMeal}
              onSelectMeal={handleSelectMeal}
              sessionMealProvided={sessionMealProvided}
            />
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 2. FOOD AVAILABLE OR NOT AVAILABLE (SESSION AVAILABILITY TOGGLE)          */}
        {/* ========================================================================= */}
        <section className="rounded-[24px] p-4 sm:p-5 border border-white/[0.08] border-t-white/[0.16] bg-[#15171C] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_8px_24px_rgba(0,0,0,0.55),_0_2px_4px_rgba(0,0,0,0.4)] transition-all duration-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#989CA6]">
                  2. FOOD AVAILABILITY
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full border transition-colors ${
                    isMealProvided
                      ? 'bg-[#22AC77]/20 text-[#4ADE80] border-[#22AC77]/40 shadow-[0_0_8px_rgba(34,172,119,0.2)]'
                      : 'bg-black/30 text-[#989CA6] border-white/[0.05]'
                  }`}
                >
                  {isMealProvided ? 'Food Available ✓' : 'Not Available'}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-[#F5F6F8] mt-1">
                Is {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} cooked and served?
              </h3>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
              {/* Lunch Washer Count Toggle (Single vs Dual) */}
              {selectedMeal === 'lunch' && isMealProvided && (
                <div className="p-1 rounded-full bg-[#0D0F13] border border-black/70 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8),_inset_0_-1px_1px_rgba(255,255,255,0.05)] inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => onToggleLunchWashers && onToggleLunchWashers(1)}
                    className={`py-1 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer active:translate-y-[1px] ${
                      washersCount === 1
                        ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] font-bold border-t border-[#FFF1BA]/80 shadow-[0_2px_6px_rgba(0,0,0,0.6),_inset_0_1px_1px_rgba(255,255,255,0.6)]'
                        : 'text-[#989CA6] hover:text-[#F5F6F8]'
                    }`}
                  >
                    1 Washer
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleLunchWashers && onToggleLunchWashers(2)}
                    className={`py-1 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer active:translate-y-[1px] ${
                      washersCount === 2
                        ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] font-bold border-t border-[#FFF1BA]/80 shadow-[0_2px_6px_rgba(0,0,0,0.6),_inset_0_1px_1px_rgba(255,255,255,0.6)]'
                        : 'text-[#989CA6] hover:text-[#F5F6F8]'
                    }`}
                  >
                    2 Washers
                  </button>
                </div>
              )}

              {/* Food Available / Not Available Toggle Button with 3D bevel and click depth */}
              <button
                type="button"
                onClick={() => handleToggleSessionMeal(!isMealProvided)}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-xs font-bold transition-all cursor-pointer active:translate-y-[1px] ${
                  isMealProvided
                    ? 'bg-gradient-to-b from-[#22AC77] to-[#168058] text-white border border-[#34D399]/60 border-t-[#A7F3D0] shadow-[0_4px_12px_rgba(34,172,119,0.35),_inset_0_1px_1px_rgba(255,255,255,0.4)] hover:brightness-110'
                    : selectedMeal === 'lunch'
                    ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border border-[#FAD889]/60 border-t-[#FFF3D1] shadow-[0_4px_12px_rgba(245,192,66,0.35),_inset_0_1px_1px_rgba(255,255,255,0.6)] hover:brightness-105'
                    : 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white border border-[#60A5FA]/60 border-t-[#BFDBFE] shadow-[0_4px_12px_rgba(59,130,246,0.35),_inset_0_1px_1px_rgba(255,255,255,0.5)] hover:brightness-110'
                }`}
              >
                <UtensilsCrossed className="w-3.5 h-3.5" />
                <span>{isMealProvided ? 'Food Served ✓' : 'Mark Food Available'}</span>
              </button>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 3. SELECT WHO ATE? (MEMBER ATTENDANCE SELECTOR CHIPS)                     */}
        {/* ========================================================================= */}
        <section className="rounded-[24px] p-4 sm:p-5 border border-white/[0.08] border-t-white/[0.16] bg-[#15171C] shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_8px_24px_rgba(0,0,0,0.55),_0_2px_4px_rgba(0,0,0,0.4)] transition-all duration-300">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-white/[0.06]">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#989CA6] block">
                3. SELECT WHO ATE?
              </span>
              <h3 className="text-sm sm:text-base font-semibold text-[#F5F6F8] mt-0.5">
                Attendance for {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'}
              </h3>
            </div>

            {isMealProvided && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllEaters}
                  className={`text-xs font-semibold hover:underline cursor-pointer ${
                    selectedMeal === 'lunch' ? 'text-[#F5C042]' : 'text-[#93C5FD]'
                  }`}
                >
                  Select All
                </button>
                <span className="text-[#989CA6]/60">&bull;</span>
                <button
                  type="button"
                  onClick={handleClearAllEaters}
                  className="text-xs font-medium text-[#989CA6] hover:text-[#F5F6F8] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          <div className="pt-3.5">
            {!isMealProvided ? (
              <div className="py-6 px-4 rounded-[18px] bg-[#0D0F13] border border-white/[0.05] shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] text-center space-y-1">
                <p className="text-xs font-semibold text-[#F5F6F8]">
                  {selectedMeal === 'lunch' ? 'Lunch' : 'Dinner'} is currently marked not available
                </p>
                <p className="text-[11px] text-[#989CA6]">
                  Toggle "Mark Food Available" above to record attending members and assign today's washer.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#989CA6]">
                  <span>Tap members to toggle participation:</span>
                  <span className="font-semibold text-[#F5F6F8] tabular-nums">
                    {currentEaters.length} of {activeMembers.length} selected
                  </span>
                </div>

                {/* Attendance Selection Chips styled with 3D tactile buttons */}
                <div className="flex flex-wrap gap-2.5 pt-0.5">
                  {activeMembers.map((member) => {
                    const ate = currentEaterSet.has(member.id);

                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={(e) => handleToggleEater(member.id, e)}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs transition-all duration-150 select-none cursor-pointer active:translate-y-[1px] ${
                          ate
                            ? selectedMeal === 'lunch'
                              ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] font-bold border border-[#FAD889]/60 border-t-[#FFF3D1] shadow-[0_3px_8px_rgba(245,192,66,0.35),_inset_0_1px_1px_rgba(255,255,255,0.6)]'
                              : 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white font-bold border border-[#60A5FA]/60 border-t-[#BFDBFE] shadow-[0_3px_8px_rgba(59,130,246,0.35),_inset_0_1px_1px_rgba(255,255,255,0.5)]'
                            : 'bg-[#1B1E24] hover:bg-[#222630] text-[#989CA6] hover:text-[#F5F6F8] border border-white/[0.06] border-t-white/[0.12] shadow-[0_2px_4px_rgba(0,0,0,0.4),_inset_0_1px_0_rgba(255,255,255,0.05)]'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-extrabold tabular-nums ${
                            ate
                              ? selectedMeal === 'lunch'
                                ? 'bg-[#111216]/20 text-[#111216]'
                                : 'bg-white/25 text-white'
                              : 'bg-black/40 text-current border border-white/[0.05]'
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
        {/* 4. TODAY'S WASHER & NEXT WASHER (HERO 3D CARD)                           */}
        {/* ========================================================================= */}
        <section
          className={`relative overflow-hidden rounded-[26px] p-6 sm:p-8 border border-white/[0.1] border-t-white/[0.2] bg-gradient-to-b from-[#181B22] to-[#121419] transition-all duration-300 ${
            selectedMeal === 'lunch'
              ? 'shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.12),_0_16px_36px_rgba(0,0,0,0.7),_0_0_40px_rgba(245,192,66,0.09)]'
              : 'shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.12),_0_16px_36px_rgba(0,0,0,0.7),_0_0_40px_rgba(59,130,246,0.13)]'
          }`}
        >
          {/* Top Header Bar inside Hero */}
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] relative z-10">
            <div className="flex items-center gap-2">
              <span
                className={`text-[11px] font-bold uppercase tracking-[0.08em] ${
                  selectedMeal === 'lunch' ? 'text-[#F5C042]' : 'text-[#93C5FD]'
                }`}
              >
                4. TODAY'S WASHER &bull; {selectedMeal.toUpperCase()}
              </span>
            </div>

            <div>
              {!isMealProvided ? (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[#0D0F13] text-[#989CA6] border border-white/[0.06] shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]">
                  Duty Paused
                </span>
              ) : isPrimaryWashed ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#22AC77]/20 text-[#4ADE80] border border-[#22AC77]/40 shadow-[0_0_12px_rgba(34,172,119,0.25)]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Vessels Washed
                </span>
              ) : isPrimaryAbsent ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#D9483B]/20 text-[#FF5A4E] border border-[#D9483B]/40 shadow-[0_0_12px_rgba(217,72,59,0.25)]">
                  <XCircle className="w-3.5 h-3.5" />
                  Duty Skipped
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border active:translate-y-[1px] ${
                    selectedMeal === 'lunch'
                      ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-[#FFF1BA]/80 shadow-[0_2px_8px_rgba(245,192,66,0.35)]'
                      : 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white border-[#BFDBFE]/80 shadow-[0_2px_8px_rgba(59,130,246,0.35)]'
                  }`}
                >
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
              <p className="text-xs text-[#989CA6] font-medium tracking-tight">
                Yesterday &bull; <span className="text-[#F5F6F8] font-semibold">{yesterdayWasherName}</span>
              </p>

              {/* Main Focal Washer Name */}
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F5F6F8] leading-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.7)]">
                  {primaryWasherName}
                </h2>
                {primaryMember?.code && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold border tabular-nums shadow-[0_2px_4px_rgba(0,0,0,0.5)] ${
                      selectedMeal === 'lunch'
                        ? 'bg-[#F5C042]/20 text-[#F5C042] border-[#F5C042]/50 shadow-[0_0_12px_rgba(245,192,66,0.2)]'
                        : 'bg-[#3B82F6]/20 text-[#93C5FD] border-[#3B82F6]/50 shadow-[0_0_12px_rgba(59,130,246,0.2)]'
                    }`}
                  >
                    {primaryMember.code}
                  </span>
                )}
              </div>

              {/* Secondary Partner Washer (for dual lunch) */}
              {washersCount === 2 && secondaryWasherName && (
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-sm font-medium text-[#989CA6]">&amp; Partner:</span>
                  <span className="text-base font-semibold text-[#F5F6F8]">{secondaryWasherName}</span>
                  {secondaryMember?.code && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#1B1E24] text-[#F5F6F8] border border-white/[0.08]">
                      {secondaryMember.code}
                    </span>
                  )}
                </div>
              )}

              {/* Tomorrow / Next Washer in Rotation Context Line */}
              <p className="text-xs text-[#989CA6] font-medium tracking-tight pt-0.5">
                Tomorrow (Next Washer) &bull;{' '}
                <span
                  className={`font-semibold ${
                    selectedMeal === 'lunch' ? 'text-[#F5C042]' : 'text-[#93C5FD]'
                  }`}
                >
                  {nextMember ? `${nextMember.name} (${nextMember.code})` : 'Next in Queue'}
                </span>
              </p>
            </div>

            {/* Right: Embedded Vessel Washing Animation in a recessed 3D cavity */}
            {isMealProvided && (
              <div
                className={`shrink-0 flex items-center justify-center p-3.5 rounded-2xl border transition-colors ${
                  selectedMeal === 'lunch'
                    ? 'bg-[#0D0F13] border-[#F5C042]/30 shadow-[inset_0_3px_8px_rgba(0,0,0,0.8),_0_0_20px_rgba(245,192,66,0.12)]'
                    : 'bg-[#0D0F13] border-[#3B82F6]/30 shadow-[inset_0_3px_8px_rgba(0,0,0,0.8),_0_0_20px_rgba(59,130,246,0.15)]'
                }`}
              >
                <ThemeVesselWashingAnimation size="md" mode={selectedMeal === 'lunch' ? 'day' : 'night'} />
              </div>
            )}
          </div>

          {/* Hero Footer: High-Contrast Wash Duty Actions */}
          {isMealProvided && primarySlot && (
            <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3 flex-wrap relative z-10">
              <span className="text-xs text-[#989CA6]">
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
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#1B1E24] hover:bg-[#232731] text-[#F5F6F8] active:translate-y-[1px] border border-white/[0.08] border-t-white/[0.15] shadow-[0_2px_4px_rgba(0,0,0,0.5)] cursor-pointer transition-all"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Skipped</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onResetAttendanceForSlot && onResetAttendanceForSlot(primarySlot.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium text-[#989CA6] hover:text-[#F5F6F8] bg-[#1B1E24] hover:bg-[#232731] border border-white/[0.08] active:translate-y-[1px] cursor-pointer transition-all"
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
