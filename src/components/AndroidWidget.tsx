import React, { useState } from 'react';
import { Check, Droplets, Footprints, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  DailyGoals,
  MaterialYouTokens,
  WidgetGridSize,
  WidgetLayoutStyle,
} from '../types/hydropace';

interface AndroidWidgetProps {
  tokens: MaterialYouTokens;
  gridSize: WidgetGridSize;
  layoutStyle: WidgetLayoutStyle;
  totalHydrationMl: number;
  steps: number;
  goals: DailyGoals;
  canUndo: boolean;
  onQuickAdd: () => void;
  onUndo: () => void;
  onOpenSettings: () => void;
}

interface CircularRingProps {
  progress: number;
  size: number;
  strokeWidth: number;
  trackColor: string;
  fillColor: string;
  ariaLabel: string;
  children?: React.ReactNode;
}

function CircularRing({
  progress,
  size,
  strokeWidth,
  trackColor,
  fillColor,
  ariaLabel,
  children,
}: CircularRingProps) {
  const clamped = Math.min(1, Math.max(0, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={fillColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition: 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </svg>
      {children && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {children}
        </div>
      )}
    </div>
  );
}

export function AndroidWidget({
  tokens,
  gridSize,
  layoutStyle,
  totalHydrationMl,
  steps,
  goals,
  canUndo,
  onQuickAdd,
  onUndo,
  onOpenSettings,
}: AndroidWidgetProps) {
  const [pulseCount, setPulseCount] = useState(0);

  const waterProgress = Math.min(1, Math.max(0, totalHydrationMl / Math.max(1, goals.hydrationGoalMl)));
  const waterPercent = Math.round((totalHydrationMl / Math.max(1, goals.hydrationGoalMl)) * 100);
  const waterGoalMet = totalHydrationMl >= goals.hydrationGoalMl;

  const stepProgress = Math.min(1, Math.max(0, steps / Math.max(1, goals.stepGoal)));
  const stepPercent = Math.round((steps / Math.max(1, goals.stepGoal)) * 100);
  const stepGoalMet = steps >= goals.stepGoal;

  const handleQuickTap = () => {
    setPulseCount((c) => c + 1);
    onQuickAdd();
  };

  const cssVars = {
    '--m3-surface': tokens.surfaceContainer,
    '--m3-surface-high': tokens.surfaceContainerHigh,
    '--m3-on-surface': tokens.onSurface,
    '--m3-on-surface-var': tokens.onSurfaceVariant,
    '--m3-primary': tokens.primary,
    '--m3-on-primary': tokens.onPrimary,
    '--m3-primary-container': tokens.primaryContainer,
    '--m3-on-primary-container': tokens.onPrimaryContainer,
    '--m3-secondary-container': tokens.secondaryContainer,
    '--m3-on-secondary-container': tokens.onSecondaryContainer,
    '--m3-water-track': tokens.waterTrack,
    '--m3-water-fill': tokens.waterFill,
    '--m3-step-track': tokens.stepTrack,
    '--m3-step-fill': tokens.stepFill,
    '--m3-outline': tokens.outlineVariant,
  } as React.CSSProperties;

  // =========================================================================
  // 4x1 COMPACT BAR GRID
  // =========================================================================
  if (gridSize === '4x1') {
    if (layoutStyle === 'compact') {
      return (
        <div
          style={cssVars}
          role="region"
          aria-label="HydroPace 4 by 1 circular Android widget"
          className="w-full rounded-[24px] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-3.5 py-2.5 shadow-[0_6px_22px_rgba(15,23,42,0.14)] transition-colors duration-200"
        >
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center gap-2">
                <CircularRing
                  progress={waterProgress}
                  size={40}
                  strokeWidth={4}
                  trackColor={tokens.waterTrack}
                  fillColor={tokens.waterFill}
                  ariaLabel={`Hydration ${waterPercent}%`}
                >
                  <Droplets className="h-3.5 w-3.5 text-[var(--m3-water-fill)]" />
                </CircularRing>
                <div className="leading-tight">
                  <div className="text-xs font-bold tabular-nums">
                    {totalHydrationMl.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-[var(--m3-on-surface-var)] tabular-nums">
                    {waterPercent}% ml
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <CircularRing
                  progress={stepProgress}
                  size={40}
                  strokeWidth={4}
                  trackColor={tokens.stepTrack}
                  fillColor={tokens.stepFill}
                  ariaLabel={`Daily steps ${stepPercent}%`}
                >
                  <Footprints className="h-3.5 w-3.5 text-[var(--m3-step-fill)]" />
                </CircularRing>
                <div className="leading-tight hidden min-[340px]:block">
                  <div className="text-xs font-bold tabular-nums">
                    {steps >= 1000 ? `${(steps / 1000).toFixed(1)}k` : steps}
                  </div>
                  <div className="text-[10px] text-[var(--m3-on-surface-var)] tabular-nums">
                    {stepPercent}%
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                aria-label="Undo last hydration entry"
                title="Undo last intake"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleQuickTap}
                aria-label={`Add ${goals.quickAddMl} milliliters`}
                className="flex h-9 items-center gap-1 rounded-full bg-[var(--m3-primary)] px-3 text-xs font-semibold text-[var(--m3-on-primary)] tabular-nums whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-95 cursor-pointer"
              >
                <Droplets className="h-3.5 w-3.5" />
                <span>+{goals.quickAddMl}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        style={cssVars}
        role="region"
        aria-label="HydroPace 4 by 1 Android widget"
        className="w-full rounded-[24px] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-3.5 py-3 shadow-[0_6px_22px_rgba(15,23,42,0.14)] transition-colors duration-200"
      >
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-semibold tabular-nums truncate">
                {totalHydrationMl.toLocaleString()} / {goals.hydrationGoalMl.toLocaleString()} ml
              </span>
              <span className="text-[11px] text-[var(--m3-on-surface-var)] tabular-nums shrink-0">
                {steps.toLocaleString()} steps
              </span>
            </div>

            <div className="space-y-1.5">
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--m3-water-track)]"
                aria-label={`Hydration ${waterPercent}%`}
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-[var(--m3-water-fill)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: `scaleX(${waterProgress})` }}
                />
              </div>
              <div
                className="h-1 w-full overflow-hidden rounded-full bg-[var(--m3-step-track)]"
                aria-label={`Daily steps ${stepPercent}%`}
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-[var(--m3-step-fill)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: `scaleX(${stepProgress})` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo last hydration entry"
              title="Undo last intake"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleQuickTap}
              aria-label={`Add ${goals.quickAddMl} milliliters`}
              className="flex h-10 items-center gap-1.5 rounded-full bg-[var(--m3-primary)] px-3.5 text-xs font-semibold text-[var(--m3-on-primary)] tabular-nums whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-95 cursor-pointer"
            >
              <Droplets className="h-3.5 w-3.5" />
              <span>+{goals.quickAddMl} ml</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2x2 SQUARE TILE GRID
  // =========================================================================
  if (gridSize === '2x2') {
    if (layoutStyle === 'compact') {
      return (
        <div className="flex justify-start">
          <div
            style={cssVars}
            role="region"
            aria-label="HydroPace 2 by 2 circular Android widget"
            className="w-[178px] rounded-[28px] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] p-3.5 shadow-[0_8px_26px_rgba(15,23,42,0.16)] transition-colors duration-200 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-semibold text-[var(--m3-on-surface-var)]">
                Today
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  aria-label="Undo last hydration entry"
                  title="Undo"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  aria-label="Open widget goal settings"
                  title="Goal settings"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 active:scale-95 cursor-pointer"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <CircularRing
                progress={waterProgress}
                size={76}
                strokeWidth={7}
                trackColor={tokens.waterTrack}
                fillColor={tokens.waterFill}
                ariaLabel={`Hydration ${waterPercent}%`}
              >
                <span className="text-sm font-bold leading-none tabular-nums font-[var(--font-display)]">
                  {waterPercent}%
                </span>
                <span className="mt-0.5 text-[9px] font-medium text-[var(--m3-on-surface-var)] tabular-nums">
                  {totalHydrationMl} ml
                </span>
              </CircularRing>

              <div className="flex flex-col items-center gap-1">
                <CircularRing
                  progress={stepProgress}
                  size={54}
                  strokeWidth={5.5}
                  trackColor={tokens.stepTrack}
                  fillColor={tokens.stepFill}
                  ariaLabel={`Steps ${stepPercent}%`}
                >
                  <Footprints className="h-3.5 w-3.5 text-[var(--m3-step-fill)]" />
                </CircularRing>
                <span className="text-[10px] font-medium text-[var(--m3-on-surface-var)] tabular-nums">
                  {steps >= 1000 ? `${(steps / 1000).toFixed(1)}k` : steps}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleQuickTap}
              aria-label={`Add ${goals.quickAddMl} milliliters`}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--m3-primary)] text-xs font-semibold text-[var(--m3-on-primary)] tabular-nums whitespace-nowrap transition-transform duration-150 active:scale-[0.97] cursor-pointer"
            >
              <Droplets className="h-3.5 w-3.5" />
              <span>+{goals.quickAddMl} ml</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="flex justify-start">
        <div
          style={cssVars}
          role="region"
          aria-label="HydroPace 2 by 2 Android widget"
          className="w-[178px] rounded-[28px] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] p-3.5 shadow-[0_8px_26px_rgba(15,23,42,0.16)] transition-colors duration-200 flex flex-col justify-between gap-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-[var(--m3-on-surface-var)]">Hydration</div>
              <div className="mt-0.5 text-xl font-bold leading-tight tracking-tight tabular-nums font-[var(--font-display)]">
                {totalHydrationMl.toLocaleString()}
                <span className="ml-0.5 text-xs font-medium text-[var(--m3-on-surface-var)]">ml</span>
              </div>
              <div className="text-[11px] text-[var(--m3-on-surface-var)] tabular-nums">
                {waterGoalMet ? 'Goal reached' : `of ${goals.hydrationGoalMl.toLocaleString()} ml`}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                aria-label="Undo last hydration entry"
                title="Undo"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Open widget goal settings"
                title="Goal settings"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 active:scale-95 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-[var(--m3-water-track)]"
              aria-label={`Hydration ${waterPercent}%`}
            >
              <div
                className="h-full w-full origin-left rounded-full bg-[var(--m3-water-fill)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ transform: `scaleX(${waterProgress})` }}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[var(--m3-on-surface-var)] tabular-nums">
                <span className="flex items-center gap-1">
                  <Footprints className="h-3 w-3" />
                  <span>{steps.toLocaleString()}</span>
                </span>
                <span>{stepPercent}%</span>
              </div>
              <div
                className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--m3-step-track)]"
                aria-label={`Steps ${stepPercent}%`}
              >
                <div
                  className="h-full w-full origin-left rounded-full bg-[var(--m3-step-fill)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: `scaleX(${stepProgress})` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleQuickTap}
            aria-label={`Add ${goals.quickAddMl} milliliters`}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--m3-primary)] text-xs font-semibold text-[var(--m3-on-primary)] tabular-nums whitespace-nowrap transition-transform duration-150 active:scale-[0.97] cursor-pointer"
          >
            <Droplets className="h-3.5 w-3.5" />
            <span>+{goals.quickAddMl} ml</span>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4x2 STANDARD GRID — COMPACT (CIRCULAR PROGRESS INDICATORS)
  // =========================================================================
  if (layoutStyle === 'compact') {
    return (
      <div
        style={cssVars}
        role="region"
        aria-label="HydroPace 4 by 2 circular Android widget"
        className="w-full rounded-[28px] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] p-4 shadow-[0_10px_30px_rgba(15,23,42,0.16)] transition-colors duration-200"
      >
        {/* Top Row: Compact Header + Undo & Settings */}
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-medium text-[var(--m3-on-surface-var)]">
            Today&apos;s pace · Circular rings
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo last hydration entry"
              title="Undo last tap"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 hover:opacity-90 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Widget goal settings"
              title="Goal settings"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 hover:opacity-90 active:scale-95 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Twin Circular Progress Gauges */}
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {/* Hydration Circular Gauge */}
          <div className="flex items-center gap-2.5 rounded-[20px] bg-[var(--m3-surface-high)] px-2.5 py-2.5">
            <CircularRing
              progress={waterProgress}
              size={58}
              strokeWidth={6}
              trackColor={tokens.waterTrack}
              fillColor={tokens.waterFill}
              ariaLabel={`Hydration ${waterPercent}%`}
            >
              <span className="text-xs font-bold tabular-nums leading-none font-[var(--font-display)]">
                {waterPercent}%
              </span>
            </CircularRing>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--m3-on-surface-var)]">
                <Droplets className="h-3 w-3 text-[var(--m3-water-fill)] shrink-0" />
                <span>Water</span>
              </div>
              <div
                key={pulseCount}
                className="mt-0.5 text-sm font-bold leading-tight tabular-nums font-[var(--font-display)] truncate"
              >
                {totalHydrationMl.toLocaleString()}
              </div>
              <div className="text-[10px] text-[var(--m3-on-surface-var)] tabular-nums truncate">
                {waterGoalMet ? 'Goal reached' : `/ ${goals.hydrationGoalMl.toLocaleString()} ml`}
              </div>
            </div>
          </div>

          {/* Steps Circular Gauge */}
          <div className="flex items-center gap-2.5 rounded-[20px] bg-[var(--m3-surface-high)] px-2.5 py-2.5">
            <CircularRing
              progress={stepProgress}
              size={58}
              strokeWidth={6}
              trackColor={tokens.stepTrack}
              fillColor={tokens.stepFill}
              ariaLabel={`Daily step goal ${stepPercent}%`}
            >
              <span className="text-xs font-bold tabular-nums leading-none font-[var(--font-display)]">
                {stepPercent}%
              </span>
            </CircularRing>
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--m3-on-surface-var)]">
                <Footprints className="h-3 w-3 text-[var(--m3-step-fill)] shrink-0" />
                <span>Steps</span>
              </div>
              <div className="mt-0.5 text-sm font-bold leading-tight tabular-nums font-[var(--font-display)] truncate">
                {steps.toLocaleString()}
              </div>
              <div className="text-[10px] text-[var(--m3-on-surface-var)] tabular-nums truncate">
                {stepGoalMet ? 'Goal reached' : `/ ${goals.stepGoal.toLocaleString()}`}
              </div>
            </div>
          </div>
        </div>

        {/* Primary Quick +800 ml Action Button */}
        <div className="mt-3">
          <button
            type="button"
            onClick={handleQuickTap}
            aria-label={`Log plus ${goals.quickAddMl} milliliters`}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--m3-primary)] px-4 text-sm font-semibold text-[var(--m3-on-primary)] tabular-nums whitespace-nowrap shadow-sm transition-transform duration-150 hover:opacity-95 active:scale-[0.97] cursor-pointer"
          >
            <Droplets className="h-4 w-4 shrink-0" />
            <span>+{goals.quickAddMl} ml</span>
          </button>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4x2 STANDARD GRID — EXPANDED (LINEAR PROGRESS BARS)
  // =========================================================================
  return (
    <div
      style={cssVars}
      role="region"
      aria-label="HydroPace 4 by 2 Android widget"
      className="w-full rounded-[28px] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] p-4 shadow-[0_10px_30px_rgba(15,23,42,0.16)] transition-colors duration-200"
    >
      {/* Top Row: Hydration Metric + Undo & Goal Settings */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--m3-on-surface-var)]">
            <Droplets className="h-3.5 w-3.5 text-[var(--m3-water-fill)] shrink-0" />
            <span>Today&apos;s hydration</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {waterGoalMet ? 'Goal reached' : `${waterPercent}%`}
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span
              key={pulseCount}
              className="text-[26px] font-bold leading-none tracking-tight tabular-nums font-[var(--font-display)]"
            >
              {totalHydrationMl.toLocaleString()}
            </span>
            <span className="text-xs font-medium text-[var(--m3-on-surface-var)] tabular-nums">
              / {goals.hydrationGoalMl.toLocaleString()} ml
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo last hydration entry"
            title="Undo last tap"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 hover:opacity-90 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Widget goal settings"
            title="Goal settings"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] transition-transform duration-150 hover:opacity-90 active:scale-95 cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Hydration Progress Bar */}
      <div className="mt-3">
        <div
          className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--m3-water-track)]"
          role="progressbar"
          aria-valuenow={totalHydrationMl}
          aria-valuemin={0}
          aria-valuemax={goals.hydrationGoalMl}
          aria-label="Hydration progress"
        >
          <div
            className="h-full w-full origin-left rounded-full bg-[var(--m3-water-fill)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ transform: `scaleX(${waterProgress})` }}
          />
        </div>
      </div>

      {/* Daily Step Goal Bar */}
      <div className="mt-3.5 rounded-[18px] bg-[var(--m3-surface-high)] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-[var(--m3-on-surface)]">
            <Footprints className="h-3.5 w-3.5 text-[var(--m3-step-fill)] shrink-0" />
            <span>Daily steps</span>
          </div>
          <div className="flex items-center gap-1.5 tabular-nums">
            <span className="font-semibold text-[var(--m3-on-surface)]">
              {steps.toLocaleString()}
            </span>
            <span className="text-[var(--m3-on-surface-var)]">
              / {goals.stepGoal.toLocaleString()}
            </span>
            {stepGoalMet && (
              <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[var(--m3-step-fill)]">
                <Check className="h-3 w-3" />
                <span>Done</span>
              </span>
            )}
          </div>
        </div>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--m3-step-track)]"
          role="progressbar"
          aria-valuenow={steps}
          aria-valuemin={0}
          aria-valuemax={goals.stepGoal}
          aria-label="Daily step goal progress"
        >
          <div
            className="h-full w-full origin-left rounded-full bg-[var(--m3-step-fill)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ transform: `scaleX(${stepProgress})` }}
          />
        </div>
      </div>

      {/* Primary Quick +800 ml Action Button */}
      <div className="mt-3.5">
        <button
          type="button"
          onClick={handleQuickTap}
          aria-label={`Log plus ${goals.quickAddMl} milliliters`}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--m3-primary)] px-4 text-sm font-semibold text-[var(--m3-on-primary)] tabular-nums whitespace-nowrap shadow-sm transition-transform duration-150 hover:opacity-95 active:scale-[0.97] cursor-pointer"
        >
          <Droplets className="h-4 w-4 shrink-0" />
          <span>+{goals.quickAddMl} ml</span>
        </button>
      </div>
    </div>
  );
}
