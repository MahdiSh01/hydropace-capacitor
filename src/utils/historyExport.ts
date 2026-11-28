import { DailyGoals, DailyHistoryRecord } from '../types/hydropace';

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  // Mitigate CSV formula injection and wrap cells containing special chars
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildHistoryCsv(
  historyMap: Record<string, DailyHistoryRecord>,
  goals: DailyGoals
): string {
  const headers = [
    'Date',
    'Hydration (ml)',
    'Hydration Goal (ml)',
    'Hydration Goal Met',
    'Steps',
    'Step Goal',
    'Step Goal Met',
  ];

  const sortedRecords = Object.values(historyMap).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  );

  const rows = sortedRecords.map((rec) => [
    escapeCsvCell(rec.dateKey),
    escapeCsvCell(rec.hydrationMl),
    escapeCsvCell(goals.hydrationGoalMl),
    escapeCsvCell(rec.hydrationMl >= goals.hydrationGoalMl ? 'Yes' : 'No'),
    escapeCsvCell(rec.steps),
    escapeCsvCell(goals.stepGoal),
    escapeCsvCell(rec.steps >= goals.stepGoal ? 'Yes' : 'No'),
  ]);

  return [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function downloadHistoryCsv(
  historyMap: Record<string, DailyHistoryRecord>,
  goals: DailyGoals,
  todayKey: string
): void {
  const csv = buildHistoryCsv(historyMap, goals);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `hydropace-history-${todayKey}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
