import { describe, expect, it } from 'vitest';
import {
  mergeSubstitutionsIntoLessons,
  normalizeEiosGroup,
  normalizeEiosLesson,
  parseKtgsZameniHtml,
  parseLessonMeta,
} from '../eiosParser';

describe('eiosParser', () => {
  it('normalizes raw EIOS group and infers course when missing', () => {
    const group = normalizeEiosGroup({
      id: 42,
      name: '220д',
      facul: 'Прикладные технологии',
    });
    expect(group).toEqual({
      id: 42,
      name: '220д',
      course: 2,
      department: 'Прикладные технологии',
      facultyId: undefined,
      yearName: undefined,
    });
  });

  it('parses lesson type and subgroup from MMIS discipline string', () => {
    const parsed = parseLessonMeta(
      'пр Внедрение и поддержка компьютерных систем, п/г 1',
      0,
    );
    expect(parsed.subject).toBe('Внедрение и поддержка компьютерных систем');
    expect(parsed.lessonType).toBe('practice');
    expect(parsed.subgroup).toBe(1);

    const mdk = parseLessonMeta('МДК.01.01 Проектирование ИС');
    expect(mdk.lessonType).toBe('mdk');
  });

  it('normalizes raw EIOS lesson fields into Lesson model', () => {
    const lesson = normalizeEiosLesson(
      {
        код: 901,
        дата: '2026-12-03T00:00:00',
        начало: '10:40',
        конец: '12:10',
        деньНедели: 4,
        день_недели: 'Четверг',
        номерЗанятия: 2,
        дисциплина: 'лек Базы данных',
        преподаватель: 'Долгих О.Л.',
        аудитория: '311',
        группа: '220д',
        номерПодгруппы: 0,
        замена: false,
      },
      '220д',
    );

    expect(lesson.id).toBe('eios-901');
    expect(lesson.date).toBe('2026-12-03');
    expect(lesson.pairNumber).toBe(2);
    expect(lesson.startTime).toBe('10:40');
    expect(lesson.endTime).toBe('12:10');
    expect(lesson.subject).toBe('Базы данных');
    expect(lesson.lessonType).toBe('lecture');
    expect(lesson.teacher).toBe('Долгих О.Л.');
    expect(lesson.room).toBe('311');
  });

  it('parses official ktgs.ru zameni HTML table accurately', () => {
    const html = `
      <table>
        <tr><td colspan="6">Замена с понедельника: 01.09.2025</td></tr>
        <tr><th>Дата</th><th>Группа</th><th>Пара</th><th>Предмет по расписанию</th><th>Изменения</th><th>Ауд</th></tr>
        <tr>
          <td>06.09.2025</td>
          <td>220д</td>
          <td>1</td>
          <td>Иностранный язык в профессиональной деятельности Булакова А.С.<br/>Иностранный язык Регнер П.С.</td>
          <td>Внедрение и поддержка компьютерных систем Мяртмаа М.Р.</td>
          <td>410</td>
        </tr>
        <tr>
          <td>06.09.2025</td>
          <td>124</td>
          <td>1</td>
          <td>География Максимова Т.П.</td>
          <td>Физика Тесля Э.А.</td>
          <td>&nbsp;</td>
        </tr>
      </table>
    `;

    const items = parseKtgsZameniHtml(html);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      date: '2025-09-06',
      dateDisplay: '06.09.2025',
      groupName: '220д',
      pairNumber: 1,
      newSubject: 'Внедрение и поддержка компьютерных систем Мяртмаа М.Р.',
      room: '410',
    });
    expect(items[1].room).toBeUndefined();
  });

  it('merges substitution records into matching group lessons', () => {
    const base = [
      normalizeEiosLesson(
        {
          код: 100,
          дата: '2025-09-06T00:00:00',
          номерЗанятия: 1,
          дисциплина: 'Иностранный язык',
          преподаватель: 'Булакова А.С.',
          аудитория: '316',
          группа: '220д',
        },
        '220д',
      ),
    ];

    const merged = mergeSubstitutionsIntoLessons(base, [
      {
        id: 'sub-1',
        date: '2025-09-06',
        dateDisplay: '06.09.2025',
        groupName: '220д',
        pairNumber: 1,
        originalSubject: 'Иностранный язык Булакова А.С.',
        newSubject: 'Внедрение и поддержка компьютерных систем Мяртмаа М.Р.',
        room: '410',
      },
    ]);

    expect(merged[0].isSubstitution).toBe(true);
    expect(merged[0].originalSubject).toBe('Иностранный язык');
    expect(merged[0].subject).toBe(
      'Внедрение и поддержка компьютерных систем Мяртмаа М.Р.',
    );
    expect(merged[0].room).toBe('410');
  });
});
