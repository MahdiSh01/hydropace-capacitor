import { useMemo, useState } from 'react';
import { Check, Clock, Droplets } from 'lucide-react';
import {
  DailyGoals,
  HydrationEntry,
  MaterialYouTokens,
} from '../types/hydropace';

type ActivityLevel = 'light' | 'moderate' | 'high';

interface ForecastSlot {
  id: string;
  timeLabel: string;
  amountMl: number;
  projectedTotalMl: number;
  note: string;
  isNext: boolean;
}

interface SmartForecastSectionProps {
  tokens: MaterialYouTokens;
  totalHydrationMl: number;
  steps: number;
  goals: DailyGoals;
  entries: HydrationEntry[];
  onLogSuggested: (amountMl: number) => void;
}

const CUTOFF_OPTIONS = [
  { hour: 20, label: '8 PM' },
  { hour: 21, label: '9 PM' },
  { hour: 22, label: '10 PM' },
];

function formatTimeShort(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function roundToNearestFiveMinutes(date: Date): Date {
  const ms = 5 * 60 * 1000;
  return new Date(Math.ceil(date.getTime() / ms) * ms);
}

function deriveActivityFromSteps(steps: number, stepGoal: number): ActivityLevel {
  const ratio = steps / Math.max(1, stepGoal);
  if (ratio >= 0.85) return 'high';
  if (ratio >= 0.35) return 'moderate';
  return 'light';
}

export function SmartForecastSection({
  tokens,
  totalHydrationMl,
  steps,
  goals,
  entries,
  onLogSuggested,
}: SmartForecastSectionProps) {
  const inferredActivity = deriveActivityFromSteps(steps, goals.stepGoal);
  const [activityOverride, setActivityOverride] = useState<ActivityLevel | null>(null);
  const [cutoffHour, setCutoffHour] = useState<number>(21);

  const activeLevel: ActivityLevel = activityOverride ?? inferredActivity;

  const forecast = useMemo(() => {
    const now = new Date();
    const activityBonusMl = activeLevel === 'high' ? 300 : activeLevel === 'moderate' ? 100 : 0;
    const effectiveGoalMl = goals.hydrationGoalMl;
    const remainingMl = Math.max(0, effectiveGoalMl - totalHydrationMl);

    if (remainingMl === 0) {
      return {
        remainingMl: 0,
        activityBonusMl,
        slots: [] as ForecastSlot[],
        paceSummary: 'Daily hydration target complete',
        finishTimeLabel: 'Goal reached',
      };
    }

    // Respect a gentle cooldown if user logged water very recently
    const latestEntry = entries[0];
    const earliestStart = new Date(now);
    if (latestEntry) {
      const minutesSinceLast = (now.getTime() - new Date(latestEntry.timestamp).getTime()) / 60000;
      if (minutesSinceLast >= 0 && minutesSinceLast < 25) {
        earliestStart.setMinutes(earliestStart.getMinutes() + Math.ceil(25 - minutesSinceLast));
      } else {
        earliestStart.setMinutes(earliestStart.getMinutes() + 10);
      }
    } else {
      earliestStart.setMinutes(earliestStart.getMinutes() + 5);
    }

    const cutoffDate = new Date(now);
    cutoffDate.setHours(cutoffHour, 0, 0, 0);

    // Determine refill chunk sizes grounded in user's quickAddMl (e.g., 800 ml)
    // High activity uses slightly more frequent smaller-to-medium intervals; light uses full bottle cadence
    const preferredChunk =
      activeLevel === 'high'
        ? Math.min(goals.quickAddMl, Math.max(400, Math.round(goals.quickAddMl * 0.75 / 50) * 50))
        : goals.quickAddMl;

    const rawCount = Math.max(1, Math.min(5, Math.ceil(remainingMl / Math.max(200, preferredChunk))));

    // Build chunk amounts that sum cleanly to remainingMl
    const amounts: number[] = [];
    let left = remainingMl;
    for (let i = 0; i < rawCount; i++) {
      if (i === rawCount - 1) {
        amounts.push(left);
      } else if (left > goals.quickAddMl && activeLevel === 'light') {
        amounts.push(goals.quickAddMl);
        left -= goals.quickAddMl;
      } else {
        const portion = Math.max(150, Math.round(left / (rawCount - i) / 50) * 50);
        const clamped = Math.min(left - 100 * (rawCount - i - 1), portion);
        amounts.push(clamped);
        left -= clamped;
      }
    }

    // If we're already past the evening wind-down cutoff, suggest a single gentle sip now
    const availableMinutes = (cutoffDate.getTime() - earliestStart.getTime()) / 60000;
    const slots: ForecastSlot[] = [];
    let runningTotal = totalHydrationMl;

    if (availableMinutes <= 20) {
      const gentleAmount = Math.min(remainingMl, 400);
      const slotTime = roundToNearestFiveMinutes(new Date(now.getTime() + 5 * 60000));
      runningTotal += gentleAmount;
      slots.push({
        id: 'late-sip',
        timeLabel: formatTimeShort(slotTime),
        amountMl: gentleAmount,
        projectedTotalMl: runningTotal,
        note: 'Light evening top-up before wind-down',
        isNext: true,
      });

      return {
        remainingMl,
        activityBonusMl,
        slots,
        paceSummary: `Past ${cutoffHour > 12 ? `${cutoffHour - 12} PM` : `${cutoffHour} AM`} cutoff · keeping evening intake light`,
        finishTimeLabel: formatTimeShort(slotTime),
      };
    }

    // Front-load slightly when activity level is high so hydration happens earlier in the active window
    const compressionFactor = activeLevel === 'high' ? 0.78 : activeLevel === 'moderate' ? 0.88 : 0.96;
    const usableSpanMinutes = availableMinutes * compressionFactor;

    amounts.forEach((amountMl, idx) => {
      const fraction = amounts.length === 1 ? 0 : idx / (amounts.length - 1);
      const scheduled = roundToNearestFiveMinutes(
        new Date(earliestStart.getTime() + fraction * usableSpanMinutes * 60000)
      );
      runningTotal += amountMl;

      let note = 'Steady afternoon hydration pace';
      if (idx === 0) {
        note =
          activeLevel === 'high'
            ? 'Front-loaded recovery for active step pace'
            : activeLevel === 'moderate'
            ? 'Next scheduled refill to stay on pace'
            : 'Next comfortable refill window';
      } else if (idx === amounts.length - 1) {
        note = 'Final refill before evening wind-down';
      } else {
        note =
          activeLevel === 'high'
            ? 'Sustained active-day fluid replenishment'
            : 'Mid-window hydration check-in';
      }

      slots.push({
        id: `slot-${idx}-${amountMl}`,
        timeLabel: formatTimeShort(scheduled),
        amountMl,
        projectedTotalMl: runningTotal,
        note,
        isNext: idx === 0,
      });
    });

    const intervalMinutes =
      slots.length > 1 ? Math.round(usableSpanMinutes / (slots.length - 1)) : 0;
    const paceSummary =
      slots.length === 1
        ? `1 refill of ${slots[0].amountMl.toLocaleString()} ml finishes today's goal`
        : `${slots.length} refills spaced ~${intervalMinutes} min apart`;

    return {
      remainingMl,
      activityBonusMl,
      slots,
      paceSummary,
      finishTimeLabel: slots[slots.length - 1]?.timeLabel ?? '',
    };
  }, [
    activeLevel,
    cutoffHour,
    entries,
    goals.hydrationGoalMl,
    goals.quickAddMl,
    totalHydrationMl,
  ]);

  const activityLabelMap: Record<ActivityLevel, string> = {
    light: 'Light',
    moderate: 'Moderate',
    high: 'High',
  };

  return (
    <section
      aria-label="Smart hydration forecast"
      className="rounded-3xl border border-[#E5E7EB] bg-white p-6 space-y-5"
    >
      {/* Header Row with Activity Level & Cutoff Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between pb-5 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-lg font-bold text-[#111827]">Smart Forecast</h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#525C6B] tabular-nums">
            <span>{forecast.paceSummary}</span>
            <span aria-hidden="true">·</span>
            <span>
              Activity: {activityLabelMap[activeLevel]}
              {activityOverride === null ? ' (from steps)' : ''}
            </span>
            {forecast.remainingMl > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>Target finish by {forecast.finishTimeLabel}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Activity Level Switch */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#525C6B]">Activity</span>
            <div
              role="group"
              aria-label="Daily activity level"
              className="inline-flex items-center rounded-xl bg-[#F3F4F6] p-1"
            >
              {(['light', 'moderate', 'high'] as const).map((level) => {
                const selected = activeLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setActivityOverride(level)}
                    className={`h-8 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      selected
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#525C6B] hover:text-[#111827]'
                    }`}
                  >
                    {activityLabelMap[level]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Wind-down Cutoff Switch */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#525C6B]">Cutoff</span>
            <div
              role="group"
              aria-label="Evening hydration cutoff"
              className="inline-flex items-center rounded-xl bg-[#F3F4F6] p-1"
            >
              {CUTOFF_OPTIONS.map((option) => (
                <button
                  key={option.hour}
                  type="button"
                  onClick={() => setCutoffHour(option.hour)}
                  className={`h-8 rounded-lg px-2.5 text-xs font-medium tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                    cutoffHour === option.hour
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#525C6B] hover:text-[#111827]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Forecast Schedule or Goal Reached State */}
      {forecast.remainingMl === 0 ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] p-4">
          <div className="flex items-start gap-3">
            <div
              style={{
                backgroundColor: tokens.primaryContainer,
                color: tokens.onPrimaryContainer,
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            >
              <Check className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-[#111827]">
                You&apos;re ahead of today&apos;s hydration goal
              </div>
              <p className="mt-0.5 text-xs text-[#525C6B] tabular-nums">
                {activeLevel === 'high'
                  ? `With a high step count (${steps.toLocaleString()} steps), consider an optional +${forecast.activityBonusMl} ml recovery sip after activity.`
                  : 'No additional scheduled refills required today—sip comfortably to thirst.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLogSuggested(250)}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 self-start sm:self-auto rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] tabular-nums whitespace-nowrap hover:bg-[#F9FAFB] cursor-pointer"
          >
            <Droplets className="h-3.5 w-3.5" />
            <span>Log optional +250 ml</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {forecast.slots.map((slot) => (
              <div
                key={slot.id}
                style={
                  slot.isNext
                    ? {
                        backgroundColor: tokens.surfaceContainer,
                        borderColor: tokens.outlineVariant,
                        color: tokens.onSurface,
                      }
                    : undefined
                }
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                  slot.isNext ? '' : 'border-[#E5E7EB] bg-white text-[#111827]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold tabular-nums font-[var(--font-display)]">
                      <Clock
                        className="h-3.5 w-3.5"
                        style={slot.isNext ? { color: tokens.onSurfaceVariant } : undefined}
                      />
                      <span>{slot.timeLabel}</span>
                    </span>
                    <span className="text-xs font-semibold tabular-nums">
                      +{slot.amountMl.toLocaleString()} ml
                    </span>
                  </div>

                  <p
                    style={slot.isNext ? { color: tokens.onSurfaceVariant } : undefined}
                    className={`mt-1.5 text-xs leading-relaxed ${
                      slot.isNext ? '' : 'text-[#525C6B]'
                    }`}
                  >
                    {slot.note}
                  </p>
                </div>

                <div
                  style={slot.isNext ? { borderColor: tokens.outlineVariant } : undefined}
                  className={`flex items-center justify-between gap-2 pt-2 border-t text-xs tabular-nums ${
                    slot.isNext ? '' : 'border-[#F1F5F9]'
                  }`}
                >
                  <span
                    style={slot.isNext ? { color: tokens.onSurfaceVariant } : undefined}
                    className={slot.isNext ? '' : 'text-[#525C6B]'}
                  >
                    Reaches {slot.projectedTotalMl.toLocaleString()} ml
                  </span>

                  {slot.isNext && (
                    <button
                      type="button"
                      onClick={() => onLogSuggested(slot.amountMl)}
                      style={{ color: tokens.primary }}
                      className="font-semibold hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Log now
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {activeLevel === 'high' && (
            <p className="text-xs text-[#525C6B] tabular-nums">
              High activity detected ({steps.toLocaleString()} steps): refills are front-loaded earlier in your window, and you may want an extra +{forecast.activityBonusMl} ml reserve after prolonged movement.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
