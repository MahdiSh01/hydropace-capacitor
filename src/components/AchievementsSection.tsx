import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Droplets,
  Flame,
  Footprints,
  Lock,
  Trophy,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  DailyGoals,
  DailyHistoryRecord,
  MaterialYouTokens,
} from '../types/hydropace';

interface AchievementsSectionProps {
  tokens: MaterialYouTokens;
  goals: DailyGoals;
  todayKey: string;
  historyMap: Record<string, DailyHistoryRecord>;
}

interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: 'hydration' | 'steps' | 'dual';
  current: number;
  target: number;
  unit: string;
  unlocked: boolean;
  icon: React.ComponentType<{ className?: string }>;
}

function parseLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AchievementsSection({
  tokens,
  goals,
  todayKey,
  historyMap,
}: AchievementsSectionProps) {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [justUnlockedIds, setJustUnlockedIds] = useState<Record<string, number>>({});
  const previousUnlockedRef = useRef<Set<string> | null>(null);

  const metrics = useMemo(() => {
    const todayDate = parseLocalDate(todayKey);
    const orderedKeys: string[] = [];
    for (let offset = 29; offset >= 0; offset--) {
      const d = new Date(todayDate);
      d.setDate(todayDate.getDate() - offset);
      orderedKeys.push(formatDateKey(d));
    }

    let bestHydrationStreak = 0;
    let runningHydration = 0;
    let bestStepStreak = 0;
    let runningStep = 0;
    let bestDualStreak = 0;
    let runningDual = 0;
    let totalHydrationGoalDays = 0;
    let totalStepGoalDays = 0;

    orderedKeys.forEach((key) => {
      const rec = historyMap[key];
      const waterMet = Boolean(rec && rec.hydrationMl >= goals.hydrationGoalMl);
      const stepMet = Boolean(rec && rec.steps >= goals.stepGoal);

      if (waterMet) {
        totalHydrationGoalDays++;
        runningHydration++;
        if (runningHydration > bestHydrationStreak) bestHydrationStreak = runningHydration;
      } else {
        runningHydration = 0;
      }

      if (stepMet) {
        totalStepGoalDays++;
        runningStep++;
        if (runningStep > bestStepStreak) bestStepStreak = runningStep;
      } else {
        runningStep = 0;
      }

      if (waterMet && stepMet) {
        runningDual++;
        if (runningDual > bestDualStreak) bestDualStreak = runningDual;
      } else {
        runningDual = 0;
      }
    });

    return {
      bestHydrationStreak,
      bestStepStreak,
      bestDualStreak,
      totalHydrationGoalDays,
      totalStepGoalDays,
    };
  }, [historyMap, todayKey, goals.hydrationGoalMl, goals.stepGoal]);

  const achievements = useMemo<AchievementItem[]>(
    () => [
      {
        id: 'hydration-3d',
        title: '3-Day Hydration Streak',
        description: `Hit ${goals.hydrationGoalMl.toLocaleString()} ml for 3 consecutive days.`,
        category: 'hydration',
        current: Math.min(3, metrics.bestHydrationStreak),
        target: 3,
        unit: 'days',
        unlocked: metrics.bestHydrationStreak >= 3,
        icon: Droplets,
      },
      {
        id: 'hydration-5d',
        title: 'Steady Flow',
        description: 'Maintain a 5-day consecutive hydration goal streak.',
        category: 'hydration',
        current: Math.min(5, metrics.bestHydrationStreak),
        target: 5,
        unit: 'days',
        unlocked: metrics.bestHydrationStreak >= 5,
        icon: Flame,
      },
      {
        id: 'steps-3d',
        title: '3-Day Step Rhythm',
        description: `Reach ${goals.stepGoal.toLocaleString()} steps for 3 consecutive days.`,
        category: 'steps',
        current: Math.min(3, metrics.bestStepStreak),
        target: 3,
        unit: 'days',
        unlocked: metrics.bestStepStreak >= 3,
        icon: Footprints,
      },
      {
        id: 'steps-5d',
        title: 'Stride Master',
        description: 'Maintain a 5-day consecutive daily step goal streak.',
        category: 'steps',
        current: Math.min(5, metrics.bestStepStreak),
        target: 5,
        unit: 'days',
        unlocked: metrics.bestStepStreak >= 5,
        icon: Zap,
      },
      {
        id: 'dual-3d',
        title: 'Perfect Balance',
        description: 'Hit both hydration and step targets 3 days in a row.',
        category: 'dual',
        current: Math.min(3, metrics.bestDualStreak),
        target: 3,
        unit: 'days',
        unlocked: metrics.bestDualStreak >= 3,
        icon: Award,
      },
      {
        id: 'monthly-15',
        title: 'Monthly Consistency',
        description: 'Reach your daily hydration goal on 15 days within 30 days.',
        category: 'hydration',
        current: Math.min(15, metrics.totalHydrationGoalDays),
        target: 15,
        unit: 'days',
        unlocked: metrics.totalHydrationGoalDays >= 15,
        icon: Trophy,
      },
    ],
    [goals.hydrationGoalMl, goals.stepGoal, metrics]
  );

  // Detect live newly-unlocked achievements to play unlock burst animation
  useEffect(() => {
    const currentUnlocked = new Set(
      achievements.filter((a) => a.unlocked).map((a) => a.id)
    );

    if (previousUnlockedRef.current !== null) {
      const newlyUnlocked: string[] = [];
      currentUnlocked.forEach((id) => {
        if (!previousUnlockedRef.current?.has(id)) {
          newlyUnlocked.push(id);
        }
      });

      if (newlyUnlocked.length > 0) {
        const stamp = Date.now();
        setJustUnlockedIds((prev) => {
          const next = { ...prev };
          newlyUnlocked.forEach((id) => {
            next[id] = stamp;
          });
          return next;
        });

        const timer = window.setTimeout(() => {
          setJustUnlockedIds((prev) => {
            const next = { ...prev };
            newlyUnlocked.forEach((id) => {
              if (next[id] === stamp) delete next[id];
            });
            return next;
          });
        }, 2200);

        previousUnlockedRef.current = currentUnlocked;
        return () => window.clearTimeout(timer);
      }
    }

    previousUnlockedRef.current = currentUnlocked;
  }, [achievements]);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const visibleAchievements = useMemo(() => {
    if (filter === 'unlocked') return achievements.filter((a) => a.unlocked);
    if (filter === 'locked') return achievements.filter((a) => !a.unlocked);
    return achievements;
  }, [achievements, filter]);

  const replayUnlockAnimation = (id: string) => {
    const stamp = Date.now();
    setJustUnlockedIds((prev) => ({ ...prev, [id]: stamp }));
    window.setTimeout(() => {
      setJustUnlockedIds((prev) => {
        if (prev[id] !== stamp) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 1100);
  };

  return (
    <section
      aria-label="Hydration and step streak achievements"
      className="rounded-3xl border border-[#E5E7EB] bg-white p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-lg font-bold text-[#111827]">Achievements</h2>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#525C6B] tabular-nums">
            <span>
              {unlockedCount} of {achievements.length} unlocked
            </span>
            <span aria-hidden="true">·</span>
            <span>Best water streak: {metrics.bestHydrationStreak}d</span>
            <span aria-hidden="true">·</span>
            <span>Best step streak: {metrics.bestStepStreak}d</span>
          </div>
        </div>

        {/* Interactive Filter Segmented Control */}
        <div
          role="group"
          aria-label="Filter achievements"
          className="inline-flex items-center rounded-xl bg-[#F3F4F6] p-1 self-start sm:self-auto shrink-0"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'unlocked', label: 'Unlocked' },
              { id: 'locked', label: 'In progress' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-[#111827] shadow-xs'
                  : 'text-[#525C6B] hover:text-[#111827]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visibleAchievements.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm font-semibold text-[#111827]">
            {filter === 'locked'
              ? 'All streak achievements unlocked'
              : 'No unlocked achievements yet'}
          </p>
          <p className="mt-1 text-xs text-[#525C6B]">
            {filter === 'locked'
              ? 'Every hydration and step milestone in this 30-day window has been reached.'
              : 'Log daily water intake and hit your step targets to earn your first streak badge.'}
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visibleAchievements.map((item, idx) => {
            const Icon = item.icon;
            const progressRatio = Math.min(1, item.current / Math.max(1, item.target));
            const burstStamp = justUnlockedIds[item.id];
            const isCelebrating = Boolean(burstStamp);

            const accentBg =
              item.category === 'steps'
                ? tokens.tertiaryContainer
                : tokens.primaryContainer;
            const accentFg =
              item.category === 'steps'
                ? tokens.onTertiaryContainer
                : tokens.onPrimaryContainer;
            const accentFill =
              item.category === 'steps' ? tokens.stepFill : tokens.waterFill;
            const accentTrack =
              item.category === 'steps' ? tokens.stepTrack : tokens.waterTrack;

            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.unlocked) replayUnlockAnimation(item.id);
                }}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: isCelebrating ? [1, 1.03, 1] : 1,
                }}
                transition={{
                  duration: 0.28,
                  delay: idx * 0.04,
                  ease: [0.16, 1, 0.3, 1],
                }}
                aria-label={`${item.title}: ${
                  item.unlocked
                    ? 'Unlocked. Click to replay unlock animation.'
                    : `${item.current} of ${item.target} ${item.unit}`
                }`}
                className={`group relative flex flex-col justify-between gap-4 rounded-2xl border p-4 text-left transition-colors ${
                  item.unlocked
                    ? 'border-[#E5E7EB] bg-white hover:border-[#CBD5E1] cursor-pointer'
                    : 'border-[#F1F5F9] bg-[#F9FAFB] cursor-default'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  {/* Emblem Medallion with Unlock Ring Burst */}
                  <div className="relative shrink-0">
                    <AnimatePresence>
                      {isCelebrating && (
                        <motion.span
                          key={burstStamp}
                          aria-hidden="true"
                          initial={{ scale: 0.85, opacity: 0.7 }}
                          animate={{ scale: 1.55, opacity: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                          style={{ borderColor: accentFill }}
                          className="pointer-events-none absolute inset-0 rounded-2xl border-2"
                        />
                      )}
                    </AnimatePresence>

                    <motion.div
                      animate={
                        isCelebrating
                          ? { scale: [0.9, 1.14, 1], rotate: [0, -6, 4, 0] }
                          : { scale: 1, rotate: 0 }
                      }
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      style={
                        item.unlocked
                          ? { backgroundColor: accentBg, color: accentFg }
                          : undefined
                      }
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl transition-transform duration-150 ${
                        item.unlocked
                          ? 'group-hover:scale-105'
                          : 'bg-[#E5E7EB]/70 text-[#9CA3AF]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </motion.div>
                  </div>

                  {/* Badge Copy */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3
                        className={`text-sm font-semibold leading-snug truncate ${
                          item.unlocked ? 'text-[#111827]' : 'text-[#525C6B]'
                        }`}
                      >
                        {item.title}
                      </h3>
                      {item.unlocked ? (
                        <Check className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#525C6B]">
                      {item.description}
                    </p>
                  </div>
                </div>

                {/* Progress / Unlocked Status Row */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium tabular-nums">
                    <span
                      className={
                        item.unlocked ? 'text-[#16A34A]' : 'text-[#525C6B]'
                      }
                    >
                      {isCelebrating ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="h-3 w-3" />
                          <span>Badge unlocked</span>
                        </span>
                      ) : item.unlocked ? (
                        'Unlocked'
                      ) : (
                        `${item.target - item.current} more ${
                          item.target - item.current === 1 ? 'day' : 'days'
                        } to unlock`
                      )}
                    </span>
                    <span className="text-[#525C6B]">
                      {item.current} / {item.target} {item.unit}
                    </span>
                  </div>

                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{
                      backgroundColor: item.unlocked ? accentTrack : '#E5E7EB',
                    }}
                  >
                    <div
                      className="h-full w-full origin-left rounded-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{
                        backgroundColor: item.unlocked ? accentFill : '#9CA3AF',
                        transform: `scaleX(${progressRatio})`,
                      }}
                    />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </section>
  );
}
