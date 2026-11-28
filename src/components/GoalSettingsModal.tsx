import React, { useEffect, useState } from 'react';
import { Bell, BellOff, CircleGauge, Droplets, RotateCcw, Send, SlidersHorizontal, X } from 'lucide-react';
import {
  DailyGoals,
  MaterialYouTokens,
  ReminderSettings,
  WidgetLayoutStyle,
} from '../types/hydropace';
import { formatReminderInterval } from '../hooks/useHydroPaceState';

interface GoalSettingsModalProps {
  isOpen: boolean;
  goals: DailyGoals;
  reminders: ReminderSettings;
  layoutStyle: WidgetLayoutStyle;
  tokens: MaterialYouTokens;
  totalHydrationMl: number;
  onClose: () => void;
  onSave: (
    nextGoals: DailyGoals,
    nextReminders: ReminderSettings,
    nextLayoutStyle: WidgetLayoutStyle
  ) => void;
  onQuickLogFromPreview: (amountMl: number) => void;
  onSendTestNotification: (
    intervalMinutes: number,
    quickAddMl: number,
    hydrationGoalMl: number
  ) => void;
  onResetToday: () => void;
}

const HYDRATION_PRESETS = [2000, 2400, 3200];
const QUICK_TAP_PRESETS = [500, 800, 1000];
const INTERVAL_PRESETS = [
  { minutes: 45, label: '45m' },
  { minutes: 60, label: '1h' },
  { minutes: 90, label: '1.5h' },
  { minutes: 120, label: '2h' },
];

