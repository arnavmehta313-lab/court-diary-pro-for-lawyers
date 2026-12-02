import { useEffect, useRef } from 'react';
import { Case, getTodayDDMMYYYY, getTomorrowDDMMYYYY, isDateBeforeToday, normalizeDateToDDMMYYYY } from '../types';
import { desktop } from './desktop';

export interface DesktopReminderPrefs {
  enabled: boolean;
  morningTime: string; // HH:MM — today's board
  eveningTime: string; // HH:MM — preview of tomorrow's board
}

const PREFS_KEY = 'cdp_desktop_reminders_v1';
const SENT_KEY = 'cdp_desktop_reminders_sent_v1';

export const DEFAULT_REMINDER_PREFS: DesktopReminderPrefs = {
  enabled: true,
  morningTime: '08:00',
  eveningTime: '19:00',
};

export function loadReminderPrefs(): DesktopReminderPrefs {
  try {
    return { ...DEFAULT_REMINDER_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') };
  } catch {
    return DEFAULT_REMINDER_PREFS;
  }
}

export function saveReminderPrefs(p: DesktopReminderPrefs) {
  localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  window.dispatchEvent(new Event('cdp-reminder-prefs-changed'));
}

function minutesOf(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10));
  return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
}

function sentLog(): Record<string, boolean> {
  try { return JSON.parse(localStorage.getItem(SENT_KEY) || '{}'); } catch { return {}; }
}
function markSent(key: string) {
  const log = sentLog();
  log[key] = true;
  // keep only the last ~20 keys
  const trimmed = Object.fromEntries(Object.entries(log).slice(-20));
  localStorage.setItem(SENT_KEY, JSON.stringify(trimmed));
}

const isActive = (c: Case) => (c.status || 'Active') === 'Active';

export function summarise(cases: Case[]) {
  const today = getTodayDDMMYYYY();
  const tomorrow = getTomorrowDDMMYYYY();
  const todays = cases.filter((c) => isActive(c) && normalizeDateToDDMMYYYY(c.nextDate) === today);
  const tomorrows = cases.filter((c) => isActive(c) && normalizeDateToDDMMYYYY(c.nextDate) === tomorrow);
  const stale = cases.filter((c) => isActive(c) && c.nextDate && isDateBeforeToday(c.nextDate));
  return { today, tomorrow, todays, tomorrows, stale };
}

function listTitles(list: Case[], max = 3) {
  const names = list.slice(0, max).map((c) => `• ${c.title} (${c.courtName})`);
  if (list.length > max) names.push(`…and ${list.length - max} more`);
  return names.join('\n');
}

export async function showDesktopNotification(title: string, body: string, onClick?: () => void) {
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'default') await Notification.requestPermission();
  if (Notification.permission !== 'granted') return false;
  const n = new Notification(title, { body, icon: '/favicon.svg', tag: title });
  n.onclick = () => {
    desktop?.focusWindow();
    window.focus();
    onClick?.();
  };
  return true;
}

/**
 * Windows notifications for the daily board: a morning summary of today's hearings
 * (plus cases whose date has passed without an update) and an evening preview of tomorrow.
 */
export function useDesktopReminders(cases: Case[], loaded: boolean, onOpenDiary: (date: string) => void) {
  const casesRef = useRef(cases);
  casesRef.current = cases;
  const openRef = useRef(onOpenDiary);
  openRef.current = onOpenDiary;

  useEffect(() => {
    if (!loaded) return;

    const check = () => {
      const prefs = loadReminderPrefs();
      if (!prefs.enabled) return;
      const now = new Date();
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const { today, tomorrow, todays, tomorrows, stale } = summarise(casesRef.current);
      const sent = sentLog();

      const morningKey = `morning-${today}`;
      if (!sent[morningKey] && nowMin >= minutesOf(prefs.morningTime) && nowMin < minutesOf(prefs.eveningTime)) {
        markSent(morningKey);
        if (todays.length > 0 || stale.length > 0) {
          const parts: string[] = [];
          if (todays.length) parts.push(listTitles(todays));
          if (stale.length) parts.push(`⚠ ${stale.length} case(s) still need their next date updated.`);
          showDesktopNotification(
            todays.length ? `${todays.length} hearing(s) today — ${today}` : 'Court Diary: dates need updating',
            parts.join('\n'),
            () => openRef.current(today)
          );
        }
      }

      const eveningKey = `evening-${today}`;
      if (!sent[eveningKey] && nowMin >= minutesOf(prefs.eveningTime)) {
        markSent(eveningKey);
        if (tomorrows.length > 0) {
          showDesktopNotification(
            `${tomorrows.length} hearing(s) tomorrow — ${tomorrow}`,
            listTitles(tomorrows),
            () => openRef.current(tomorrow)
          );
        }
      }
    };

    // Give Firestore a moment to deliver the first snapshot, then check every 5 minutes.
    const first = setTimeout(check, 4000);
    const timer = setInterval(check, 5 * 60 * 1000);
    window.addEventListener('cdp-reminder-prefs-changed', check);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener('cdp-reminder-prefs-changed', check);
    };
  }, [loaded]);
}
