import React, { useState } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Sun, Moon, Calendar, ArrowUpRight, Search } from 'lucide-react';
import { getTodayDateStr } from '../logic/dateUtils';

export function RotationScreen({
  computedDays = [],
  todayDateStr = getTodayDateStr(),
  attendanceLogs = [],
  onSelectDay,
}) {
  const [filterQuery, setFilterQuery] = useState('');

  // Find attendance for any slot
  const logMap = new Map(attendanceLogs.map(log => [log.slotId, log]));

  const filteredDays = computedDays.filter(day => {
    if (!filterQuery) return true;
    const q = filterQuery.toLowerCase();
    const matchesDate = day.date.toLowerCase().includes(q) || day.dayOfWeek.toLowerCase().includes(q);
    const matchesMember = day.slots?.some(s => s.assignedMemberName?.toLowerCase().includes(q));
    return matchesDate || matchesMember;
  });

  return (
    <div className="space-y-4 pb-24 px-4 pt-3 font-sans text-[#111216] dark:text-[#F5F6F8]">
      {/* Header */}
      <div>
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#555962] dark:text-[#989CA6]">
          Rotation Schedule
        </span>
        <h2 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.03em] text-[#111216] dark:text-[#F5F6F8] mt-0.5">
          Continuous Schedule
        </h2>
        <p className="text-[13px] text-[#555962] dark:text-[#989CA6] mt-0.5">
          Derived rotation sequence based on single shared FIFO queue across all dates
        </p>
      </div>

      {/* Quick Search */}
      <div className="relative">
        <input
          type="text"
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.target.value)}
          placeholder="Filter by member or date..."
          className="w-full h-10 px-4 pl-9 text-xs font-medium bg-[#F2F1ED] dark:bg-[#0D0F13] rounded-full border border-black/[0.08] dark:border-white/[0.08] text-[#111216] dark:text-[#F5F6F8] placeholder-[#555962] dark:placeholder-[#989CA6] outline-none focus:border-[#F5C042] transition-colors"
        />
        <Search className="w-4 h-4 text-[#555962] dark:text-[#989CA6] absolute left-3.5 top-3 pointer-events-none" />
      </div>

      {/* Rotation List */}
      <div className="space-y-2.5">
        {filteredDays.map((day) => {
          const isToday = day.date === todayDateStr;
          const isPast = day.date < todayDateStr;
          const isFuture = day.date > todayDateStr;

          const lunchSlots = (day.slots || []).filter(s => s.meal === 'lunch');
          const dinnerSlots = (day.slots || []).filter(s => s.meal === 'dinner');

          return (
            <Card
              key={day.date}
              highlight={isToday}
              padding="default"
              className={`transition-all rounded-[20px] bg-white dark:bg-[#15171C] border border-black/[0.08] dark:border-white/[0.08] border-t-black/[0.04] dark:border-t-white/[0.16] shadow-xs dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),_0_4px_16px_rgba(0,0,0,0.4)] ${
                isToday ? 'ring-1 ring-[#F5C042]/40' : ''
              }`}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-black/[0.06] dark:border-white/[0.06]">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-2xs tabular-nums ${
                      isToday
                        ? 'bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80 shadow-[0_2px_4px_rgba(245,192,66,0.3)]'
                        : 'bg-[#F2F1ED] dark:bg-[#1B1E24] text-[#111216] dark:text-[#F5F6F8] border border-black/[0.08] dark:border-white/[0.08]'
                    }`}
                  >
                    {day.dayNumber}
                  </div>
                  <div>
                    <span className="text-xs font-bold text-[#111216] dark:text-[#F5F6F8]">
                      {day.dayOfWeek}, {day.date}
                    </span>
                    {isToday && (
                      <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-gradient-to-b from-[#F5C042] to-[#C87E10] text-[#111216] border-t border-[#FFF1BA]/80 shadow-2xs">
                        Today
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-[11px] font-medium text-[#555962] dark:text-[#989CA6]">
                  {isPast ? 'Past' : isToday ? 'Current' : 'Upcoming'}
                </div>
              </div>

              {/* Slot Assignments */}
              <div className="space-y-2">
                {/* Lunch Row */}
                {day.lunchProvided ? (
                  <div className="flex items-start justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-[#555962] dark:text-[#989CA6] pt-0.5">
                      <Sun className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 flex-shrink-0" />
                      <span className="font-medium">Lunch:</span>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {isFuture ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#555962] dark:text-[#989CA6] italic text-[11px]">
                            — (Assigned on that day)
                          </span>
                        </div>
                      ) : (
                        lunchSlots.map(slot => {
                          const log = logMap.get(slot.id);
                          return (
                            <div key={slot.id} className="flex items-center gap-1.5">
                              <span className="font-semibold text-[#111216] dark:text-[#F5F6F8]">
                                {slot.assignedMemberName || '-'}
                              </span>
                              {slot.slotIndex === 2 && (
                                <span className="text-[10px] text-[#555962] dark:text-[#989CA6] tabular-nums">(#2)</span>
                              )}
                              {log ? (
                                <Badge variant={log.status} size="sm">
                                  {log.status}
                                </Badge>
                              ) : isToday ? (
                                <Badge variant="pending" size="sm">
                                  Due
                                </Badge>
                              ) : null}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-xs text-[#555962] dark:text-[#989CA6]">
                    <div className="flex items-center gap-1.5">
                      <Sun className="w-3.5 h-3.5 text-[#555962] dark:text-[#989CA6] flex-shrink-0" />
                      <span>Lunch:</span>
                    </div>
                    <span>No meal</span>
                  </div>
                )}

                {/* Dinner Row */}
                {day.dinnerProvided ? (
                  <div className="flex items-start justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-[#555962] dark:text-[#989CA6] pt-0.5">
                      <Moon className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400 flex-shrink-0" />
                      <span className="font-medium">Dinner:</span>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      {isFuture ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#555962] dark:text-[#989CA6] italic text-[11px]">
                            — (Assigned on that day)
                          </span>
                        </div>
                      ) : (
                        dinnerSlots.map(slot => {
                          const log = logMap.get(slot.id);
                          return (
                            <div key={slot.id} className="flex items-center gap-1.5">
                              <span className="font-semibold text-[#111216] dark:text-[#F5F6F8]">
                                {slot.assignedMemberName || '-'}
                              </span>
                              {log ? (
                                <Badge variant={log.status} size="sm">
                                  {log.status}
                                </Badge>
                              ) : isToday ? (
                                <Badge variant="pending" size="sm">
                                  Due
                                </Badge>
                              ) : null}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-xs text-[#555962] dark:text-[#989CA6]">
                    <div className="flex items-center gap-1.5">
                      <Moon className="w-3.5 h-3.5 text-[#555962] dark:text-[#989CA6] flex-shrink-0" />
                      <span>Dinner:</span>
                    </div>
                    <span>No meal</span>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
