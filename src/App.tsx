import { useState } from 'react';
import { CalendarDays, Check, Code2, Download, ListChecks, Smartphone } from 'lucide-react';
import { MATERIAL_YOU_PALETTES } from './data/palettes';
import { useHydroPaceState } from './hooks/useHydroPaceState';
import { ActiveView } from './types/hydropace';
import { generateGlanceFiles, triggerTextDownload } from './utils/glanceGenerator';
import { PixelHomeStage } from './components/PixelHomeStage';
import { StudioControlsPanel } from './components/StudioControlsPanel';
import { CompanionTrackerView } from './components/CompanionTrackerView';
import { HistoryView } from './components/HistoryView';
import { GlanceCodeView } from './components/GlanceCodeView';
import { GoalSettingsModal } from './components/GoalSettingsModal';

const NAV_ITEMS: { id: ActiveView; label: string; mobileLabel: string }[] = [
  { id: 'preview', label: 'Widget Preview', mobileLabel: 'Widget' },
  { id: 'companion', label: 'Companion Log', mobileLabel: 'Tracker' },
  { id: 'history', label: 'History', mobileLabel: 'History' },
  { id: 'code', label: 'Glance Code', mobileLabel: 'Glance' },
];

export default function App() {
  const {
    activity,
    goals,
    appearance,
    reminders,
    totalHydrationMl,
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
  } = useHydroPaceState();

  const [activeView, setActiveView] = useState<ActiveView>('preview');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportedFeedback, setExportedFeedback] = useState(false);

  const activePalette = MATERIAL_YOU_PALETTES[appearance.paletteId];
  const activeTokens = appearance.darkMode ? activePalette.dark : activePalette.light;

  const handleExportKotlin = () => {
    const files = generateGlanceFiles(goals, activePalette);
    const widgetFile = files[0];
    triggerTextDownload(widgetFile.filename, widgetFile.content);
    setExportedFeedback(true);
    window.setTimeout(() => setExportedFeedback(false), 2200);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-element display wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('preview')}
            className="text-lg font-bold tracking-tight text-[#111827] font-[var(--font-display)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            HydroPace
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`relative py-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-[#111827] font-semibold'
                      : 'text-[#525C6B] hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-[#111827]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportKotlin}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#111827] px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-[#1F2937] active:scale-[0.98] transition-all cursor-pointer"
            >
              {exportedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Exported .kt</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Export Kotlin</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 pt-7 pb-24 sm:px-6 lg:px-8 lg:py-10">
        {activeView === 'preview' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Focal Anchor: Live Android Pixel Home Screen */}
            <section
              aria-label="Live Android home screen preview"
              className="lg:col-span-5 xl:col-span-5 flex justify-center"
            >
              <PixelHomeStage
                palette={activePalette}
                tokens={activeTokens}
                darkMode={appearance.darkMode}
                gridSize={appearance.gridSize}
                layoutStyle={appearance.layoutStyle}
                totalHydrationMl={totalHydrationMl}
                steps={activity.steps}
                goals={goals}
                canUndo={activity.entries.length > 0}
                toast={toast}
                activeNotification={activeNotification}
                onQuickAdd={() => addHydration(goals.quickAddMl, 'widget')}
                onUndo={undoLastHydration}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenCompanion={() => setActiveView('companion')}
                onDismissNotification={dismissNotification}
              />
            </section>

            {/* Studio Inspector & Simulator Controls */}
            <section
              aria-label="Widget configuration and step simulator"
              className="lg:col-span-7 xl:col-span-7"
            >
              <StudioControlsPanel
                paletteId={appearance.paletteId}
                darkMode={appearance.darkMode}
                gridSize={appearance.gridSize}
                layoutStyle={appearance.layoutStyle}
                steps={activity.steps}
                totalHydrationMl={totalHydrationMl}
                goals={goals}
                reminders={reminders}
                entries={activity.entries}
                onSelectPalette={setPaletteId}
                onToggleDarkMode={setDarkMode}
                onSelectGridSize={setGridSize}
                onSelectLayoutStyle={setLayoutStyle}
                onSetSteps={setSteps}
                onAddSteps={addSteps}
                onOpenSettings={() => setSettingsOpen(true)}
                onSendTestNotification={() => triggerTestNotification()}
                onGoToCompanion={() => setActiveView('companion')}
              />
            </section>
          </div>
        )}

        {activeView === 'companion' && (
          <CompanionTrackerView
            tokens={activeTokens}
            totalHydrationMl={totalHydrationMl}
            steps={activity.steps}
            goals={goals}
            entries={activity.entries}
            onAddHydration={addHydration}
            onUndoLast={undoLastHydration}
            onDeleteEntry={deleteHydrationEntry}
            onSetSteps={setSteps}
            onAddSteps={addSteps}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            tokens={activeTokens}
            goals={goals}
            todayKey={todayKey}
            historyMap={historyMap}
            last7Days={last7Days}
            onUpdateDay={updateHistoryDay}
          />
        )}

        {activeView === 'code' && (
          <GlanceCodeView goals={goals} palette={activePalette} />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (<= 15% aggregate sticky height with header) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E5E7EB] bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid h-14 grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => setActiveView('preview')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              activeView === 'preview' ? 'text-[#111827] font-semibold' : 'text-[#525C6B]'
            }`}
          >
            <Smartphone className="h-4 w-4" />
            <span>Widget</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('companion')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              activeView === 'companion' ? 'text-[#111827] font-semibold' : 'text-[#525C6B]'
            }`}
          >
            <ListChecks className="h-4 w-4" />
            <span>Tracker</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('history')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              activeView === 'history' ? 'text-[#111827] font-semibold' : 'text-[#525C6B]'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            <span>History</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView('code')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              activeView === 'code' ? 'text-[#111827] font-semibold' : 'text-[#525C6B]'
            }`}
          >
            <Code2 className="h-4 w-4" />
            <span>Glance</span>
          </button>
        </div>
      </nav>

      {/* Widget Goal Settings & Reminders Modal */}
      <GoalSettingsModal
        isOpen={settingsOpen}
        goals={goals}
        reminders={reminders}
        layoutStyle={appearance.layoutStyle}
        tokens={activeTokens}
        totalHydrationMl={totalHydrationMl}
        onClose={() => setSettingsOpen(false)}
        onSave={updateSettings}
        onQuickLogFromPreview={(ml) => addHydration(ml, 'widget')}
        onSendTestNotification={(intervalMin, quickMl, goalMl) => {
          triggerTestNotification(intervalMin, quickMl, goalMl);
          setActiveView('preview');
        }}
        onResetToday={resetToday}
      />
    </div>
  );
}
