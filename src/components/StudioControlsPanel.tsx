import { ArrowRight, Bell, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { PALETTE_LIST } from '../data/palettes';
import { formatReminderInterval } from '../hooks/useHydroPaceState';
import {
  DailyGoals,
  HydrationEntry,
  PaletteId,
  ReminderSettings,
  WidgetGridSize,
  WidgetLayoutStyle,
} from '../types/hydropace';

interface StudioControlsPanelProps {
  paletteId: PaletteId;
  darkMode: boolean;
  gridSize: WidgetGridSize;
  layoutStyle: WidgetLayoutStyle;
  steps: number;
  totalHydrationMl: number;
  goals: DailyGoals;
  reminders: ReminderSettings;
  entries: HydrationEntry[];
  onSelectPalette: (id: PaletteId) => void;
  onToggleDarkMode: (dark: boolean) => void;
  onSelectGridSize: (size: WidgetGridSize) => void;
  onSelectLayoutStyle: (style: WidgetLayoutStyle) => void;
  onSetSteps: (steps: number) => void;
  onAddSteps: (delta: number) => void;
  onOpenSettings: () => void;
  onSendTestNotification: () => void;
  onGoToCompanion: () => void;
}

const GRID_OPTIONS: { id: WidgetGridSize; label: string; detail: string }[] = [
  { id: '4x2', label: '4×2 Standard', detail: 'Full bars & tap' },
  { id: '4x1', label: '4×1 Compact', detail: 'Single row' },
  { id: '2x2', label: '2×2 Square', detail: 'Half-width tile' },
];

export function StudioControlsPanel({
  paletteId,
  darkMode,
  gridSize,
  layoutStyle,
  steps,
  totalHydrationMl,
  goals,
  reminders,
  entries,
  onSelectPalette,
  onToggleDarkMode,
  onSelectGridSize,
  onSelectLayoutStyle,
  onSetSteps,
  onAddSteps,
  onOpenSettings,
  onSendTestNotification,
  onGoToCompanion,
}: StudioControlsPanelProps) {
  const remainingMl = Math.max(0, goals.hydrationGoalMl - totalHydrationMl);
  const tapsRemaining = remainingMl === 0 ? 0 : Math.ceil(remainingMl / Math.max(1, goals.quickAddMl));
  const lastEntry = entries[0];
  const lastTimeLabel = lastEntry
    ? new Date(lastEntry.timestamp).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'No taps yet';

  const sliderMax = Math.max(goals.stepGoal * 1.25, 10000);

  return (
    <div className="rounded-3xl bg-white border border-[#E5E7EB] p-6 sm:p-7 space-y-7">
      {/* Intro & Direct Status Summary */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] leading-snug">
          Material You Home-Screen Widget
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#525C6B]">
          Tap <span className="font-medium text-[#111827] tabular-nums">+{goals.quickAddMl} ml</span> directly on the
          Android widget to log water intake, test undo, or adjust dynamic color themes and launcher grid sizes below.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#525C6B] tabular-nums">
          <span>
            {remainingMl === 0
              ? 'Hydration goal reached'
              : `${remainingMl.toLocaleString()} ml left (${tapsRemaining} ${tapsRemaining === 1 ? 'tap' : 'taps'})`}
          </span>
          <span aria-hidden="true">·</span>
          <span>Last tap: {lastTimeLabel}</span>
          <span aria-hidden="true">·</span>
          <span>
            {reminders.enabled
              ? `Reminders: ${formatReminderInterval(reminders.intervalMinutes)}`
              : 'Reminders off'}
          </span>
        </div>
      </div>

      <hr className="border-[#E5E7EB]" />

      {/* Material You Wallpaper & Dynamic Color */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">Dynamic Color Palette</h2>
            <p className="text-xs text-[#525C6B]">
              Wallpaper-extracted Material 3 tonal tokens
            </p>
          </div>

          <div
            role="group"
            aria-label="Android system theme"
            className="inline-flex items-center rounded-xl bg-[#F3F4F6] p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => onToggleDarkMode(false)}
              className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                !darkMode
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#525C6B] hover:text-[#111827]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleDarkMode(true)}
              className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                darkMode
                  ? 'bg-[#111827] text-white shadow-xs'
                  : 'text-[#525C6B] hover:text-[#111827]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {PALETTE_LIST.map((p) => {
            const active = p.id === paletteId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPalette(p.id)}
                className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#111827] bg-[#F8FAFC]'
                    : 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 overflow-hidden rounded-full border border-black/10"
                >
                  <span className="w-1/2 h-full" style={{ backgroundColor: p.swatchLight }} />
                  <span className="w-1/2 h-full" style={{ backgroundColor: p.swatchDark }} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-[#111827] truncate">
                    {p.name}
                  </span>
                  <span className="block text-[11px] text-[#525C6B] truncate">
                    {p.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <hr className="border-[#E5E7EB]" />

      {/* Widget Launcher Grid Size & Layout Style */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">Launcher Grid &amp; Layout</h2>
            <p className="text-xs text-[#525C6B]">
              Switch cell footprint or toggle linear bars vs circular rings
            </p>
          </div>

          <div
            role="group"
            aria-label="Widget progress indicator style"
            className="inline-flex items-center rounded-xl bg-[#F3F4F6] p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => onSelectLayoutStyle('expanded')}
              className={`h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                layoutStyle === 'expanded'
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#525C6B] hover:text-[#111827]'
              }`}
            >
              Expanded
            </button>
            <button
              type="button"
              onClick={() => onSelectLayoutStyle('compact')}
              className={`h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                layoutStyle === 'compact'
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#525C6B] hover:text-[#111827]'
              }`}
            >
              Compact
            </button>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Android widget grid size"
          className="grid grid-cols-3 gap-2"
        >
          {GRID_OPTIONS.map((option) => {
            const selected = gridSize === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onSelectGridSize(option.id)}
                className={`flex flex-col items-start rounded-2xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#111827] bg-[#111827] text-white'
                    : 'border-[#E5E7EB] bg-white text-[#111827] hover:border-[#CBD5E1]'
                }`}
              >
                <span className="text-xs font-semibold whitespace-nowrap">{option.label}</span>
                <span
                  className={`mt-0.5 text-[11px] truncate w-full ${
                    selected ? 'text-white/75' : 'text-[#525C6B]'
                  }`}
                >
                  {option.detail}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <hr className="border-[#E5E7EB]" />

      {/* Daily Step Goal Simulator */}
      <div className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">Step Count Simulator</h2>
            <p className="text-xs text-[#525C6B]">
              Simulate Health Connect step updates on the widget bar
            </p>
          </div>
          <span className="text-sm font-semibold text-[#111827] tabular-nums whitespace-nowrap">
            {steps.toLocaleString()} / {goals.stepGoal.toLocaleString()}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={sliderMax}
          step={100}
          value={Math.min(steps, sliderMax)}
          onChange={(e) => onSetSteps(Number(e.target.value))}
          aria-label="Simulate today's step count"
          className="studio-slider w-full"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAddSteps(500)}
            className="h-9 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827] tabular-nums whitespace-nowrap hover:bg-[#F9FAFB] active:scale-[0.98] transition-all cursor-pointer"
          >
            +500 steps
          </button>
          <button
            type="button"
            onClick={() => onAddSteps(1500)}
            className="h-9 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827] tabular-nums whitespace-nowrap hover:bg-[#F9FAFB] active:scale-[0.98] transition-all cursor-pointer"
          >
            +1,500 steps
          </button>
          <button
            type="button"
            onClick={() => onSetSteps(goals.stepGoal)}
            className="h-9 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827] whitespace-nowrap hover:bg-[#F9FAFB] active:scale-[0.98] transition-all cursor-pointer"
          >
            Reach goal
          </button>
        </div>
      </div>

      <hr className="border-[#E5E7EB]" />

      {/* Bottom Utility Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] whitespace-nowrap hover:bg-[#F9FAFB] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Goals &amp; Reminders</span>
          </button>

          {reminders.enabled && (
            <button
              type="button"
              onClick={onSendTestNotification}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#374151] whitespace-nowrap hover:bg-[#F9FAFB] transition-colors cursor-pointer"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Preview push</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onGoToCompanion}
          className="inline-flex h-10 items-center gap-1.5 text-xs font-semibold text-[#1E5B94] hover:underline whitespace-nowrap cursor-pointer"
        >
          <span>Open Companion Log</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
