import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityState,
  DailyGoals,
  DailyHistoryRecord,
  HydrationEntry,
  PaletteId,
  ReminderSettings,
  SimulatedPushNotification,
  WidgetAppearance,
  WidgetGridSize,
  WidgetLayoutStyle,
} from '../types/hydropace';

const STORAGE_KEY_ACTIVITY = 'hydropace_activity_v1';
const STORAGE_KEY_GOALS = 'hydropace_goals_v1';
const STORAGE_KEY_APPEARANCE = 'hydropace_appearance_v1';
const STORAGE_KEY_REMINDERS = 'hydropace_reminders_v1';
const STORAGE_KEY_HISTORY = 'hydropace_history_v1';

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayDateKey(): string {
  return formatDateKey(new Date());
}

function buildSeededHistory(): Record<string, DailyHistoryRecord> {
  // Deterministic realistic past 29 days of hydration & steps for 30-day long-term tracking
  const sampleDays: { hydrationMl: number; steps: number }[] = [
    { hydrationMl: 2400, steps: 8640 },
    { hydrationMl: 1600, steps: 6420 },
    { hydrationMl: 2800, steps: 9850 },
    { hydrationMl: 2400, steps: 8190 },
    { hydrationMl: 1950, steps: 7120 },
    { hydrationMl: 3200, steps: 11240 },
    { hydrationMl: 2400, steps: 8410 },
    { hydrationMl: 1600, steps: 5380 },
    { hydrationMl: 2400, steps: 9020 },
    { hydrationMl: 2650, steps: 8780 },
    { hydrationMl: 1850, steps: 6890 },
    { hydrationMl: 2400, steps: 8340 },
    { hydrationMl: 2100, steps: 7650 },
    { hydrationMl: 2400, steps: 8910 },
    { hydrationMl: 3000, steps: 10450 },
    { hydrationMl: 1600, steps: 6120 },
    { hydrationMl: 2400, steps: 8080 },
    { hydrationMl: 2400, steps: 9320 },
    { hydrationMl: 1800, steps: 5940 },
    { hydrationMl: 2600, steps: 8760 },
    { hydrationMl: 2400, steps: 8250 },
    { hydrationMl: 3200, steps: 11680 },
    { hydrationMl: 2000, steps: 7430 },
    { hydrationMl: 2400, steps: 8510 },
    { hydrationMl: 1600, steps: 5890 },
    { hydrationMl: 2800, steps: 9410 },
    { hydrationMl: 2400, steps: 8120 },
    { hydrationMl: 2200, steps: 7780 },
    { hydrationMl: 2400, steps: 8600 },
  ];

  const records: Record<string, DailyHistoryRecord> = {};
  const today = new Date();
  sampleDays.forEach((sample, idx) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (idx + 1));
    const key = formatDateKey(d);
    records[key] = {
      dateKey: key,
      hydrationMl: sample.hydrationMl,
      steps: sample.steps,
    };
  });
  return records;
}

function buildSeededActivity(): ActivityState {
  const now = new Date();
  const morningRefill = new Date(now);
  morningRefill.setHours(Math.max(7, now.getHours() - 2), 15, 0, 0);

  return {
    dateKey: getTodayDateKey(),
    steps: 4620,
    entries: [
      {
        id: 'seed-morning-800',
        amountMl: 800,
        timestamp: morningRefill.toISOString(),
        source: 'widget',
      },
    ],
  };
}

const DEFAULT_GOALS: DailyGoals = {
  hydrationGoalMl: 2400,
  stepGoal: 8000,
  quickAddMl: 800,
};

const DEFAULT_APPEARANCE: WidgetAppearance = {
  paletteId: 'coastal',
  darkMode: false,
  gridSize: '4x2',
  layoutStyle: 'expanded',
};

const DEFAULT_REMINDERS: ReminderSettings = {
  enabled: true,
  intervalMinutes: 90,
};

export function formatReminderInterval(minutes: number): string {
  const safe = Math.max(15, Math.min(480, Math.round(minutes)));
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `Every ${mins} min`;
  if (mins === 0) return hrs === 1 ? 'Every 1 hr' : `Every ${hrs} hrs`;
  return `Every ${hrs} hr ${mins} min`;
}

