/**
 * Pure Rotation Engine
 * Derived strictly from `new_vessel_washing_rotation(Instructions).csv`
 * Updated with Cycle-Completion Tracking (No Duplicate Turns Per Cycle):
 * Standard Cycle Order (Alphabetical A-Z including M6 Arun):
 * Arun (M6) -> Kavipriyan (M1) -> Marudhu (M2) -> Perumal (M5) -> Ponneelan (M4) -> Suryakumar (M3)
 */
import { getCanonicalMemberKey, isTestMember, isInactiveMember, isTemporaryMember } from './authUtils.js';

function resolveTempIds(temporaryMembersOrSet) {
  const tempIds = new Set();
  if (temporaryMembersOrSet instanceof Set) {
    return temporaryMembersOrSet;
  }
  if (Array.isArray(temporaryMembersOrSet)) {
    temporaryMembersOrSet.forEach(m => {
      if (isTemporaryMember(m)) {
        tempIds.add(m.id);
      }
    });
  }
  return tempIds;
}

/**
 * Returns active permanent member IDs sorted in strict alphabetical order (A-Z by name):
 * Arun (M6) -> Kavipriyan (M1) -> Marudhu (M2) -> Perumal (M5) -> Ponneelan (M4) -> Suryakumar (M3) -> any extras A-Z.
 */
export function getStandardCycleOrder(members = [], initialQueueOrder = []) {
  const activeMembers = (Array.isArray(members) ? members : []).filter(
    m => m && !isTestMember(m) && !isInactiveMember(m) && m.status === 'active'
  );
  const permanentMembers = activeMembers.filter(m => !isTemporaryMember(m));

  // Canonical alphabetical rank fallback: Arun (m6), Kavipriyan (m1), Marudhu (m2), Perumal (m5), Ponneelan (m4), Suryakumar (m3)
  const alphabeticalCanonicalRank = { m6: 1, m1: 2, m2: 3, m5: 4, m4: 5, m3: 6 };
  const initialIndex = new Map((Array.isArray(initialQueueOrder) ? initialQueueOrder : []).map((id, i) => [id, i]));

  return [...permanentMembers]
    .sort((a, b) => {
      const nameA = String(a.name || a.full_name || '').trim();
      const nameB = String(b.name || b.full_name || '').trim();
      if (nameA && nameB) {
        const cmp = nameA.localeCompare(nameB, 'en', { sensitivity: 'base' });
        if (cmp !== 0) return cmp;
      }
      const ka = getCanonicalMemberKey(a);
      const kb = getCanonicalMemberKey(b);
      const ra = ka ? alphabeticalCanonicalRank[ka] : 100 + (a.rotation_order ?? initialIndex.get(a.id) ?? 999);
      const rb = kb ? alphabeticalCanonicalRank[kb] : 100 + (b.rotation_order ?? initialIndex.get(b.id) ?? 999);
      return ra - rb;
    })
    .map(m => m.id);
}

/**
 * Advances a cycle queue by marking assignedId complete; when all members of the cycle
 * have washed, starts the next cycle cleanly in standardCycleOrder.
 */
function advanceQueueAfterWash(queue, assignedId, standardCycleOrder) {
  if (!assignedId) return [...queue];
  if (Array.isArray(standardCycleOrder) && standardCycleOrder.length > 0) {
    const remaining = queue.filter(id => id !== assignedId);
    return remaining.length === 0 ? [...standardCycleOrder] : remaining;
  }
  const updatedQueue = queue.filter(id => id !== assignedId);
  updatedQueue.push(assignedId);
  return updatedQueue;
}

/**
 * Calculates a single slot assignment from the current queue and eligible eaters.
 * If any eligible eater is a Temporary member, that temporary member is assigned
 * without consuming the regular rotation cycle.
 * When standardCycleOrder is supplied, prevents duplicate turns within the same cycle
 * and resets cleanly to standardCycleOrder once every member in the cycle has washed.
 * @param {string[]} queue - Remaining uncompleted member IDs in cycle (or rotating FIFO queue)
 * @param {string[]} eligibleEaters - Member IDs who ate this meal and are active
 * @param {Array<{id: string, memberType?: string}> | Set<string>} [temporaryMembersOrSet]
 * @param {string[] | null} [standardCycleOrder] - Standard cycle order for cycle completion resets
 * @returns {{ assignedId: string | null, updatedQueue: string[] }}
 */
