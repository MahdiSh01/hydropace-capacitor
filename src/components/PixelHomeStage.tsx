import { useEffect, useState } from 'react';
import {
  BatteryFull,
  Camera,
  CloudSun,
  Compass,
  Droplets,
  MessageSquare,
  Phone,
  Search,
  Signal,
  Wifi,
  X,
} from 'lucide-react';
import {
  DailyGoals,
  MaterialYouPalette,
  MaterialYouTokens,
  SimulatedPushNotification,
  WidgetGridSize,
  WidgetLayoutStyle,
} from '../types/hydropace';
import { WidgetToast } from '../hooks/useHydroPaceState';
import { AndroidWidget } from './AndroidWidget';

interface PixelHomeStageProps {
  palette: MaterialYouPalette;
  tokens: MaterialYouTokens;
  darkMode: boolean;
  gridSize: WidgetGridSize;
  layoutStyle: WidgetLayoutStyle;
  totalHydrationMl: number;
  steps: number;
  goals: DailyGoals;
  canUndo: boolean;
  toast: WidgetToast | null;
  activeNotification: SimulatedPushNotification | null;
  onQuickAdd: () => void;
  onUndo: () => void;
  onOpenSettings: () => void;
  onOpenCompanion: () => void;
  onDismissNotification: () => void;
}

function formatClock(date: Date): string {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const displayHour = hours % 12 || 12;
  return `${displayHour}:${minutes}`;
}

function formatAtAGlanceDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function PixelHomeStage({
  palette,
  tokens,
  darkMode,
  gridSize,
  layoutStyle,
  totalHydrationMl,
  steps,
  goals,
  canUndo,
  toast,
  activeNotification,
  onQuickAdd,
  onUndo,
  onOpenSettings,
  onOpenCompanion,
  onDismissNotification,
}: PixelHomeStageProps) {
  const [now, setNow] = useState(() => new Date());
  const [wallpaperFailed, setWallpaperFailed] = useState(false);

  useEffect(() => {
    setWallpaperFailed(false);
  }, [palette.wallpaperUrl]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  const lightForeground = darkMode || palette.statusBarTone === 'light';
  const topTextColor = lightForeground ? 'text-white' : 'text-[#141920]';

  const gridMetaLabel =
    gridSize === '4x2'
      ? '4×2 Standard · 270×148 dp'
      : gridSize === '4x1'
      ? '4×1 Compact · 250×64 dp'
      : '2×2 Square · 160×160 dp';

  return (
    <div className="flex flex-col items-center">
      {/* Android Pixel Device Frame */}
      <div className="relative w-full max-w-[376px] rounded-[46px] bg-[#181B20] p-[11px] shadow-[0_24px_60px_rgba(15,23,42,0.18)] ring-1 ring-black/10">
        {/* Subtle physical hardware side buttons */}
        <div
          aria-hidden="true"
          className="absolute -right-[3px] top-[126px] h-11 w-[3px] rounded-r bg-[#2B3038]"
        />
        <div
          aria-hidden="true"
          className="absolute -right-[3px] top-[186px] h-20 w-[3px] rounded-r bg-[#2B3038]"
        />

        {/* Inner Display Canvas */}
        <div
          className="relative flex h-[716px] w-full flex-col justify-between overflow-hidden rounded-[36px]"
          style={{ background: palette.fallbackGradient }}
        >
          {/* Generated Pixel Wallpaper */}
          {!wallpaperFailed && (
            <img
              src={palette.wallpaperUrl}
              alt={`${palette.name} Material You Android wallpaper`}
              referrerPolicy="no-referrer"
              onError={() => setWallpaperFailed(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
            />
          )}

          {/* Measured luminance scrim for dark mode & top At-a-Glance readability */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
              darkMode
                ? 'bg-gradient-to-b from-black/55 via-black/40 to-black/60'
                : palette.statusBarTone === 'light'
                ? 'bg-gradient-to-b from-black/35 via-transparent to-black/25'
                : 'bg-gradient-to-b from-white/30 via-transparent to-black/10'
            }`}
          />

          {/* Top Android Status Bar + Camera Punch-Hole */}
          <div className="relative z-10 px-6 pt-3.5">
            <div className={`flex items-center justify-between text-xs font-medium ${topTextColor}`}>
              <span className="tabular-nums tracking-tight">{formatClock(now)}</span>

              {/* Front camera cutout */}
              <div
                aria-hidden="true"
                className="h-3.5 w-3.5 rounded-full bg-[#0D1014] ring-1 ring-white/10"
              />

              <div className="flex items-center gap-1.5">
                <Signal className="h-3.5 w-3.5" />
                <Wifi className="h-3.5 w-3.5" />
                <BatteryFull className="h-4 w-4" />
              </div>
            </div>

            {/* Pixel At a Glance Header */}
            <div className={`mt-7 px-0.5 ${topTextColor}`}>
              <div className="text-[22px] font-semibold leading-tight tracking-tight font-[var(--font-display)]">
                {formatAtAGlanceDate(now)}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-xs font-medium opacity-90">
                <CloudSun className="h-3.5 w-3.5" />
                <span className="tabular-nums">64°F</span>
                <span aria-hidden="true">·</span>
                <span>Clear</span>
              </div>
            </div>
          </div>

          {/* Live Simulated Android Heads-Up Push Notification */}
          {activeNotification && (
            <div
              role="alert"
              className="absolute inset-x-3 top-11 z-30 rounded-[24px] p-3.5 shadow-[0_14px_34px_rgba(15,23,42,0.28)] ring-1 ring-black/10 transition-all duration-200"
              style={{
                backgroundColor: tokens.surfaceContainer,
                color: tokens.onSurface,
              }}
            >
              <div className="flex items-start gap-2.5">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: tokens.primaryContainer,
                    color: tokens.onPrimaryContainer,
                  }}
                >
                  <Droplets className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div
                    className="flex items-center justify-between gap-2 text-[11px] font-medium"
                    style={{ color: tokens.onSurfaceVariant }}
                  >
                    <span className="truncate">
                      HydroPace · now · {activeNotification.intervalLabel}
                    </span>
                    <button
                      type="button"
                      onClick={onDismissNotification}
                      aria-label="Dismiss notification"
                      className="flex h-6 w-6 items-center justify-center rounded-full hover:bg-black/5 cursor-pointer shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-xs font-semibold leading-snug">
                    {activeNotification.title}
                  </div>
                  <p
                    className="mt-0.5 text-[11px] leading-snug tabular-nums"
                    style={{ color: tokens.onSurfaceVariant }}
                  >
                    {activeNotification.body}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onQuickAdd();
                        onDismissNotification();
                      }}
                      style={{ color: tokens.primary }}
                      className="text-xs font-semibold hover:underline cursor-pointer"
                    >
                      Log +{goals.quickAddMl} ml
                    </button>
                    <button
                      type="button"
                      onClick={onDismissNotification}
                      style={{ color: tokens.onSurfaceVariant }}
                      className="text-xs font-medium hover:underline cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Home Screen Widget Grid Slot */}
          <div className="relative z-10 flex flex-1 flex-col justify-start px-4 pt-6">
            <AndroidWidget
              tokens={tokens}
              gridSize={gridSize}
              layoutStyle={layoutStyle}
              totalHydrationMl={totalHydrationMl}
              steps={steps}
              goals={goals}
              canUndo={canUndo}
              onQuickAdd={onQuickAdd}
              onUndo={onUndo}
              onOpenSettings={onOpenSettings}
            />

            {/* Subtle Companion App Launcher Icon on Grid */}
            <div className="mt-7 grid grid-cols-4 gap-3 px-1">
              <button
                type="button"
                onClick={onOpenCompanion}
                className="group flex flex-col items-center gap-1.5 cursor-pointer"
                aria-label="Open HydroPace companion tracker"
              >
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-full shadow-sm transition-transform duration-150 group-hover:scale-105 group-active:scale-95"
                  style={{ backgroundColor: tokens.primaryContainer, color: tokens.onPrimaryContainer }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 2.7c0 0-6.3 6.8-6.3 11.4a6.3 6.3 0 0 0 12.6 0C18.3 9.5 12 2.7 12 2.7z" />
                    <path d="M9.5 14.5c.6 1.2 1.8 1.9 3.2 1.8" />
                  </svg>
                </div>
                <span
                  className={`text-[11px] font-medium leading-none ${
                    lightForeground ? 'text-white drop-shadow-sm' : 'text-[#141920]'
                  }`}
                >
                  HydroPace
                </span>
              </button>
            </div>
          </div>

          {/* Inline Android Snackbar Toast */}
          <div className="pointer-events-none relative z-20 px-4 pb-2 min-h-[44px] flex items-end">
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className="pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl bg-[#1C2026]/95 px-4 py-2.5 text-xs font-medium text-white shadow-lg backdrop-blur-md transition-opacity duration-200"
              >
                <span className="truncate">{toast.message}</span>
                {toast.canUndo && (
                  <button
                    type="button"
                    onClick={onUndo}
                    className="font-semibold text-[#9ECAFF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Undo
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Bottom Pixel Dock & Search Pill */}
          <div className="relative z-10 px-4 pb-3 pt-1">
            {/* Themed Dock Icons */}
            <div className="mb-3.5 grid grid-cols-4 place-items-center gap-2">
              {[
                { label: 'Phone', icon: Phone },
                { label: 'Messages', icon: MessageSquare },
                { label: 'Browser', icon: Compass },
                { label: 'Camera', icon: Camera },
              ].map(({ label, icon: Icon }) => (
                <div
                  key={label}
                  aria-hidden="true"
                  className="flex h-12 w-12 items-center justify-center rounded-full shadow-xs"
                  style={{ backgroundColor: tokens.iconBg, color: tokens.iconFg }}
                >
                  <Icon className="h-5 w-5" />
                </div>
              ))}
            </div>

            {/* Pixel Search Pill */}
            <div
              aria-hidden="true"
              className="flex h-11 w-full items-center justify-between rounded-full px-4 backdrop-blur-md"
              style={{
                backgroundColor: tokens.dockBg,
                color: tokens.onSurfaceVariant,
              }}
            >
              <Search className="h-4 w-4 opacity-80" />
              <div className="h-1.5 w-16 rounded-full opacity-20" style={{ backgroundColor: tokens.onSurface }} />
              <div className="h-4 w-4 rounded-full opacity-25" style={{ backgroundColor: tokens.primary }} />
            </div>

            {/* Gesture Navigation Handle */}
            <div className="mt-3 flex justify-center">
              <div
                aria-hidden="true"
                className={`h-1 w-24 rounded-full ${
                  lightForeground ? 'bg-white/75' : 'bg-black/45'
                }`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Unboxed Caption Under Device */}
      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[#525C6B] tabular-nums">
        <span>{palette.name}</span>
        <span aria-hidden="true">·</span>
        <span>{darkMode ? 'Dark theme' : 'Light theme'}</span>
        <span aria-hidden="true">·</span>
        <span>{gridMetaLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{layoutStyle === 'compact' ? 'Compact (Circular)' : 'Expanded (Linear)'}</span>
      </div>
    </div>
  );
}