function loadInitialActivity(): ActivityState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACTIVITY);
    if (!raw) return buildSeededActivity();
    const parsed = JSON.parse(raw) as ActivityState;
    if (!parsed || parsed.dateKey !== getTodayDateKey() || !Array.isArray(parsed.entries)) {
      return buildSeededActivity();
    }
    return parsed;
  } catch {
    return buildSeededActivity();
  }
}

function loadInitialGoals(): DailyGoals {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GOALS);
    if (!raw) return DEFAULT_GOALS;
    const parsed = JSON.parse(raw) as Partial<DailyGoals>;
    return {
      hydrationGoalMl:
        typeof parsed.hydrationGoalMl === 'number' && parsed.hydrationGoalMl >= 500
          ? parsed.hydrationGoalMl
          : DEFAULT_GOALS.hydrationGoalMl,
      stepGoal:
        typeof parsed.stepGoal === 'number' && parsed.stepGoal >= 1000
          ? parsed.stepGoal
          : DEFAULT_GOALS.stepGoal,
      quickAddMl:
        typeof parsed.quickAddMl === 'number' && parsed.quickAddMl >= 100
          ? parsed.quickAddMl
          : DEFAULT_GOALS.quickAddMl,
    };
  } catch {
    return DEFAULT_GOALS;
  }
}

function loadInitialAppearance(): WidgetAppearance {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_APPEARANCE);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<WidgetAppearance>;
    return {
      paletteId:
        parsed.paletteId === 'coastal' ||
        parsed.paletteId === 'sage' ||
        parsed.paletteId === 'clay' ||
        parsed.paletteId === 'twilight'
          ? parsed.paletteId
          : DEFAULT_APPEARANCE.paletteId,
      darkMode: Boolean(parsed.darkMode),
      gridSize:
        parsed.gridSize === '4x2' || parsed.gridSize === '4x1' || parsed.gridSize === '2x2'
          ? parsed.gridSize
          : DEFAULT_APPEARANCE.gridSize,
      layoutStyle:
        parsed.layoutStyle === 'compact' || parsed.layoutStyle === 'expanded'
          ? parsed.layoutStyle
          : DEFAULT_APPEARANCE.layoutStyle,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

function loadInitialReminders(): ReminderSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_REMINDERS);
    if (!raw) return DEFAULT_REMINDERS;
    const parsed = JSON.parse(raw) as Partial<ReminderSettings>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_REMINDERS.enabled,
      intervalMinutes:
        typeof parsed.intervalMinutes === 'number' &&
        parsed.intervalMinutes >= 15 &&
        parsed.intervalMinutes <= 480
          ? Math.round(parsed.intervalMinutes)
          : DEFAULT_REMINDERS.intervalMinutes,
    };
  } catch {
    return DEFAULT_REMINDERS;
  }
}

function loadInitialHistory(): Record<string, DailyHistoryRecord> {
  const seeded = buildSeededHistory();
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    if (!raw) return seeded;
    const parsed = JSON.parse(raw) as Record<string, DailyHistoryRecord>;
    if (!parsed || typeof parsed !== 'object') return seeded;
    return { ...seeded, ...parsed };
  } catch {
    return seeded;
  }
}

export interface WidgetToast {
  id: number;
  message: string;
  canUndo: boolean;
}

