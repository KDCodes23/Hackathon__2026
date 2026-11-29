import type { AppLanguage } from '../i18n/translations';

export interface ClinicHoursStatus {
  isOpen: boolean;
  /** Localized reopening string, e.g. "Monday at 8:30 AM" / "lundi à 8 h 30" */
  nextOpenLabel: string;
  /** Localized current time string when simulated or shown */
  referenceDate: Date;
}

const OPEN_HOUR = 8;
const OPEN_MINUTE = 30;
const CLOSE_HOUR = 16;
const CLOSE_MINUTE = 30;

const WEEKDAYS_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const WEEKDAYS_FR = [
  'dimanche',
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
];

/** Representative after-hours timestamp (Saturday at 2:00 AM) for live demos */
export function getSimulatedSaturday2AM(): Date {
  const d = new Date(2026, 10, 28, 2, 0, 0); // Saturday, Nov 28, 2026, 2:00 AM local
  return d;
}

/**
 * Evaluates Grand River Postpartum Clinic operating hours:
 * Monday–Friday, 8:30 AM – 4:30 PM local time.
 */
export function getClinicHoursStatus(
  lang: AppLanguage,
  now: Date = new Date()
): ClinicHoursStatus {
  const day = now.getDay(); // 0 = Sun, 6 = Sat
  const minutesOfDay = now.getHours() * 60 + now.getMinutes();
  const openMinutes = OPEN_HOUR * 60 + OPEN_MINUTE; // 510 (8:30 AM)
  const closeMinutes = CLOSE_HOUR * 60 + CLOSE_MINUTE; // 990 (4:30 PM)

  const isWeekday = day >= 1 && day <= 5;
  const isOpen = isWeekday && minutesOfDay >= openMinutes && minutesOfDay < closeMinutes;

  const openTimeStr = lang === 'fr' ? '8 h 30' : '8:30 AM';

  if (isOpen) {
    return {
      isOpen: true,
      nextOpenLabel: lang === 'fr' ? `aujourd’hui jusqu’à 16 h 30` : `today until 4:30 PM`,
      referenceDate: now,
    };
  }

  // Before opening on a weekday -> opens today at 8:30 AM
  if (isWeekday && minutesOfDay < openMinutes) {
    return {
      isOpen: false,
      nextOpenLabel:
        lang === 'fr' ? `aujourd’hui à ${openTimeStr}` : `today at ${openTimeStr}`,
      referenceDate: now,
    };
  }

  // Friday after close, Saturday, or Sunday -> opens Monday at 8:30 AM
  if (day === 5 || day === 6 || day === 0) {
    return {
      isOpen: false,
      nextOpenLabel:
        lang === 'fr'
          ? `${WEEKDAYS_FR[1]} à ${openTimeStr}`
          : `${WEEKDAYS_EN[1]} at ${openTimeStr}`,
      referenceDate: now,
    };
  }

  // Mon–Thu after close -> opens next weekday at 8:30 AM
  const nextDayIndex = day + 1;
  return {
    isOpen: false,
    nextOpenLabel:
      lang === 'fr'
        ? `${WEEKDAYS_FR[nextDayIndex]} à ${openTimeStr}`
        : `${WEEKDAYS_EN[nextDayIndex]} at ${openTimeStr}`,
    referenceDate: now,
  };
}
