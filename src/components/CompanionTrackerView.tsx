import React, { useState } from 'react';
import {
  Check,
  Droplets,
  Footprints,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { DailyGoals, HydrationEntry, MaterialYouTokens } from '../types/hydropace';
import { DailyMotivationCard } from './DailyMotivationCard';
import { SmartForecastSection } from './SmartForecastSection';

interface CompanionTrackerViewProps {
  tokens: MaterialYouTokens;
  totalHydrationMl: number;
  steps: number;
  goals: DailyGoals;
  entries: HydrationEntry[];
  onAddHydration: (amountMl: number, source: 'widget' | 'companion') => void;
  onUndoLast: () => void;
  onDeleteEntry: (id: string) => void;
  onSetSteps: (steps: number) => void;
  onAddSteps: (delta: number) => void;
  onOpenSettings: () => void;
}

function formatEntryTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function CompanionTrackerView({
  tokens,
  totalHydrationMl,
  steps,
  goals,
  entries,
  onAddHydration,
  onUndoLast,
  onDeleteEntry,
  onSetSteps,
  onAddSteps,
  onOpenSettings,
}: CompanionTrackerViewProps) {
  const [customMl, setCustomMl] = useState('350');
  const [customError, setCustomError] = useState('');
  const [stepInput, setStepInput] = useState(String(steps));

  const waterProgress = Math.min(1, Math.max(0, totalHydrationMl / Math.max(1, goals.hydrationGoalMl)));
  const waterPercent = Math.round((totalHydrationMl / Math.max(1, goals.hydrationGoalMl)) * 100);
  const waterMet = totalHydrationMl >= goals.hydrationGoalMl;

  const stepProgress = Math.min(1, Math.max(0, steps / Math.max(1, goals.stepGoal)));
  const stepPercent = Math.round((steps / Math.max(1, goals.stepGoal)) * 100);
  const stepsMet = steps >= goals.stepGoal;

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customMl);
    if (!Number.isFinite(parsed) || parsed < 50 || parsed > 3000) {
      setCustomError('Enter an amount between 50 and 3,000 ml.');
      return;
    }
    setCustomError('');
    onAddHydration(parsed, 'companion');
  };

  const handleStepSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(stepInput);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 50000) return;
    onSetSteps(parsed);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Companion Daily Tracker
          </h1>
          <p className="mt-1.5 text-sm text-[#525C6B]">
            Every log or step adjustment stays synchronized live with your Android home-screen widget.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="inline-flex h-10 items-center gap-2 self-start sm:self-auto rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] whitespace-nowrap hover:bg-[#F9FAFB] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Configure Goals</span>
        </button>
      </div>

      {/* Top Two-Column Daily Summary */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Hydration Summary Card */}
        <section className="rounded-3xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#525C6B]">
              <span className="font-medium text-[#111827]">Hydration progress</span>
              <span className="tabular-nums">
                {waterMet ? 'Goal reached' : `${waterPercent}% of daily goal`}
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-[#111827] tabular-nums font-[var(--font-display)]">
                {totalHydrationMl.toLocaleString()}
              </span>
              <span className="text-sm text-[#525C6B] tabular-nums">
                / {goals.hydrationGoalMl.toLocaleString()} ml
              </span>
            </div>

            <div
              className="mt-4 h-2.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: tokens.waterTrack }}
            >
              <div
                className="h-full w-full origin-left rounded-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  backgroundColor: tokens.waterFill,
                  transform: `scaleX(${waterProgress})`,
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAddHydration(goals.quickAddMl, 'companion')}
              style={{ backgroundColor: tokens.primary, color: tokens.onPrimary }}
              className="inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-xs font-semibold tabular-nums whitespace-nowrap transition-transform duration-150 hover:opacity-95 active:scale-[0.97] cursor-pointer"
            >
              <Droplets className="h-3.5 w-3.5" />
              <span>+{goals.quickAddMl} ml</span>
            </button>
            <button
              type="button"
              onClick={() => onAddHydration(250, 'companion')}
              className="inline-flex h-11 items-center rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-medium text-[#111827] tabular-nums whitespace-nowrap hover:bg-[#F9FAFB] active:scale-[0.97] transition-all cursor-pointer"
            >
              +250 ml
            </button>
            <button
              type="button"
              onClick={() => onAddHydration(500, 'companion')}
              className="inline-flex h-11 items-center rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-medium text-[#111827] tabular-nums whitespace-nowrap hover:bg-[#F9FAFB] active:scale-[0.97] transition-all cursor-pointer"
            >
              +500 ml
            </button>
          </div>
        </section>

        {/* Daily Steps Summary Card */}
        <section className="rounded-3xl border border-[#E5E7EB] bg-white p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between gap-2 text-xs text-[#525C6B]">
              <span className="font-medium text-[#111827]">Daily step goal</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                {stepsMet && <Check className="h-3.5 w-3.5 text-[#16A34A]" />}
                <span>{stepsMet ? 'Goal reached' : `${stepPercent}% of daily goal`}</span>
              </span>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-[#111827] tabular-nums font-[var(--font-display)]">
                {steps.toLocaleString()}
              </span>
              <span className="text-sm text-[#525C6B] tabular-nums">
                / {goals.stepGoal.toLocaleString()} steps
              </span>
            </div>

            <div
              className="mt-4 h-2.5 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: tokens.stepTrack }}
            >
              <div
                className="h-full w-full origin-left rounded-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  backgroundColor: tokens.stepFill,
                  transform: `scaleX(${stepProgress})`,
                }}
              />
            </div>
          </div>

          <form onSubmit={handleStepSubmit} className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onAddSteps(500);
                setStepInput(String(Math.min(50000, steps + 500)));
              }}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-medium text-[#111827] tabular-nums whitespace-nowrap hover:bg-[#F9FAFB] active:scale-[0.97] transition-all cursor-pointer"
            >
              <Footprints className="h-3.5 w-3.5" />
              <span>+500</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onAddSteps(1500);
                setStepInput(String(Math.min(50000, steps + 1500)));
              }}
              className="inline-flex h-11 items-center rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-medium text-[#111827] tabular-nums whitespace-nowrap hover:bg-[#F9FAFB] active:scale-[0.97] transition-all cursor-pointer"
            >
              +1,500
            </button>

            <div className="flex items-center gap-1.5 ml-auto">
              <input
                type="number"
                min={0}
                max={50000}
                value={stepInput}
                onChange={(e) => setStepInput(e.target.value)}
                aria-label="Set exact daily steps"
                className="h-11 w-24 rounded-xl border border-[#E5E7EB] px-3 text-xs font-medium text-[#111827] tabular-nums"
              />
              <button
                type="submit"
                className="h-11 rounded-xl bg-[#111827] px-3.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#1F2937] transition-colors cursor-pointer"
              >
                Set steps
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Daily Motivation Health Tip / Quote Card */}
      <DailyMotivationCard tokens={tokens} />

      {/* Smart Hydration Forecast based on activity & remaining goal */}
      <SmartForecastSection
        tokens={tokens}
        totalHydrationMl={totalHydrationMl}
        steps={steps}
        goals={goals}
        entries={entries}
        onLogSuggested={(ml) => onAddHydration(ml, 'companion')}
      />

      {/* Bottom Split: Custom Intake Form + Today's Hydration Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Custom Amount Form */}
        <section className="lg:col-span-4 rounded-3xl border border-[#E5E7EB] bg-white p-6">
          <h2 className="text-base font-semibold text-[#111827]">Log Custom Intake</h2>
          <p className="mt-1 text-xs text-[#525C6B]">
            Add a glass, mug, or bottle size outside your +{goals.quickAddMl} ml widget shortcut.
          </p>

          <form onSubmit={handleCustomSubmit} className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="custom-ml-input"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                Volume (ml)
              </label>
              <input
                id="custom-ml-input"
                type="number"
                min={50}
                max={3000}
                step={10}
                value={customMl}
                onChange={(e) => {
                  setCustomMl(e.target.value);
                  if (customError) setCustomError('');
                }}
                className="h-11 w-full rounded-xl border border-[#D1D5DB] px-3.5 text-sm font-medium text-[#111827] tabular-nums"
              />
              {customError && (
                <p className="mt-1.5 text-xs text-[#DC2626]">{customError}</p>
              )}
            </div>

            <button
              type="submit"
              className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#111827] px-4 text-xs font-semibold text-white hover:bg-[#1F2937] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add to Today&apos;s Log</span>
            </button>
          </form>
        </section>

        {/* Today's Timeline */}
        <section className="lg:col-span-8 rounded-3xl border border-[#E5E7EB] bg-white p-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
            <div>
              <h2 className="text-base font-semibold text-[#111827]">Today&apos;s Hydration Timeline</h2>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-[#525C6B] tabular-nums">
                <span>{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</span>
                <span aria-hidden="true">·</span>
                <span>{totalHydrationMl.toLocaleString()} ml total</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onUndoLast}
              disabled={entries.length === 0}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#111827] whitespace-nowrap hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Undo last</span>
            </button>
          </div>

          {entries.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-[#111827]">No hydration logged today</p>
              <p className="mt-1 text-xs text-[#525C6B] max-w-sm mx-auto">
                Tap the +{goals.quickAddMl} ml button on the Android widget or log your first refill below.
              </p>
              <button
                type="button"
                onClick={() => onAddHydration(goals.quickAddMl, 'companion')}
                style={{ backgroundColor: tokens.primary, color: tokens.onPrimary }}
                className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-xs font-semibold tabular-nums cursor-pointer"
              >
                <Droplets className="h-3.5 w-3.5" />
                <span>Log first +{goals.quickAddMl} ml</span>
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F1F5F9]">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: tokens.primaryContainer,
                        color: tokens.onPrimaryContainer,
                      }}
                    >
                      <Droplets className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#111827] tabular-nums">
                        +{entry.amountMl.toLocaleString()} ml
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#525C6B] tabular-nums">
                        <span>{formatEntryTime(entry.timestamp)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {entry.source === 'widget' ? 'Android home widget' : 'Companion tracker'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label={`Remove ${entry.amountMl} ml entry`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#6B7280] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
