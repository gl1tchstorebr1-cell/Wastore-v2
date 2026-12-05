import { StoreSettings, DaySchedule, WeekSchedule } from '@/types';

export const defaultWeekSchedule: WeekSchedule = {
  0: { open: false, start: '09:00', end: '18:00' },
  1: { open: true, start: '09:00', end: '18:00' },
  2: { open: true, start: '09:00', end: '18:00' },
  3: { open: true, start: '09:00', end: '18:00' },
  4: { open: true, start: '09:00', end: '18:00' },
  5: { open: true, start: '09:00', end: '22:00' },
  6: { open: true, start: '10:00', end: '16:00' },
};

export const weekdayLabels = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const getDaySchedule = (settings: StoreSettings, date: Date): DaySchedule => {
  const sched = settings.schedule || defaultWeekSchedule;
  return sched[date.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6];
};

export const isStoreOpenNow = (settings: StoreSettings, now: Date = new Date()): boolean => {
  if (!settings.isOpen) return false;
  const day = getDaySchedule(settings, now);
  if (!day || !day.open) return false;
  const cur = now.getHours() * 60 + now.getMinutes();
  return cur >= toMinutes(day.start) && cur <= toMinutes(day.end);
};

export interface TimeSlot {
  date: string; // YYYY-MM-DD
  label: string; // e.g. "Hoje", "Amanhã", "Qua 22/05"
  times: string[]; // HH:MM
}

export const getAvailableSlots = (
  settings: StoreSettings,
  daysAhead = 3,
  now: Date = new Date(),
): TimeSlot[] => {
  const interval = settings.slotIntervalMinutes || 30;
  const lead = settings.minLeadMinutes || 30;
  const out: TimeSlot[] = [];

  for (let i = 0; i < daysAhead; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const day = getDaySchedule(settings, d);
    if (!day || !day.open) continue;

    const isToday = i === 0;
    const minStart = isToday ? now.getHours() * 60 + now.getMinutes() + lead : toMinutes(day.start);
    const startM = Math.max(toMinutes(day.start), Math.ceil(minStart / interval) * interval);
    const endM = toMinutes(day.end);

    const times: string[] = [];
    for (let m = startM; m <= endM; m += interval) {
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      times.push(`${hh}:${mm}`);
    }
    if (times.length === 0) continue;

    const iso = d.toISOString().slice(0, 10);
    const label = i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : `${weekdayLabels[d.getDay()].slice(0, 3)} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    out.push({ date: iso, label, times });
  }

  return out;
};