export function assignSlot(queue, eligibleEaters, temporaryMembersOrSet, standardCycleOrder = null) {
  if (!eligibleEaters || eligibleEaters.length === 0) {
    return { assignedId: null, updatedQueue: [...queue] };
  }

  const tempIds = resolveTempIds(temporaryMembersOrSet);

  // Temporary member priority: Whenever marked present in attendance, assign as vessel washer for that date
  const tempEater = eligibleEaters.find(id => tempIds.has(id));
  if (tempEater) {
    return { assignedId: tempEater, updatedQueue: [...queue] };
  }

  // Find the person nearest the front of the current cycle/queue who ate that meal
  const assignedId = queue.find(id => eligibleEaters.includes(id)) || null;

  if (!assignedId) {
    return { assignedId: null, updatedQueue: [...queue] };
  }

  const updatedQueue = advanceQueueAfterWash(queue, assignedId, standardCycleOrder);
  return { assignedId, updatedQueue };
}

/**
 * Assigns two slots for lunch (Lunch Washer 1 and Lunch Washer 2).
 * If temporary members are present, they are assigned to wash slots first.
 * @param {string[]} queue - Current queue / remaining cycle members
 * @param {string[]} eligibleEaters - Member IDs who ate lunch
 * @param {Array<{id: string, memberType?: string}> | Set<string>} [temporaryMembersOrSet]
 * @param {string[] | null} [standardCycleOrder]
 * @returns {{ assigned1: string | null, assigned2: string | null, updatedQueue: string[] }}
 */
export function assignLunchPair(queue, eligibleEaters, temporaryMembersOrSet, standardCycleOrder = null) {
  if (!eligibleEaters || eligibleEaters.length === 0) {
    return { assigned1: null, assigned2: null, updatedQueue: [...queue] };
  }

  const tempIds = resolveTempIds(temporaryMembersOrSet);
  const tempEaters = eligibleEaters.filter(id => tempIds.has(id));

  if (tempEaters.length >= 2) {
    return { assigned1: tempEaters[0], assigned2: tempEaters[1], updatedQueue: [...queue] };
  } else if (tempEaters.length === 1) {
    const assigned1 = tempEaters[0];
    const remainingEaters = eligibleEaters.filter(id => id !== assigned1);
    const assigned2 = queue.find(id => remainingEaters.includes(id)) || null;
    const updatedQueue = assigned2 ? advanceQueueAfterWash(queue, assigned2, standardCycleOrder) : [...queue];
    return { assigned1, assigned2, updatedQueue };
  }

  // Washer 1 is person nearest front of queue who ate lunch
  const assigned1 = queue.find(id => eligibleEaters.includes(id)) || null;
  if (!assigned1) {
    return { assigned1: null, assigned2: null, updatedQueue: [...queue] };
  }

  const queueAfter1 = advanceQueueAfterWash(queue, assigned1, standardCycleOrder);
  const remainingEaters = eligibleEaters.filter(id => id !== assigned1);
  let assigned2 = null;

  if (remainingEaters.length > 0) {
    assigned2 = queueAfter1.find(id => remainingEaters.includes(id)) || null;
  }

  const updatedQueue = assigned2
    ? advanceQueueAfterWash(queueAfter1, assigned2, standardCycleOrder)
    : queueAfter1;

  return { assigned1, assigned2, updatedQueue };
}

/**
 * Simulates daily rotation given members, days configuration, and attendance logs.
 * @param {Array<{id: string, name: string, status: string, memberType?: string}>} members
 * @param {Array<any>} daysConfig - Config per day (eaters, provided, etc.)
 * @param {string[]} initialQueueOrder - Initial order of member IDs
 * @returns {Array<any>} Computed days with assigned washers and queue state before/after
 */
