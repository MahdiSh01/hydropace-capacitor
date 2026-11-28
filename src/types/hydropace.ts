export type PaletteId = 'coastal' | 'sage' | 'clay' | 'twilight';

export type WidgetGridSize = '4x2' | '4x1' | '2x2';

export type WidgetLayoutStyle = 'expanded' | 'compact';

export type ActiveView = 'preview' | 'companion' | 'history' | 'code';

export interface HydrationEntry {
  id: string;
  amountMl: number;
  timestamp: string; // ISO string
  source: 'widget' | 'companion';
}

export interface DailyHistoryRecord {
  dateKey: string; // YYYY-MM-DD
  hydrationMl: number;
  steps: number;
}

export interface DailyGoals {
  hydrationGoalMl: number;
  stepGoal: number;
  quickAddMl: number;
}

export interface ReminderSettings {
  enabled: boolean;
  intervalMinutes: number;
}

export interface SimulatedPushNotification {
  id: number;
  title: string;
  body: string;
  intervalLabel: string;
}

export interface ActivityState {
  dateKey: string; // YYYY-MM-DD
  steps: number;
  entries: HydrationEntry[];
}

export interface WidgetAppearance {
  paletteId: PaletteId;
  darkMode: boolean;
  gridSize: WidgetGridSize;
  layoutStyle: WidgetLayoutStyle;
}

export interface MaterialYouTokens {
  surfaceContainer: string;
  surfaceContainerHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  outlineVariant: string;
  waterTrack: string;
  waterFill: string;
  stepTrack: string;
  stepFill: string;
  iconBg: string;
  iconFg: string;
  dockBg: string;
}

export interface MaterialYouPalette {
  id: PaletteId;
  name: string;
  subtitle: string;
  seedHex: string;
  swatchLight: string;
  swatchDark: string;
  wallpaperUrl: string;
  fallbackGradient: string;
  statusBarTone: 'dark' | 'light';
  light: MaterialYouTokens;
  dark: MaterialYouTokens;
}

export interface GlanceCodeFile {
  id: string;
  filename: string;
  language: 'kotlin' | 'xml';
  pathHint: string;
  description: string;
  content: string;
}