export function useHydroPaceState() {
  const [activity, setActivity] = useState<ActivityState>(loadInitialActivity);
  const [goals, setGoals] = useState<DailyGoals>(loadInitialGoals);
  const [appearance, setAppearance] = useState<WidgetAppearance>(loadInitialAppearance);
  const [reminders, setReminders] = useState<ReminderSettings>(loadInitialReminders);
  const [pastHistoryMap, setPastHistoryMap] =
    useState<Record<string, DailyHistoryRecord>>(loadInitialHistory);
  const [toast, setToast] = useState<WidgetToast | null>(null);
  const [activeNotification, setActiveNotification] = useState<SimulatedPushNotification | null>(
    null
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVITY, JSON.stringify(activity));
    } catch {
      // Ignore quota errors in private browsing
    }
  }, [activity]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GOALS, JSON.stringify(goals));
    } catch {
      // Ignore quota errors
    }
  }, [goals]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_APPEARANCE, JSON.stringify(appearance));
    } catch {
      // Ignore quota errors
    }
  }, [appearance]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REMINDERS, JSON.stringify(reminders));
    } catch {
      // Ignore quota errors
    }
  }, [reminders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(pastHistoryMap));
    } catch {
      // Ignore quota errors
    }
  }, [pastHistoryMap]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!activeNotification) return;
    const timer = window.setTimeout(() => {
      setActiveNotification(null);
    }, 7000);
    return () => window.clearTimeout(timer);
  }, [activeNotification]);

  const totalHydrationMl = useMemo(
    () => activity.entries.reduce((sum, entry) => sum + entry.amountMl, 0),
    [activity.entries]
  );

  const todayKey = getTodayDateKey();

  const historyMap = useMemo<Record<string, DailyHistoryRecord>>(
    () => ({
      ...pastHistoryMap,
      [todayKey]: {
        dateKey: todayKey,
        hydrationMl: totalHydrationMl,
        steps: activity.steps,
      },
    }),
    [pastHistoryMap, todayKey, totalHydrationMl, activity.steps]
  );

  const last7Days = useMemo<DailyHistoryRecord[]>(() => {
    const list: DailyHistoryRecord[] = [];
    const today = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = formatDateKey(d);
      list.push(
        historyMap[key] ?? {
          dateKey: key,
          hydrationMl: 0,
          steps: 0,
        }
      );
    }
    return list;
  }, [historyMap]);

  const hydrationRatio = useMemo(
    () => (goals.hydrationGoalMl > 0 ? totalHydrationMl / goals.hydrationGoalMl : 0),
    [totalHydrationMl, goals.hydrationGoalMl]
  );

  const stepRatio = useMemo(
    () => (goals.stepGoal > 0 ? activity.steps / goals.stepGoal : 0),
    [activity.steps, goals.stepGoal]
  );

  const addHydration = useCallback((amountMl: number, source: 'widget' | 'companion' = 'widget') => {
    const cleanAmount = Math.round(Math.max(50, Math.min(5000, amountMl)));
    const newEntry: HydrationEntry = {
      id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      amountMl: cleanAmount,
      timestamp: new Date().toISOString(),
      source,
    };

    setActivity((prev) => ({
      ...prev,
      dateKey: getTodayDateKey(),
      entries: [newEntry, ...prev.entries],
    }));

    setToast({
      id: Date.now(),
      message: `Added +${cleanAmount.toLocaleString()} ml`,
      canUndo: true,
    });
  }, []);

  const undoLastHydration = useCallback(() => {
    setActivity((prev) => {
      if (prev.entries.length === 0) return prev;
      const [removed, ...rest] = prev.entries;
      setToast({
        id: Date.now(),
        message: `Removed ${removed.amountMl.toLocaleString()} ml entry`,
        canUndo: false,
      });
      return {
        ...prev,
        entries: rest,
      };
    });
  }, []);

  const deleteHydrationEntry = useCallback((id: string) => {
    setActivity((prev) => {
      const target = prev.entries.find((e) => e.id === id);
      if (!target) return prev;
      setToast({
        id: Date.now(),
        message: `Removed ${target.amountMl.toLocaleString()} ml entry`,
        canUndo: false,
      });
      return {
        ...prev,
        entries: prev.entries.filter((e) => e.id !== id),
      };
    });
  }, []);

  const setSteps = useCallback((nextSteps: number) => {
    const cleanSteps = Math.round(Math.max(0, Math.min(50000, nextSteps)));
    setActivity((prev) => ({
      ...prev,
      steps: cleanSteps,
    }));
  }, []);

  const addSteps = useCallback((delta: number) => {
    setActivity((prev) => ({
      ...prev,
      steps: Math.max(0, Math.min(50000, prev.steps + delta)),
    }));
  }, []);

  const updateSettings = useCallback(
    (
      nextGoals: DailyGoals,
      nextReminders?: ReminderSettings,
      nextLayoutStyle?: WidgetLayoutStyle
    ) => {
      setGoals({
        hydrationGoalMl: Math.round(Math.max(500, Math.min(8000, nextGoals.hydrationGoalMl))),
        stepGoal: Math.round(Math.max(1000, Math.min(30000, nextGoals.stepGoal))),
        quickAddMl: Math.round(Math.max(100, Math.min(2000, nextGoals.quickAddMl))),
      });
      if (nextReminders) {
        setReminders({
          enabled: nextReminders.enabled,
          intervalMinutes: Math.round(Math.max(15, Math.min(480, nextReminders.intervalMinutes))),
        });
      }
      if (nextLayoutStyle) {
        setAppearance((prev) => ({ ...prev, layoutStyle: nextLayoutStyle }));
      }
      setToast({
        id: Date.now(),
        message:
          nextReminders && nextReminders.enabled
            ? `Saved · Reminders ${formatReminderInterval(nextReminders.intervalMinutes).toLowerCase()}`
            : 'Widget settings updated',
        canUndo: false,
      });
    },
    []
  );

  const triggerTestNotification = useCallback(
    (overrideIntervalMinutes?: number, overrideQuickAddMl?: number, overrideGoalMl?: number) => {
      const intervalMin = overrideIntervalMinutes ?? reminders.intervalMinutes;
      const quickMl = overrideQuickAddMl ?? goals.quickAddMl;
      const goalMl = overrideGoalMl ?? goals.hydrationGoalMl;
      const remaining = Math.max(0, goalMl - totalHydrationMl);

      setActiveNotification({
        id: Date.now(),
        title: `Time for your +${quickMl} ml refill`,
        body:
          remaining > 0
            ? `${totalHydrationMl.toLocaleString()} / ${goalMl.toLocaleString()} ml logged · ${remaining.toLocaleString()} ml to go.`
            : `Daily goal reached (${totalHydrationMl.toLocaleString()} ml) · Stay topped up.`,
        intervalLabel: formatReminderInterval(intervalMin),
      });
    },
    [goals.hydrationGoalMl, goals.quickAddMl, reminders.intervalMinutes, totalHydrationMl]
  );

  const dismissNotification = useCallback(() => setActiveNotification(null), []);

  const resetToday = useCallback(() => {
    setActivity({
      dateKey: getTodayDateKey(),
      steps: 0,
      entries: [],
    });
    setToast({
      id: Date.now(),
      message: 'Today reset to zero',
      canUndo: false,
    });
  }, []);

  const updateHistoryDay = useCallback(
    (dateKey: string, hydrationMl: number, steps: number) => {
      const cleanHydration = Math.round(Math.max(0, Math.min(12000, hydrationMl)));
      const cleanSteps = Math.round(Math.max(0, Math.min(50000, steps)));
      const currentTodayKey = getTodayDateKey();

      if (dateKey === currentTodayKey) {
        setActivity((prev) => ({
          dateKey: currentTodayKey,
          steps: cleanSteps,
          entries:
            cleanHydration > 0
              ? [
                  {
                    id: `entry-history-edit-${Date.now()}`,
                    amountMl: cleanHydration,
                    timestamp: new Date().toISOString(),
                    source: 'companion',
                  },
                ]
              : [],
        }));
      } else {
        setPastHistoryMap((prev) => ({
          ...prev,
          [dateKey]: {
            dateKey,
            hydrationMl: cleanHydration,
            steps: cleanSteps,
          },
        }));
      }

      setToast({
        id: Date.now(),
        message: `Updated log for ${dateKey}`,
        canUndo: false,
      });
    },
    []
  );

  const setPaletteId = useCallback((paletteId: PaletteId) => {
    setAppearance((prev) => ({ ...prev, paletteId }));
  }, []);

  const setDarkMode = useCallback((darkMode: boolean) => {
    setAppearance((prev) => ({ ...prev, darkMode }));
  }, []);

  const setGridSize = useCallback((gridSize: WidgetGridSize) => {
    setAppearance((prev) => ({ ...prev, gridSize }));
  }, []);

  const setLayoutStyle = useCallback((layoutStyle: WidgetLayoutStyle) => {
    setAppearance((prev) => ({ ...prev, layoutStyle }));
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  return {
    activity,
    goals,
    appearance,
    reminders,
    totalHydrationMl,
    hydrationRatio,
    stepRatio,
    todayKey,
    historyMap,
    last7Days,
    toast,
    activeNotification,
    addHydration,
    undoLastHydration,
    deleteHydrationEntry,
    setSteps,
    addSteps,
    updateSettings,
    updateHistoryDay,
    triggerTestNotification,
    dismissNotification,
    resetToday,
    setPaletteId,
    setDarkMode,
    setGridSize,
    setLayoutStyle,
    dismissToast,
  };
}
