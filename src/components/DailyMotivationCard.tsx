import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Quote, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MaterialYouTokens } from '../types/hydropace';

interface MotivationEntry {
  id: string;
  kind: 'Health tip' | 'Motivational quote';
  text: string;
  attribution: string;
}

interface StoredDailyMotivation {
  dateKey: string;
  entryId: string;
}

interface DailyMotivationCardProps {
  tokens: MaterialYouTokens;
}

const STORAGE_KEY_DAILY_MOTIVATION = 'hydropace_daily_motivation_v1';

const FALLBACK_MOTIVATIONS: MotivationEntry[] = [
  {
    id: 'fallback-morning-rehydrate',
    kind: 'Health tip',
    text: 'Drinking a full glass of water shortly after waking replaces overnight fluid loss and supports steady morning focus.',
    attribution: 'Hydration Habit Guide',
  },
  {
    id: 'fallback-small-sips',
    kind: 'Motivational quote',
    text: 'Consistency beats intensity—three deliberate refills spaced across the day effortlessly outperform catching up at midnight.',
    attribution: 'HydroPace Daily',
  },
];

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function pickDailyIndex(dateKey: string, length: number): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash % Math.max(1, length);
}

export function DailyMotivationCard({ tokens }: DailyMotivationCardProps) {
  const [catalog, setCatalog] = useState<MotivationEntry[]>([]);
  const [currentEntry, setCurrentEntry] = useState<MotivationEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const todayKey = getTodayKey();
  const formattedToday = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  const saveDailySelection = useCallback((dateKey: string, entryId: string) => {
    try {
      const payload: StoredDailyMotivation = { dateKey, entryId };
      localStorage.setItem(STORAGE_KEY_DAILY_MOTIVATION, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const loadDailyMotivation = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/data/hydration-motivations.json', {
        cache: 'no-cache',
      });
      if (!response.ok) {
        throw new Error('Unable to load daily motivation feed.');
      }
      const data = (await response.json()) as MotivationEntry[];
      const items = Array.isArray(data) && data.length > 0 ? data : FALLBACK_MOTIVATIONS;
      setCatalog(items);

      let chosen: MotivationEntry | undefined;
      try {
        const raw = localStorage.getItem(STORAGE_KEY_DAILY_MOTIVATION);
        if (raw) {
          const stored = JSON.parse(raw) as Partial<StoredDailyMotivation>;
          if (stored.dateKey === todayKey && stored.entryId) {
            chosen = items.find((item) => item.id === stored.entryId);
          }
        }
      } catch {
        // Ignore parse errors
      }

      if (!chosen) {
        const idx = pickDailyIndex(todayKey, items.length);
        chosen = items[idx];
        saveDailySelection(todayKey, chosen.id);
      }

      setCurrentEntry(chosen);
    } catch {
      setCatalog(FALLBACK_MOTIVATIONS);
      const fallback = FALLBACK_MOTIVATIONS[pickDailyIndex(todayKey, FALLBACK_MOTIVATIONS.length)];
      setCurrentEntry(fallback);
      setError('Loaded offline tip because the motivation feed could not be reached.');
    } finally {
      setLoading(false);
    }
  }, [todayKey, saveDailySelection]);

  useEffect(() => {
    void loadDailyMotivation();
  }, [loadDailyMotivation]);

  const handleShuffleTip = () => {
    if (catalog.length <= 1) return;
    setIsRefreshing(true);
    const candidates = catalog.filter((item) => item.id !== currentEntry?.id);
    const next = candidates[Math.floor(Math.random() * candidates.length)] ?? catalog[0];
    setCurrentEntry(next);
    saveDailySelection(todayKey, next.id);
    window.setTimeout(() => setIsRefreshing(false), 240);
  };

  const isQuote = currentEntry?.kind === 'Motivational quote';

  return (
    <section
      aria-label="Daily hydration motivation"
      className="rounded-3xl border border-[#E5E7EB] bg-white p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4 min-w-0 flex-1">
          <div
            style={{
              backgroundColor: tokens.primaryContainer,
              color: tokens.onPrimaryContainer,
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
          >
            {isQuote ? <Quote className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#525C6B]">
              <span className="font-semibold text-[#111827]">Daily Motivation</span>
              {currentEntry && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{currentEntry.kind}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formattedToday}</span>
            </div>

            {loading ? (
              <div className="mt-2.5 space-y-2 max-w-2xl" aria-busy="true">
                <div className="h-4 w-full rounded bg-[#F1F5F9]" />
                <div className="h-4 w-2/3 rounded bg-[#F1F5F9]" />
              </div>
            ) : (
              <AnimatePresence mode="wait">
                {currentEntry && (
                  <motion.div
                    key={currentEntry.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-2 max-w-3xl"
                  >
                    <p className="text-[15px] leading-relaxed text-[#111827]">
                      {isQuote ? `“${currentEntry.text}”` : currentEntry.text}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-[#525C6B]">
                      <span>{currentEntry.attribution}</span>
                      {error && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Offline fallback</span>
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleShuffleTip}
          disabled={loading || catalog.length <= 1}
          aria-label="Fetch another hydration tip or quote"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-[#111827] whitespace-nowrap hover:bg-[#F9FAFB] active:scale-[0.98] disabled:opacity-40 transition-all cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 transition-transform duration-200 ${
              isRefreshing ? 'rotate-180' : ''
            }`}
          />
          <span>New tip</span>
        </button>
      </div>
    </section>
  );
}