export function computeMonthRotation(members, daysConfig, initialQueueOrder, anchorDate = null) {
  const activeMembers = (Array.isArray(members) ? members : []).filter(
    m => m && !isTestMember(m) && !isInactiveMember(m) && m.status === 'active'
  );
  const activeIds = new Set(activeMembers.map(m => m.id));

  const tempIds = resolveTempIds(activeMembers);
  const permanentMembers = activeMembers.filter(m => !tempIds.has(m.id));
  const permanentIds = new Set(permanentMembers.map(m => m.id));

  // Build lookup between canonical keys ('m1'..'m5') and actual member IDs (supports both 'm1'..'m5' and UUIDs)
  const canonicalToActualId = new Map();
  permanentMembers.forEach(m => {
    const key = getCanonicalMemberKey(m);
    if (key && !canonicalToActualId.has(key)) {
      canonicalToActualId.set(key, m.id);
    }
  });
  activeMembers.forEach(m => {
    const key = getCanonicalMemberKey(m);
    if (key && !canonicalToActualId.has(key)) {
      canonicalToActualId.set(key, m.id);
    }
  });

  const standardOrder = getStandardCycleOrder(activeMembers, initialQueueOrder);

  // Initialize queue ensuring only permanent active members are present, preserving initialQueueOrder
  let currentQueue = initialQueueOrder.filter(id => permanentIds.has(id));
  permanentMembers.forEach(m => {
    if (!currentQueue.includes(m.id)) {
      currentQueue.push(m.id);
    }
  });

  const memberMap = new Map(members.map(m => [m.id, m]));
  const computedDays = [];

  const orderQueueByCanonicalKeys = (canonicalKeys) => {
    const resolved = canonicalKeys.map(k => canonicalToActualId.get(k) || k).filter(id => permanentIds.has(id));
    const remaining = permanentMembers.map(m => m.id).filter(id => !resolved.includes(id));
    return [...resolved, ...remaining];
  };

  const resolveEaters = (rawEaters = []) => {
    const resolved = [];
    for (const id of rawEaters) {
      if (activeIds.has(id)) {
        if (!resolved.includes(id)) resolved.push(id);
      } else {
        const mapped = canonicalToActualId.get(String(id).toLowerCase());
        if (mapped && activeIds.has(mapped) && !resolved.includes(mapped)) {
          resolved.push(mapped);
        }
      }
    }
    return resolved;
  };

  let useCycleMode = false;

  for (const day of daysConfig) {
    // 1. Skip pause period (September 23 through November 17, 2026) completely in rotation calculations
    if (day.date >= '2026-09-23' && day.date <= '2026-11-17') {
      computedDays.push({
        ...day,
        queueBefore: [...currentQueue],
        queueAfter: [...currentQueue],
        standardCycleOrder: [...standardOrder],
        cycleMode: useCycleMode,
        slots: [],
      });
      continue;
    }

    // 2. Anchor schedule resumption on November 18, 2026
    if (day.date === '2026-11-18') {
      currentQueue = orderQueueByCanonicalKeys(['m1', 'm2', 'm5', 'm4', 'm3']);
    }

    // 3. Anchor November 23, 2026 to Perumal (M5)
    if (day.date === '2026-11-23') {
      currentQueue = orderQueueByCanonicalKeys(['m5', 'm4', 'm3', 'm1', 'm2']);
    }

    // 4. Ensure November 24, 2026 is NOT assigned to anyone (pause / skipped day)
    if (day.date === '2026-11-24') {
      computedDays.push({
        ...day,
        queueBefore: [...currentQueue],
        queueAfter: [...currentQueue],
        standardCycleOrder: [...standardOrder],
        cycleMode: useCycleMode,
        slots: [
          {
            id: `${day.date}-lunch-1`,
            date: day.date,
            meal: 'lunch',
            slotIndex: 1,
            provided: false,
            assignedMemberId: null,
            assignedMemberName: '-',
          },
          {
            id: `${day.date}-dinner-1`,
            date: day.date,
            meal: 'dinner',
            slotIndex: 1,
            provided: false,
            assignedMemberId: null,
            assignedMemberName: '-',
          },
        ],
      });
      continue;
    }

    // 5. Anchor November 25, 2026 to Ponneelan (M4), followed by Suryakumar (M3) on Nov 26 completing prior cycle
    if (day.date === '2026-11-25') {
      currentQueue = orderQueueByCanonicalKeys(['m4', 'm3', 'm1', 'm2', 'm5']);
    }

    // 6. Start Current Cycle on Friday, Nov 27, 2026 with strict Cycle-Completion Tracking (no duplicate turns per cycle):
    // Historical 5-member Nov 27 cycle: Kavipriyan (M1), Marudhu (M2), Perumal (M5), Ponneelan (M4), Suryakumar (M3)
    if (day.date === '2026-11-27') {
      useCycleMode = true;
      currentQueue = ['m1', 'm2', 'm5', 'm4', 'm3']
        .map(k => canonicalToActualId.get(k) || k)
        .filter(id => permanentIds.has(id));
    }

    // 7. Keep current active queue unchanged on Tuesday, Dec 1, 2026:
    // Today's Washer = Ponneelan (M4) and Tomorrow (Next Washer) = Suryakumar (M3).
    // Once Suryakumar (M3) finishes, advanceQueueAfterWash resets to standardOrder (Arun M6 first, alphabetical A-Z).
    if (day.date === '2026-12-01') {
      useCycleMode = true;
      const m4Id = canonicalToActualId.get('m4');
      const m3Id = canonicalToActualId.get('m3');
      if (m4Id && m3Id && permanentIds.has(m4Id) && permanentIds.has(m3Id)) {
        currentQueue = [m4Id, m3Id];
      }
    }

    // 8. Anchor Sunday, Dec 7, 2026 to Kavipriyan (M1) in the active alphabetical cycle,
    // continuing cleanly to Marudhu (M2) -> Perumal (M5) -> Ponneelan (M4) -> Suryakumar (M3) on Dec 8,
    // then resetting via advanceQueueAfterWash to full standardOrder (starting with Arun M6).
    if (day.date === '2026-12-07') {
      useCycleMode = true;
      const dec07Cycle = ['m1', 'm2', 'm5', 'm4', 'm3']
        .map(k => canonicalToActualId.get(k) || k)
        .filter(id => permanentIds.has(id));
      if (dec07Cycle.length > 0) {
        currentQueue = dec07Cycle;
      }
    }

    // 9. Ensure Tuesday, Dec 8, 2026 starts with Marudhu (M2) after Kavipriyan (M1) washed on Dec 7,
    // preserving Suryakumar (M3) in the current cycle before resetting to Arun (M6) -> ...
    if (day.date === '2026-12-08') {
      useCycleMode = true;
      const remainingCycle = ['m2', 'm5', 'm4', 'm3']
        .map(k => canonicalToActualId.get(k) || k)
        .filter(id => permanentIds.has(id));
      if (remainingCycle.length > 0) {
        currentQueue = remainingCycle;
      }
    }

    // Optional custom anchor reset
    if (anchorDate && day.date === anchorDate) {
      currentQueue = orderQueueByCanonicalKeys(initialQueueOrder);
    }

    const queueBefore = [...currentQueue];

    // Filter eaters to active members only (supporting both 'm1'..'m5' and UUIDs)
    const lunchEaters = resolveEaters(day.lunchEaters || []);
    const dinnerEaters = resolveEaters(day.dinnerEaters || []);

    const cycleOrderArg = useCycleMode ? standardOrder : null;

    let lunchSlot1 = null;
    let lunchSlot2 = null;
    let dinnerSlot = null;

    // 1. Process Lunch
    if (day.lunchProvided) {
      if (day.lunchWashers === 2) {
        const { assigned1, assigned2, updatedQueue } = assignLunchPair(currentQueue, lunchEaters, tempIds, cycleOrderArg);
        lunchSlot1 = assigned1;
        lunchSlot2 = assigned2;
        currentQueue = updatedQueue;
      } else {
        const { assignedId, updatedQueue } = assignSlot(currentQueue, lunchEaters, tempIds, cycleOrderArg);
        lunchSlot1 = assignedId;
        currentQueue = updatedQueue;
      }
    }

    // 2. Process Dinner (picks up queue as it stands after lunch)
    if (day.dinnerProvided) {
      const { assignedId, updatedQueue } = assignSlot(currentQueue, dinnerEaters, tempIds, cycleOrderArg);
      dinnerSlot = assignedId;
      currentQueue = updatedQueue;
    }

    const queueAfter = [...currentQueue];

    computedDays.push({
      ...day,
      queueBefore,
      queueAfter,
      standardCycleOrder: [...standardOrder],
      cycleMode: useCycleMode,
      slots: [
        {
          id: `${day.date}-lunch-1`,
          date: day.date,
          meal: 'lunch',
          slotIndex: 1,
          provided: day.lunchProvided,
          assignedMemberId: lunchSlot1,
          assignedMemberName: lunchSlot1 ? memberMap.get(lunchSlot1)?.name || 'Unknown' : '-',
        },
        ...(day.lunchWashers === 2
          ? [
              {
                id: `${day.date}-lunch-2`,
                date: day.date,
                meal: 'lunch',
                slotIndex: 2,
                provided: day.lunchProvided,
                assignedMemberId: lunchSlot2,
                assignedMemberName: lunchSlot2 ? memberMap.get(lunchSlot2)?.name || 'Unknown' : '-',
              },
            ]
          : []),
        {
          id: `${day.date}-dinner-1`,
          date: day.date,
          meal: 'dinner',
          slotIndex: 1,
          provided: day.dinnerProvided,
          assignedMemberId: dinnerSlot,
          assignedMemberName: dinnerSlot ? memberMap.get(dinnerSlot)?.name || 'Unknown' : '-',
        },
      ],
    });
  }

  return {
    computedDays,
    finalQueue: currentQueue,
  };
}

/**
 * Appends a newly added member to the queue (continuing after existing members).
 * Does not consider alphabets; new persons always join at the end of the queue.
 * E.g. Arun joins in 6th position, after Suryakumar.
 * @param {string[]} currentQueue
 * @param {string} newMemberId
 * @returns {string[]} Updated queue
 */
export function insertNewMemberIntoQueue(currentQueue, newMemberId, memberType = 'permanent') {
  if (memberType === 'temporary') {
    return [...currentQueue];
  }
  const newQueue = [...currentQueue];
  if (!newQueue.includes(newMemberId)) {
    newQueue.push(newMemberId);
  }
  return newQueue;
}
