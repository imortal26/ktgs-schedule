import type { BellSlot } from '../types/schedule';

/**
 * Официальное расписание звонков КТиПТ Санкт-Петербурга
 * (подтверждено по расписанию преподавателей ktgs.ru/study/tutors.php)
 */
export const KTGS_BELLS: BellSlot[] = [
  {
    pairNumber: 1,
    startTime: '09:00',
    endTime: '10:30',
    durationMinutes: 90,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 2,
    startTime: '10:40',
    endTime: '12:10',
    durationMinutes: 90,
    breakAfterMinutes: 40,
    breakLabel: 'Большая перемена (обед) • 40 мин',
    isLunchBreak: true,
  },
  {
    pairNumber: 3,
    startTime: '12:50',
    endTime: '14:20',
    durationMinutes: 90,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 4,
    startTime: '14:30',
    endTime: '16:00',
    durationMinutes: 90,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 5,
    startTime: '16:10',
    endTime: '17:40',
    durationMinutes: 90,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 6,
    startTime: '17:50',
    endTime: '19:20',
    durationMinutes: 90,
  },
];

/**
 * Смещённый график с 30-минутным обеденным перерывом (используется для части групп/отделений).
 */
export const KTGS_SHIFT_BELLS: BellSlot[] = [
  {
    pairNumber: 1,
    startTime: '09:40',
    endTime: '11:10',
    durationMinutes: 90,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 2,
    startTime: '11:20',
    endTime: '12:50',
    durationMinutes: 90,
    breakAfterMinutes: 30,
    breakLabel: 'Большая перемена (обед) • 30 мин',
    isLunchBreak: true,
  },
  {
    pairNumber: 3,
    startTime: '13:20',
    endTime: '14:50',
    durationMinutes: 90,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 4,
    startTime: '15:00',
    endTime: '16:30',
    durationMinutes: 90,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 5,
    startTime: '16:40',
    endTime: '18:10',
    durationMinutes: 90,
  },
];

/**
 * Резервный шаблон для сокращённых предпраздничных дней (пары по 60 минут).
 */
export const SHORTENED_BELLS: BellSlot[] = [
  {
    pairNumber: 1,
    startTime: '09:00',
    endTime: '10:00',
    durationMinutes: 60,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 2,
    startTime: '10:10',
    endTime: '11:10',
    durationMinutes: 60,
    breakAfterMinutes: 20,
    breakLabel: 'Большая перемена (обед) • 20 мин',
    isLunchBreak: true,
  },
  {
    pairNumber: 3,
    startTime: '11:30',
    endTime: '12:30',
    durationMinutes: 60,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 4,
    startTime: '12:40',
    endTime: '13:40',
    durationMinutes: 60,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 5,
    startTime: '13:50',
    endTime: '14:50',
    durationMinutes: 60,
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 6,
    startTime: '15:00',
    endTime: '16:00',
    durationMinutes: 60,
  },
];

export function getBellForPair(
  pairNumber: number,
  bells: BellSlot[] = KTGS_BELLS,
): BellSlot | undefined {
  return bells.find((slot) => slot.pairNumber === pairNumber);
}
