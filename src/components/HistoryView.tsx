import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Droplets,
  Footprints,
  List,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DailyGoals,
  DailyHistoryRecord,
  MaterialYouTokens,
} from '../types/hydropace';
import { AchievementsSection } from './AchievementsSection';
import { downloadHistoryCsv } from '../utils/historyExport';

interface HistoryViewProps {
  tokens: MaterialYouTokens;
  goals: DailyGoals;
  todayKey: string;
  historyMap: Record<string, DailyHistoryRecord>;
  last7Days: DailyHistoryRecord[];
  onUpdateDay: (dateKey: string, hydrationMl: number, steps: number) => void;
}

interface WeeklyChartDatum {
  dateKey: string;
  axisLabel: string;
  fullDateLabel: string;
  hydrationMl: number;
  steps: number;
  goalMet: boolean;
  percent: number;
  isToday: boolean;
}

function parseLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatShortDayLabel(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return 'Today';
  const date = parseLocalDate(dateKey);
  return date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
}

function formatFullDateLabel(dateKey: string, todayKey: string): string {
  const date = parseLocalDate(dateKey);
  const formatted = date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  return dateKey === todayKey ? `${formatted} (Today)` : formatted;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: { payload: WeeklyChartDatum }[];
  goalMl: number;
}

function WeeklyTrendTooltip({ active, payload, goalMl }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const delta = item.hydrationMl - goalMl;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 shadow-lg text-xs">
      <div className="font-semibold text-[#111827]">{item.fullDateLabel}</div>
      <div className="mt-1.5 space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#525C6B]">Hydration</span>
          <span className="font-semibold text-[#111827]">
            {item.hydrationMl.toLocaleString()} ml ({item.percent}%)
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#525C6B]">Steps</span>
          <span className="font-medium text-[#111827]">{item.steps.toLocaleString()}</span>
        </div>
      </div>
      <div className="mt-1.5 border-t border-[#F1F5F9] pt-1.5 text-[11px] font-medium tabular-nums">
        {item.goalMet ? (
          <span className="text-[#16A34A]">
            Goal reached {delta > 0 ? `(+${delta.toLocaleString()} ml)` : ''}
          </span>
        ) : (
          <span className="text-[#525C6B]">
            {Math.abs(delta).toLocaleString()} ml below daily goal
          </span>
        )}
      </div>
    </div>
  );
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function HistoryView({
  tokens,
  goals,
  todayKey,
  historyMap,
  last7Days,
  onUpdateDay,
}: HistoryViewProps) {
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [browseMode, setBrowseMode] = useState<'calendar' | 'list'>('calendar');
  const [listRangeDays, setListRangeDays] = useState<7 | 14 | 30>(14);
  const [listFilter, setListFilter] = useState<'all' | 'met' | 'below'>('all');
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const today = parseLocalDate(todayKey);
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const selectedRecord: DailyHistoryRecord = historyMap[selectedDateKey] ?? {
    dateKey: selectedDateKey,
    hydrationMl: 0,
    steps: 0,
  };

  const [editHydration, setEditHydration] = useState(String(selectedRecord.hydrationMl));
  const [editSteps, setEditSteps] = useState(String(selectedRecord.steps));
  const [editSaved, setEditSaved] = useState(false);
  const [csvExported, setCsvExported] = useState(false);

  const handleExportCsv = () => {
    downloadHistoryCsv(historyMap, goals, todayKey);
    setCsvExported(true);
    window.setTimeout(() => setCsvExported(false), 2200);
  };

  useEffect(() => {
    setEditHydration(String(selectedRecord.hydrationMl));
    setEditSteps(String(selectedRecord.steps));
    setEditSaved(false);
  }, [selectedDateKey, selectedRecord.hydrationMl, selectedRecord.steps]);

  const weeklyChartData = useMemo<WeeklyChartDatum[]>(
    () =>
      last7Days.map((day) => ({
        dateKey: day.dateKey,
        axisLabel: formatShortDayLabel(day.dateKey, todayKey),
        fullDateLabel: formatFullDateLabel(day.dateKey, todayKey),
        hydrationMl: day.hydrationMl,
        steps: day.steps,
        goalMet: day.hydrationMl >= goals.hydrationGoalMl,
        percent: Math.round((day.hydrationMl / Math.max(1, goals.hydrationGoalMl)) * 100),
        isToday: day.dateKey === todayKey,
      })),
    [last7Days, goals.hydrationGoalMl, todayKey]
  );

  const chartUpperBound = useMemo(() => {
    const maxData = Math.max(
      goals.hydrationGoalMl,
      ...weeklyChartData.map((d) => d.hydrationMl)
    );
    return Math.ceil((maxData + 400) / 800) * 800;
  }, [goals.hydrationGoalMl, weeklyChartData]);

  // 7-day summary metrics
  const weeklyStats = useMemo(() => {
    const totalMl = last7Days.reduce((sum, d) => sum + d.hydrationMl, 0);
    const totalSteps = last7Days.reduce((sum, d) => sum + d.steps, 0);
    const goalsMetCount = last7Days.filter((d) => d.hydrationMl >= goals.hydrationGoalMl).length;

    // Calculate hydration streak ending today or yesterday
    const todayDate = parseLocalDate(todayKey);
    let streak = 0;
    const todayMet = (historyMap[todayKey]?.hydrationMl ?? 0) >= goals.hydrationGoalMl;
    const startOffset = todayMet ? 0 : 1;
    for (let offset = startOffset; offset < 60; offset++) {
      const d = new Date(todayDate);
      d.setDate(todayDate.getDate() - offset);
      const key = formatDateKey(d);
      const rec = historyMap[key];
      if (rec && rec.hydrationMl >= goals.hydrationGoalMl) {
        streak++;
      } else {
        break;
      }
    }

    return {
      avgHydrationMl: Math.round(totalMl / 7),
      avgSteps: Math.round(totalSteps / 7),
      goalsMetCount,
      streak,
    };
  }, [last7Days, goals.hydrationGoalMl, historyMap, todayKey]);

  // Configurable 7 / 14 / 30 day list with status filtering
  const filteredHistoryDays = useMemo<DailyHistoryRecord[]>(() => {
    const list: DailyHistoryRecord[] = [];
    const todayDate = parseLocalDate(todayKey);
    for (let offset = 0; offset < listRangeDays; offset++) {
      const d = new Date(todayDate);
      d.setDate(todayDate.getDate() - offset);
      const key = formatDateKey(d);
      list.push(
        historyMap[key] ?? {
          dateKey: key,
          hydrationMl: 0,
          steps: 0,
        }
      );
    }

    if (listFilter === 'met') {
      return list.filter((d) => d.hydrationMl >= goals.hydrationGoalMl);
    }
    if (listFilter === 'below') {
      return list.filter((d) => d.hydrationMl < goals.hydrationGoalMl);
    }
    return list;
  }, [historyMap, todayKey, listRangeDays, listFilter, goals.hydrationGoalMl]);

  // Calendar grid cells & monthly aggregate summary for active month
  const { calendarCells, monthSummary } = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: (string | null)[] = [];
    for (let i = 0; i < firstDayWeekday; i++) {
      cells.push(null);
    }

    let totalWater = 0;
    let totalSteps = 0;
    let bothMetDays = 0;
    let trackedDays = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const key = formatDateKey(new Date(year, month, day));
      cells.push(key);
      if (key <= todayKey) {
        const rec = historyMap[key];
        if (rec && (rec.hydrationMl > 0 || rec.steps > 0)) {
          trackedDays++;
          totalWater += rec.hydrationMl;
          totalSteps += rec.steps;
          if (rec.hydrationMl >= goals.hydrationGoalMl && rec.steps >= goals.stepGoal) {
            bothMetDays++;
          }
        }
      }
    }

    return {
      calendarCells: cells,
      monthSummary: { totalWater, totalSteps, bothMetDays, trackedDays },
    };
  }, [calendarMonth, historyMap, todayKey, goals.hydrationGoalMl, goals.stepGoal]);

  const monthHeading = calendarMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handleJumpToToday = () => {
    const todayDate = parseLocalDate(todayKey);
    setCalendarMonth(new Date(todayDate.getFullYear(), todayDate.getMonth(), 1));
    setSelectedDateKey(todayKey);
  };

  const handleSaveSelectedDay = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(editHydration);
    const s = Number(editSteps);
    if (!Number.isFinite(h) || !Number.isFinite(s)) return;
    onUpdateDay(selectedDateKey, h, s);
    setEditSaved(true);
    window.setTimeout(() => setEditSaved(false), 1800);
  };

  const selectedWaterRatio = Math.min(
    1,
    Math.max(0, selectedRecord.hydrationMl / Math.max(1, goals.hydrationGoalMl))
  );
  const selectedStepRatio = Math.min(
    1,
    Math.max(0, selectedRecord.steps / Math.max(1, goals.stepGoal))
  );

  return (
    <div className="space-y-8">
      {/* Header & Summary Strip */}
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
              Hydration &amp; Step History
            </h1>
            <p className="mt-1.5 text-sm text-[#525C6B]">
              Track weekly hydration habits, compare daily totals against your goal, and inspect or edit previous days.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-10 shrink-0 items-center gap-2 self-start sm:self-auto rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] whitespace-nowrap hover:bg-[#F9FAFB] active:scale-[0.98] transition-all cursor-pointer"
          >
            {csvExported ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                <span>Exported CSV</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                <span>Export History</span>
              </>
            )}
          </button>
        </div>

        {/* Clean Unboxed KPI Strip */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:flex sm:items-center sm:divide-x sm:divide-[#E5E7EB]">
          <div className="sm:pr-6">
            <div className="text-xs text-[#525C6B]">7-day avg water</div>
            <div className="mt-0.5 text-lg font-bold text-[#111827] tabular-nums font-[var(--font-display)]">
              {weeklyStats.avgHydrationMl.toLocaleString()} ml
            </div>
          </div>
          <div className="sm:px-6">
            <div className="text-xs text-[#525C6B]">7-day avg steps</div>
            <div className="mt-0.5 text-lg font-bold text-[#111827] tabular-nums font-[var(--font-display)]">
              {weeklyStats.avgSteps.toLocaleString()}
            </div>
          </div>
          <div className="sm:px-6">
            <div className="text-xs text-[#525C6B]">Goals met (7d)</div>
            <div className="mt-0.5 text-lg font-bold text-[#111827] tabular-nums font-[var(--font-display)]">
              {weeklyStats.goalsMetCount} / 7 days
            </div>
          </div>
          <div className="sm:pl-6">
            <div className="text-xs text-[#525C6B]">Current streak</div>
            <div className="mt-0.5 text-lg font-bold text-[#111827] tabular-nums font-[var(--font-display)]">
              {weeklyStats.streak} {weeklyStats.streak === 1 ? 'day' : 'days'}
            </div>
          </div>
        </div>
      </div>

      {/* Recharts Weekly Trends Card */}
      <section
        aria-label="Weekly hydration trends chart"
        className="rounded-3xl border border-[#E5E7EB] bg-white p-6"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#111827]">Weekly Trends</h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#525C6B] tabular-nums">
              <span>Daily hydration over the past 7 days</span>
              <span aria-hidden="true">·</span>
              <span>Goal line: {goals.hydrationGoalMl.toLocaleString()} ml</span>
              <span aria-hidden="true">·</span>
              <span>Click any bar to inspect or edit</span>
            </div>
          </div>

          {/* Clean Legend */}
          <div className="flex items-center gap-4 text-xs text-[#525C6B]">
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: tokens.waterFill }}
              />
              <span>Goal reached</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-xs"
                style={{ backgroundColor: tokens.waterTrack }}
              />
              <span>Below goal</span>
            </span>
          </div>
        </div>

        <div className="mt-6 h-[270px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={weeklyChartData}
              margin={{ top: 16, right: 12, left: -8, bottom: 4 }}
              barCategoryGap="24%"
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis
                dataKey="axisLabel"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#525C6B', fontSize: 12, fontWeight: 500 }}
                dy={8}
              />
              <YAxis
                domain={[0, chartUpperBound]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#6B7280', fontSize: 11 }}
                tickFormatter={(value: number) =>
                  value === 0 ? '0' : value >= 1000 ? `${(value / 1000).toFixed(1)}L` : `${value}`
                }
              />
              <Tooltip
                cursor={{ fill: 'rgba(17, 24, 39, 0.04)', radius: 10 }}
                content={<WeeklyTrendTooltip goalMl={goals.hydrationGoalMl} />}
              />
              <ReferenceLine
                y={goals.hydrationGoalMl}
                stroke={tokens.primary}
                strokeDasharray="5 4"
                strokeWidth={1.5}
                label={{
                  value: `Goal ${goals.hydrationGoalMl.toLocaleString()} ml`,
                  position: 'insideTopRight',
                  fill: tokens.primary,
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              <Bar
                dataKey="hydrationMl"
                radius={[10, 10, 4, 4]}
                maxBarSize={54}
                onClick={(barData) => {
                  const payload = barData?.payload as WeeklyChartDatum | undefined;
                  if (payload?.dateKey) {
                    setSelectedDateKey(payload.dateKey);
                  }
                }}
                className="cursor-pointer"
              >
                {weeklyChartData.map((entry) => {
                  const isSelected = entry.dateKey === selectedDateKey;
                  const fillColor = entry.goalMet ? tokens.waterFill : tokens.waterTrack;
                  return (
                    <Cell
                      key={entry.dateKey}
                      fill={fillColor}
                      stroke={isSelected ? '#111827' : 'none'}
                      strokeWidth={isSelected ? 2 : 0}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Bottom Split: Calendar / Daily List + Selected Day Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Calendar or Chronological List */}
        <section className="lg:col-span-8 rounded-3xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
            {browseMode === 'calendar' ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                    )
                  }
                  aria-label="Previous month"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <h2 className="min-w-[140px] text-center text-base font-semibold text-[#111827]">
                  {monthHeading}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                    )
                  }
                  aria-label="Next month"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB] transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleJumpToToday}
                  className="ml-1 h-9 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] whitespace-nowrap transition-colors cursor-pointer"
                >
                  Today
                </button>
              </div>
            ) : (
              <div>
                <h2 className="text-base font-semibold text-[#111827]">
                  Past {listRangeDays} Days
                </h2>
                <p className="text-xs text-[#525C6B]">
                  Select any row to inspect or adjust hydration and step logs
                </p>
              </div>
            )}

            {/* Interactive View Segmented Control */}
            <div
              role="group"
              aria-label="History view mode"
              className="inline-flex items-center rounded-xl bg-[#F3F4F6] p-1 shrink-0"
            >
              <button
                type="button"
                onClick={() => setBrowseMode('calendar')}
                className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  browseMode === 'calendar'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#525C6B] hover:text-[#111827]'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span>Calendar</span>
              </button>
              <button
                type="button"
                onClick={() => setBrowseMode('list')}
                className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  browseMode === 'list'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#525C6B] hover:text-[#111827]'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>Daily list</span>
              </button>
            </div>
          </div>

          {browseMode === 'calendar' ? (
            <div className="mt-4">
              {/* Monthly totals unboxed summary */}
              <div className="mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#525C6B] tabular-nums">
                <span>
                  Month total: {(monthSummary.totalWater / 1000).toFixed(1)} L water
                </span>
                <span aria-hidden="true">·</span>
                <span>{monthSummary.totalSteps.toLocaleString()} steps</span>
                <span aria-hidden="true">·</span>
                <span>
                  {monthSummary.bothMetDays} {monthSummary.bothMetDays === 1 ? 'day' : 'days'} with both goals reached
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-[#6B7280] mb-2">
                {WEEKDAY_HEADERS.map((day) => (
                  <div key={day} className="py-1">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((dateKey, idx) => {
                  if (!dateKey) {
                    return <div key={`empty-${idx}`} className="h-16 sm:h-[72px]" />;
                  }

                  const rec = historyMap[dateKey];
                  const isToday = dateKey === todayKey;
                  const isFuture = dateKey > todayKey;
                  const isSelected = dateKey === selectedDateKey;
                  const waterPct = rec
                    ? Math.min(1, rec.hydrationMl / Math.max(1, goals.hydrationGoalMl))
                    : 0;
                  const stepPct = rec
                    ? Math.min(1, rec.steps / Math.max(1, goals.stepGoal))
                    : 0;
                  const dayNum = Number(dateKey.split('-')[2]);

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      disabled={isFuture}
                      onClick={() => setSelectedDateKey(dateKey)}
                      className={`flex h-16 sm:h-[72px] flex-col justify-between rounded-2xl border p-2 text-left transition-colors ${
                        isFuture
                          ? 'border-transparent bg-[#F9FAFB] text-[#CBD5E1] cursor-not-allowed'
                          : isSelected
                          ? 'border-[#111827] bg-[#F8FAFC] cursor-pointer'
                          : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-xs font-semibold tabular-nums ${
                            isToday ? 'text-[#1E5B94]' : ''
                          }`}
                        >
                          {dayNum}
                        </span>
                        {rec && rec.hydrationMl >= goals.hydrationGoalMl && (
                          <Check className="h-3 w-3 text-[#16A34A] shrink-0" />
                        )}
                      </div>

                      {!isFuture && (
                        <div className="space-y-1">
                          <div className="text-[10px] text-[#525C6B] tabular-nums truncate">
                            {rec && rec.hydrationMl > 0
                              ? `${(rec.hydrationMl / 1000).toFixed(1)}L`
                              : '—'}
                          </div>
                          <div className="space-y-0.5">
                            <div
                              className="h-1 w-full overflow-hidden rounded-full"
                              style={{ backgroundColor: tokens.waterTrack }}
                            >
                              <div
                                className="h-full w-full origin-left rounded-full"
                                style={{
                                  backgroundColor: tokens.waterFill,
                                  transform: `scaleX(${waterPct})`,
                                }}
                              />
                            </div>
                            <div
                              className="h-1 w-full overflow-hidden rounded-full"
                              style={{ backgroundColor: tokens.stepTrack }}
                            >
                              <div
                                className="h-full w-full origin-left rounded-full"
                                style={{
                                  backgroundColor: tokens.stepFill,
                                  transform: `scaleX(${stepPct})`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {/* List Range & Status Filter Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 rounded-xl bg-[#F3F4F6] p-1">
                  {([7, 14, 30] as const).map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setListRangeDays(days)}
                      className={`h-7 rounded-lg px-2.5 text-xs font-medium tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                        listRangeDays === days
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#525C6B] hover:text-[#111827]'
                      }`}
                    >
                      {days} days
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1 rounded-xl bg-[#F3F4F6] p-1">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'met', label: 'Goal reached' },
                      { id: 'below', label: 'Below goal' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setListFilter(item.id)}
                      className={`h-7 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        listFilter === item.id
                          ? 'bg-white text-[#111827] shadow-xs'
                          : 'text-[#525C6B] hover:text-[#111827]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredHistoryDays.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-semibold text-[#111827]">No matching days in this range</p>
                  <p className="mt-1 text-xs text-[#525C6B]">
                    Try expanding the date range or resetting the goal filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => setListFilter('all')}
                    className="mt-4 h-9 rounded-xl border border-[#E5E7EB] px-3.5 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
                  >
                    Show all days
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#F1F5F9]">
                  {filteredHistoryDays.map((day) => {
                    const isSelected = day.dateKey === selectedDateKey;
                    const wRatio = Math.min(1, day.hydrationMl / Math.max(1, goals.hydrationGoalMl));
                    const sRatio = Math.min(1, day.steps / Math.max(1, goals.stepGoal));
                    const wMet = day.hydrationMl >= goals.hydrationGoalMl;
                    const sMet = day.steps >= goals.stepGoal;

                    return (
                      <li key={day.dateKey}>
                        <button
                          type="button"
                          onClick={() => setSelectedDateKey(day.dateKey)}
                          className={`flex w-full flex-col gap-2 rounded-2xl px-3 py-3.5 text-left transition-colors sm:flex-row sm:items-center sm:justify-between cursor-pointer ${
                            isSelected ? 'bg-[#F8FAFC]' : 'hover:bg-[#F9FAFB]'
                          }`}
                        >
                          <div className="min-w-[150px]">
                            <div className="text-sm font-semibold text-[#111827]">
                              {formatFullDateLabel(day.dateKey, todayKey)}
                            </div>
                            <div className="text-xs text-[#525C6B] tabular-nums">
                              {wMet && sMet
                                ? 'Both goals reached'
                                : wMet
                                ? 'Water goal reached'
                                : `${Math.round(wRatio * 100)}% of water goal`}
                            </div>
                          </div>

                          <div className="grid flex-1 grid-cols-2 gap-4 sm:max-w-md">
                            <div>
                              <div className="flex items-center justify-between text-xs tabular-nums">
                                <span className="text-[#525C6B]">Water</span>
                                <span className="font-semibold text-[#111827]">
                                  {day.hydrationMl.toLocaleString()} ml
                                </span>
                              </div>
                              <div
                                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                                style={{ backgroundColor: tokens.waterTrack }}
                              >
                                <div
                                  className="h-full w-full origin-left rounded-full"
                                  style={{
                                    backgroundColor: tokens.waterFill,
                                    transform: `scaleX(${wRatio})`,
                                  }}
                                />
                              </div>
                            </div>

                            <div>
                              <div className="flex items-center justify-between text-xs tabular-nums">
                                <span className="text-[#525C6B]">Steps</span>
                                <span className="font-semibold text-[#111827]">
                                  {day.steps.toLocaleString()}
                                </span>
                              </div>
                              <div
                                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                                style={{ backgroundColor: tokens.stepTrack }}
                              >
                                <div
                                  className="h-full w-full origin-left rounded-full"
                                  style={{
                                    backgroundColor: tokens.stepFill,
                                    transform: `scaleX(${sRatio})`,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Selected Day Details & Backfill Editor */}
        <section className="lg:col-span-4 rounded-3xl border border-[#E5E7EB] bg-white p-6 space-y-5">
          <div>
            <div className="text-xs font-medium text-[#525C6B]">Selected day</div>
            <h2 className="mt-0.5 text-lg font-bold text-[#111827]">
              {formatFullDateLabel(selectedDateKey, todayKey)}
            </h2>
          </div>

          <div className="space-y-3.5">
            <div>
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#111827]">
                  <Droplets className="h-3.5 w-3.5" style={{ color: tokens.waterFill }} />
                  <span>Hydration</span>
                </span>
                <span className="font-semibold text-[#111827]">
                  {selectedRecord.hydrationMl.toLocaleString()} / {goals.hydrationGoalMl.toLocaleString()} ml
                </span>
              </div>
              <div
                className="mt-1.5 h-2 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: tokens.waterTrack }}
              >
                <div
                  className="h-full w-full origin-left rounded-full transition-transform duration-300"
                  style={{
                    backgroundColor: tokens.waterFill,
                    transform: `scaleX(${selectedWaterRatio})`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#111827]">
                  <Footprints className="h-3.5 w-3.5" style={{ color: tokens.stepFill }} />
                  <span>Steps</span>
                </span>
                <span className="font-semibold text-[#111827]">
                  {selectedRecord.steps.toLocaleString()} / {goals.stepGoal.toLocaleString()}
                </span>
              </div>
              <div
                className="mt-1.5 h-2 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: tokens.stepTrack }}
              >
                <div
                  className="h-full w-full origin-left rounded-full transition-transform duration-300"
                  style={{
                    backgroundColor: tokens.stepFill,
                    transform: `scaleX(${selectedStepRatio})`,
                  }}
                />
              </div>
            </div>
          </div>

          <hr className="border-[#E5E7EB]" />

          <form onSubmit={handleSaveSelectedDay} className="space-y-3.5">
            <h3 className="text-xs font-semibold text-[#111827]">Edit or Backfill Totals</h3>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="history-edit-hydration"
                  className="text-xs text-[#525C6B]"
                >
                  Total Hydration (ml)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditHydration((prev) =>
                      String(Math.min(12000, (Number(prev) || 0) + goals.quickAddMl))
                    )
                  }
                  className="text-[11px] font-semibold text-[#1E5B94] hover:underline tabular-nums cursor-pointer"
                >
                  +{goals.quickAddMl} ml
                </button>
              </div>
              <input
                id="history-edit-hydration"
                type="number"
                min={0}
                max={12000}
                step={50}
                value={editHydration}
                onChange={(e) => setEditHydration(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#D1D5DB] px-3 text-sm font-medium text-[#111827] tabular-nums"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="history-edit-steps"
                  className="text-xs text-[#525C6B]"
                >
                  Total Steps
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditSteps((prev) => String(Math.min(50000, (Number(prev) || 0) + 1000)))
                  }
                  className="text-[11px] font-semibold text-[#1E5B94] hover:underline tabular-nums cursor-pointer"
                >
                  +1,000
                </button>
              </div>
              <input
                id="history-edit-steps"
                type="number"
                min={0}
                max={50000}
                step={100}
                value={editSteps}
                onChange={(e) => setEditSteps(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#D1D5DB] px-3 text-sm font-medium text-[#111827] tabular-nums"
              />
            </div>

            <button
              type="submit"
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#111827] text-xs font-semibold text-white hover:bg-[#1F2937] active:scale-[0.98] transition-all cursor-pointer"
            >
              {editSaved ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Day Log Updated</span>
                </>
              ) : (
                <span>Update Day Log</span>
              )}
            </button>
          </form>
        </section>
      </div>

      {/* Hydration & Step Streak Achievements */}
      <AchievementsSection
        tokens={tokens}
        goals={goals}
        todayKey={todayKey}
        historyMap={historyMap}
      />
    </div>
  );
}
