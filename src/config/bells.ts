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
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 2,
    startTime: '10:40',
    endTime: '12:10',
    breakAfterMinutes: 40,
    breakLabel: 'Большая перемена (обед)',
    isLunchBreak: true,
  },
  {
    pairNumber: 3,
    startTime: '12:50',
    endTime: '14:20',
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 4,
    startTime: '14:30',
    endTime: '16:00',
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 5,
    startTime: '16:10',
    endTime: '17:40',
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 6,
    startTime: '17:50',
    endTime: '19:20',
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
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 2,
    startTime: '10:10',
    endTime: '11:10',
    breakAfterMinutes: 20,
    breakLabel: 'Большая перемена (обед)',
    isLunchBreak: true,
  },
  {
    pairNumber: 3,
    startTime: '11:30',
    endTime: '12:30',
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 4,
    startTime: '12:40',
    endTime: '13:40',
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 5,
    startTime: '13:50',
    endTime: '14:50',
    breakAfterMinutes: 10,
    breakLabel: 'Перемена 10 мин',
  },
  {
    pairNumber: 6,
    startTime: '15:00',
    endTime: '16:00',
  },
];

export function getBellForPair(
  pairNumber: number,
  bells: BellSlot[] = KTGS_BELLS,
): BellSlot | undefined {
  return bells.find((slot) => slot.pairNumber === pairNumber);
}
