#!/usr/bin/env node
/**
 * Скрипт выгрузки актуального расписания и замен КТиПТ в public/data/snapshot.json.
 * Запускать с российского IP (или через прокси EIOS_API_BASE):
 *   npm run sync:schedule
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const EIOS_API_BASE = (
  process.env.EIOS_API_BASE || 'https://eios.ktgs.ru/api'
).replace(/\/+$/, '');
const ZAMENI_URL =
  process.env.KTGS_ZAMENI_URL || 'https://www.ktgs.ru/students/raspisanie/zameni/';
const OUTPUT_PATH = path.resolve(process.cwd(), 'public/data/snapshot.json');

function getAcademicYear(date = new Date()) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  return m >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

function getMondayIso(date = new Date()) {
  const copy = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = copy.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setUTCDate(copy.getUTCDate() + diff);
  return copy.toISOString().slice(0, 10);
}

function addDaysIso(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function normalizeGroup(raw) {
  const name = String(raw.name || '').trim();
  const match = /^(\d)/.exec(name);
  const course =
    typeof raw.kurs === 'number' && raw.kurs > 0
      ? raw.kurs
      : match
        ? Number(match[1])
        : 1;
  return {
    id: raw.id,
    name,
    course,
    department: raw.facul?.trim() || 'Основное отделение',
    facultyId: raw.facultyID ?? undefined,
    yearName: raw.yearName ?? undefined,
  };
}

function normalizeLesson(raw, groupName) {
  const rawSubject = String(raw.дисциплина || 'Занятие').trim();
  const date = String(raw.дата || raw.датаНачала || '').slice(0, 10);
  return {
    id: `eios-${raw.код ?? raw.id ?? `${date}-${raw.номерЗанятия}`}`,
    pairNumber: Number(raw.номерЗанятия || 1),
    date,
    startTime: String(raw.начало || '09:00').slice(0, 5),
    endTime: String(raw.конец || '10:30').slice(0, 5),
    weekday: Number(raw.деньНедели || 1),
    weekdayName: String(raw.день_недели || ''),
    subject: rawSubject,
    rawSubject,
    lessonType: /^МДК/i.test(rawSubject) ? 'mdk' : 'other',
    teacher: String(raw.преподаватель || 'Уточняется').trim(),
    teacherFullName: raw.фиоПреподавателя || undefined,
    room: String(raw.аудитория || 'Уточнить').trim(),
    groupName: String(raw.группа || groupName).trim(),
    subgroup: Number(raw.номерПодгруппы || 0),
    isSubstitution: Boolean(raw.замена),
    colorHex: raw.цвет || undefined,
  };
}

function parseZameniHtml(html) {
  const items = [];
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRe = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
  const strip = (s) =>
    s
      .replace(/<br\s*\/?>/gi, ' / ')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  let rowMatch;
  let idx = 0;
  while ((rowMatch = rowRe.exec(html)) !== null) {
    const cells = [];
    let cellMatch;
    cellRe.lastIndex = 0;
    while ((cellMatch = cellRe.exec(rowMatch[1])) !== null) {
      cells.push(strip(cellMatch[1]));
    }
    if (cells.length < 5) continue;
    const dm = /(\d{2})\.(\d{2})\.(\d{4})/.exec(cells[0]);
    if (!dm) continue;
    const isoDate = `${dm[3]}-${dm[2]}-${dm[1]}`;
    const pairNumber = Number.parseInt(cells[2], 10);
    if (!cells[1] || Number.isNaN(pairNumber)) continue;

    items.push({
      id: `zameni-${isoDate}-${cells[1]}-${pairNumber}-${idx++}`,
      date: isoDate,
      dateDisplay: dm[0],
      groupName: cells[1],
      pairNumber,
      originalSubject: cells[3] || '',
      newSubject: cells[4] || '',
      room: cells[5] || undefined,
    });
  }
  return items;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function main() {
  const academicYear = getAcademicYear();
  const monday = getMondayIso();
  const nextMonday = addDaysIso(monday, 7);

  console.log(`Синхронизация КТиПТ за ${academicYear} (${monday} и ${nextMonday})...`);

  const groupsRes = await fetchJson(
    `${EIOS_API_BASE}/raspGrouplist?year=${encodeURIComponent(academicYear)}`,
  );
  const groups = (groupsRes.data || []).map(normalizeGroup);
  console.log(`Найдено групп: ${groups.length}`);

  const lessonsByGroup = {};
  for (const group of groups) {
    const collected = [];
    for (const sdate of [monday, nextMonday]) {
      const raspRes = await fetchJson(
        `${EIOS_API_BASE}/Rasp?idGroup=${group.id}&year=${encodeURIComponent(academicYear)}&sdate=${sdate}`,
      );
      const rows = raspRes?.data?.rasp || [];
      for (const row of rows) {
        collected.push(normalizeLesson(row, group.name));
      }
    }
    // Deduplicate by lesson id
    const map = new Map();
    for (const l of collected) map.set(l.id, l);
    lessonsByGroup[group.name] = Array.from(map.values());
  }

  let substitutions = [];
  try {
    const zameniRes = await fetch(ZAMENI_URL);
    if (zameniRes.ok) {
      const html = await zameniRes.text();
      substitutions = parseZameniHtml(html);
    }
  } catch (err) {
    console.warn('Не удалось загрузить замены:', err.message);
  }

  const snapshot = {
    generatedAt: new Date().toISOString(),
    academicYear,
    groups,
    lessonsByGroup,
    substitutions,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(snapshot, null, 2), 'utf8');
  console.log(`Снимок сохранён: ${OUTPUT_PATH} (замен: ${substitutions.length})`);
}

main().catch((err) => {
  console.error('Ошибка синхронизации:', err.message);
  process.exit(1);
});