export function GoalSettingsModal({
  isOpen,
  goals,
  reminders,
  layoutStyle,
  tokens,
  totalHydrationMl,
  onClose,
  onSave,
  onQuickLogFromPreview,
  onSendTestNotification,
  onResetToday,
}: GoalSettingsModalProps) {
  const [hydrationGoal, setHydrationGoal] = useState(String(goals.hydrationGoalMl));
  const [stepGoal, setStepGoal] = useState(String(goals.stepGoal));
  const [quickAdd, setQuickAdd] = useState(String(goals.quickAddMl));
  const [remindersEnabled, setRemindersEnabled] = useState(reminders.enabled);
  const [intervalMinutes, setIntervalMinutes] = useState(String(reminders.intervalMinutes));
  const [layoutDraft, setLayoutDraft] = useState<WidgetLayoutStyle>(layoutStyle);
  const [previewPulse, setPreviewPulse] = useState(false);
  const [previewLogged, setPreviewLogged] = useState(false);
  const [previewSnoozed, setPreviewSnoozed] = useState(false);
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setHydrationGoal(String(goals.hydrationGoalMl));
      setStepGoal(String(goals.stepGoal));
      setQuickAdd(String(goals.quickAddMl));
      setRemindersEnabled(reminders.enabled);
      setIntervalMinutes(String(reminders.intervalMinutes));
      setLayoutDraft(layoutStyle);
      setPreviewPulse(false);
      setPreviewLogged(false);
      setPreviewSnoozed(false);
      setError('');
      setConfirmReset(false);
    }
  }, [isOpen, goals, reminders, layoutStyle]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parsedHydrationGoal = Number.isFinite(Number(hydrationGoal))
    ? Math.max(500, Math.min(8000, Number(hydrationGoal)))
    : goals.hydrationGoalMl;
  const parsedQuickAdd = Number.isFinite(Number(quickAdd))
    ? Math.max(100, Math.min(2000, Number(quickAdd)))
    : goals.quickAddMl;
  const parsedInterval = Number.isFinite(Number(intervalMinutes))
    ? Math.max(15, Math.min(480, Math.round(Number(intervalMinutes))))
    : reminders.intervalMinutes;

  const remainingMl = Math.max(0, parsedHydrationGoal - totalHydrationMl);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const h = Number(hydrationGoal);
    const s = Number(stepGoal);
    const q = Number(quickAdd);
    const interval = Number(intervalMinutes);

    if (!Number.isFinite(h) || h < 500 || h > 8000) {
      setError('Daily hydration goal must be between 500 and 8,000 ml.');
      return;
    }
    if (!Number.isFinite(s) || s < 1000 || s > 30000) {
      setError('Daily step goal must be between 1,000 and 30,000 steps.');
      return;
    }
    if (!Number.isFinite(q) || q < 100 || q > 2000) {
      setError('Quick-tap increment must be between 100 and 2,000 ml.');
      return;
    }
    if (remindersEnabled && (!Number.isFinite(interval) || interval < 15 || interval > 480)) {
      setError('Reminder interval must be between 15 and 480 minutes.');
      return;
    }

    onSave(
      {
        hydrationGoalMl: h,
        stepGoal: s,
        quickAddMl: q,
      },
      {
        enabled: remindersEnabled,
        intervalMinutes: Math.max(15, Math.min(480, Math.round(interval || 90))),
      },
      layoutDraft
    );
    onClose();
  };

  const handleSendToPhone = () => {
    onSendTestNotification(parsedInterval, parsedQuickAdd, parsedHydrationGoal);
    onClose();
  };

  const handlePreviewSnooze = () => {
    setPreviewPulse(true);
    setPreviewSnoozed(true);
    window.setTimeout(() => setPreviewPulse(false), 300);
    window.setTimeout(() => setPreviewSnoozed(false), 2200);
  };

  const handlePreviewQuickLog = () => {
    setPreviewPulse(true);
    onQuickLogFromPreview(parsedQuickAdd);
    setPreviewLogged(true);
    window.setTimeout(() => setPreviewPulse(false), 300);
    window.setTimeout(() => setPreviewLogged(false), 1800);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-settings-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-6 shadow-2xl border border-[#E5E7EB]">
        {/* Mobile grab handle */}
        <div
          aria-hidden="true"
          className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#D1D5DB] sm:hidden"
        />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="goal-settings-title" className="text-lg font-bold text-[#111827]">
              Widget Settings &amp; Reminders
            </h2>
            <p className="mt-0.5 text-xs text-[#525C6B]">
              Tune daily goals, quick-tap bottle size, and scheduled hydration reminders.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close widget settings"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#525C6B] hover:bg-[#F3F4F6] hover:text-[#111827] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Daily Hydration Goal */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="goal-hydration"
                className="text-xs font-semibold text-[#111827]"
              >
                Daily Hydration Goal (ml)
              </label>
              <div className="flex items-center gap-1.5">
                {HYDRATION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setHydrationGoal(String(preset))}
                    className={`rounded-lg px-2 py-1 text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                      Number(hydrationGoal) === preset
                        ? 'bg-[#111827] text-white'
                        : 'bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]'
                    }`}
                  >
                    {preset.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>
            <input
              id="goal-hydration"
              type="number"
              min={500}
              max={8000}
              step={100}
              value={hydrationGoal}
              onChange={(e) => setHydrationGoal(e.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-medium text-[#111827] tabular-nums"
            />
          </div>

          {/* Daily Step Goal & Quick Tap Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="goal-steps" className="block text-xs font-semibold text-[#111827]">
                Daily Step Goal
              </label>
              <input
                id="goal-steps"
                type="number"
                min={1000}
                max={30000}
                step={500}
                value={stepGoal}
                onChange={(e) => setStepGoal(e.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-medium text-[#111827] tabular-nums"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-1">
                <label
                  htmlFor="goal-quick-add"
                  className="text-xs font-semibold text-[#111827] whitespace-nowrap"
                >
                  Quick-Tap (ml)
                </label>
                <div className="flex items-center gap-1">
                  {QUICK_TAP_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuickAdd(String(preset))}
                      className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                        Number(quickAdd) === preset
                          ? 'bg-[#111827] text-white'
                          : 'bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]'
                      }`}
                    >
                      +{preset}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="goal-quick-add"
                type="number"
                min={100}
                max={2000}
                step={50}
                value={quickAdd}
                onChange={(e) => setQuickAdd(e.target.value)}
                className="mt-2 h-11 w-full rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-medium text-[#111827] tabular-nums"
              />
            </div>
          </div>

          <hr className="border-[#E5E7EB]" />

          {/* Widget Layout Style Toggle (Expanded Linear vs Compact Circular) */}
          <div className="space-y-2.5">
            <div>
              <span className="block text-sm font-semibold text-[#111827]">
                Widget Layout Style
              </span>
              <p className="text-xs text-[#525C6B]">
                Choose between linear progress bars and circular progress indicators on the home screen.
              </p>
            </div>

            <div
              role="radiogroup"
              aria-label="Widget layout style"
              className="grid grid-cols-2 gap-2.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={layoutDraft === 'expanded'}
                onClick={() => setLayoutDraft('expanded')}
                className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                  layoutDraft === 'expanded'
                    ? 'border-[#111827] bg-[#111827] text-white'
                    : 'border-[#E5E7EB] bg-white text-[#111827] hover:border-[#CBD5E1]'
                }`}
              >
                <SlidersHorizontal className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold whitespace-nowrap">Expanded</div>
                  <div
                    className={`mt-0.5 text-[11px] leading-snug ${
                      layoutDraft === 'expanded' ? 'text-white/75' : 'text-[#525C6B]'
                    }`}
                  >
                    Linear progress bars
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={layoutDraft === 'compact'}
                onClick={() => setLayoutDraft('compact')}
                className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                  layoutDraft === 'compact'
                    ? 'border-[#111827] bg-[#111827] text-white'
                    : 'border-[#E5E7EB] bg-white text-[#111827] hover:border-[#CBD5E1]'
                }`}
              >
                <CircleGauge className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold whitespace-nowrap">Compact</div>
                  <div
                    className={`mt-0.5 text-[11px] leading-snug ${
                      layoutDraft === 'compact' ? 'text-white/75' : 'text-[#525C6B]'
                    }`}
                  >
                    Circular progress rings
                  </div>
                </div>
              </button>
            </div>
          </div>

          <hr className="border-[#E5E7EB]" />

          {/* Hydration Reminders Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 text-[#374151]">
                  {remindersEnabled ? (
                    <Bell className="h-4 w-4" />
                  ) : (
                    <BellOff className="h-4 w-4 text-[#9CA3AF]" />
                  )}
                </div>
                <div>
                  <label
                    htmlFor="hydration-reminders-toggle"
                    className="block text-sm font-semibold text-[#111827] cursor-pointer"
                  >
                    Hydration Reminders
                  </label>
                  <p className="text-xs text-[#525C6B]">
                    Send periodic Android nudges with an inline +{parsedQuickAdd} ml log action.
                  </p>
                </div>
              </div>

              <button
                id="hydration-reminders-toggle"
                type="button"
                role="switch"
                aria-checked={remindersEnabled}
                onClick={() => setRemindersEnabled((prev) => !prev)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                  remindersEnabled ? 'bg-[#111827]' : 'bg-[#D1D5DB]'
                }`}
              >
                <span className="sr-only">Toggle hydration reminders</span>
                <span
                  aria-hidden="true"
                  className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                    remindersEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Custom Reminder Interval */}
            <div
              className={`space-y-2.5 transition-opacity duration-150 ${
                remindersEnabled ? 'opacity-100' : 'opacity-45 pointer-events-none'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="reminder-interval-input"
                  className="text-xs font-semibold text-[#111827]"
                >
                  Reminder Interval (minutes)
                </label>
                <span className="text-xs font-medium text-[#525C6B] tabular-nums">
                  {formatReminderInterval(parsedInterval)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="reminder-interval-input"
                  type="number"
                  min={15}
                  max={480}
                  step={5}
                  disabled={!remindersEnabled}
                  value={intervalMinutes}
                  onChange={(e) => setIntervalMinutes(e.target.value)}
                  className="h-10 w-24 shrink-0 rounded-xl border border-[#D1D5DB] px-3 text-sm font-medium text-[#111827] tabular-nums"
                />
                <div className="flex flex-1 items-center gap-1.5 overflow-x-auto">
                  {INTERVAL_PRESETS.map((preset) => {
                    const selected = Number(intervalMinutes) === preset.minutes;
                    return (
                      <button
                        key={preset.minutes}
                        type="button"
                        disabled={!remindersEnabled}
                        onClick={() => setIntervalMinutes(String(preset.minutes))}
                        className={`h-10 flex-1 rounded-xl border text-xs font-medium tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#111827] bg-[#111827] text-white'
                            : 'border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Simulated Android Push Notification Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#525C6B]">
                  Simulated Android notification
                </span>
                {remindersEnabled && (
                  <button
                    type="button"
                    onClick={handleSendToPhone}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E5B94] hover:underline whitespace-nowrap cursor-pointer"
                  >
                    <Send className="h-3 w-3" />
                    <span>Test on Pixel screen</span>
                  </button>
                )}
              </div>

              {remindersEnabled ? (
                <div
                  style={{
                    backgroundColor: tokens.surfaceContainer,
                    color: tokens.onSurface,
                    borderColor: tokens.outlineVariant,
                  }}
                  className={`rounded-[22px] border p-3.5 shadow-sm transition-transform duration-200 ${
                    previewPulse ? 'scale-[0.985]' : 'scale-100'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      style={{
                        backgroundColor: tokens.primaryContainer,
                        color: tokens.onPrimaryContainer,
                      }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                    >
                      <Droplets className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div
                        style={{ color: tokens.onSurfaceVariant }}
                        className="flex items-center gap-1.5 text-[11px] font-medium tabular-nums"
                      >
                        <span>HydroPace</span>
                        <span aria-hidden="true">·</span>
                        <span>now</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatReminderInterval(parsedInterval)}</span>
                      </div>

                      <div className="mt-0.5 text-sm font-semibold leading-snug">
                        Time for your +{parsedQuickAdd} ml refill
                      </div>

                      <p
                        style={{ color: tokens.onSurfaceVariant }}
                        className="mt-0.5 text-xs leading-relaxed tabular-nums"
                      >
                        {remainingMl > 0
                          ? `You're at ${totalHydrationMl.toLocaleString()} / ${parsedHydrationGoal.toLocaleString()} ml today. ${remainingMl.toLocaleString()} ml remaining.`
                          : `Daily goal reached (${totalHydrationMl.toLocaleString()} ml). Keep your hydration steady.`}
                      </p>

                      <div className="mt-2.5 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={handlePreviewQuickLog}
                          style={{ color: tokens.primary }}
                          className="text-xs font-semibold hover:underline whitespace-nowrap cursor-pointer"
                        >
                          {previewLogged ? `Logged +${parsedQuickAdd} ml` : `Log +${parsedQuickAdd} ml`}
                        </button>
                        <button
                          type="button"
                          onClick={handlePreviewSnooze}
                          style={{ color: tokens.onSurfaceVariant }}
                          className="text-xs font-medium hover:underline whitespace-nowrap cursor-pointer"
                        >
                          {previewSnoozed ? 'Snoozed for 15 min' : 'Snooze 15m'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#D1D5DB] bg-[#F9FAFB] px-4 py-3 text-xs text-[#525C6B]">
                  Hydration reminders are paused. Turn on the toggle above to schedule periodic nudges and preview the Android push notification.
                </div>
              )}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E5E7EB]">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex h-10 items-center gap-1.5 text-xs font-medium text-[#DC2626] hover:underline whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset today</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onResetToday();
                  onClose();
                }}
                className="inline-flex h-10 items-center rounded-xl bg-[#DC2626] px-3.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                Confirm reset
              </button>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-xl border border-[#E5E7EB] px-4 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#111827] px-5 text-xs font-semibold text-white hover:bg-[#1F2937] transition-colors cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
