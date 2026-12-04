import { getBellForPair, KTGS_BELLS, KTGS_SHIFT_BELLS } from '../config/bells';
import type {
  Group,
  Lesson,
  LessonType,
  ScheduleSnapshot,
  SubstitutionItem,
} from '../types/schedule';

const DEP_IT = 'Отделение «Прикладных программ и цифровых технологий»';
const DEP_HOTEL = 'Отделение «Гостиничный сервис»';
const DEP_TOURISM = 'Отделение «Туризм и прикладные технологии»';
const DEP_RESTAURANT = 'Отделение «Ресторанный сервис»';
const DEP_GENERAL = 'Отделение общеобразовательной подготовки';

export const KTGS_GROUPS: Group[] = [
  // Отделение прикладных программ и цифровых технологий
  { id: 12401, name: '124', course: 1, department: DEP_IT, facultyId: 1 },
  { id: 22001, name: '220д', course: 2, department: DEP_IT, facultyId: 1 },
  { id: 22101, name: '221', course: 2, department: DEP_IT, facultyId: 1 },
  { id: 32001, name: '320д', course: 3, department: DEP_IT, facultyId: 1 },
  { id: 32401, name: '324', course: 3, department: DEP_IT, facultyId: 1 },
  { id: 42001, name: '420д', course: 4, department: DEP_IT, facultyId: 1 },

  // Отделение «Гостиничный сервис»
  { id: 11101, name: '111', course: 1, department: DEP_HOTEL, facultyId: 2 },
  { id: 11501, name: '115', course: 1, department: DEP_HOTEL, facultyId: 2 },
  { id: 21101, name: '211', course: 2, department: DEP_HOTEL, facultyId: 2 },
  { id: 21501, name: '215', course: 2, department: DEP_HOTEL, facultyId: 2 },
  { id: 31101, name: '311', course: 3, department: DEP_HOTEL, facultyId: 2 },
  { id: 31301, name: '313', course: 3, department: DEP_HOTEL, facultyId: 2 },

  // Отделение «Туризм и прикладные технологии»
  { id: 17101, name: '171', course: 1, department: DEP_TOURISM, facultyId: 3 },
  { id: 23601, name: '236', course: 2, department: DEP_TOURISM, facultyId: 3 },
  { id: 27101, name: '271', course: 2, department: DEP_TOURISM, facultyId: 3 },
  { id: 33301, name: '333', course: 3, department: DEP_TOURISM, facultyId: 3 },

  // Отделение «Ресторанный сервис»
  { id: 14101, name: '141', course: 1, department: DEP_RESTAURANT, facultyId: 4 },
  { id: 24301, name: '243', course: 2, department: DEP_RESTAURANT, facultyId: 4 },
  { id: 34301, name: '343', course: 3, department: DEP_RESTAURANT, facultyId: 4 },
  { id: 44201, name: '442', course: 4, department: DEP_RESTAURANT, facultyId: 4 },
  { id: 44301, name: '443', course: 4, department: DEP_RESTAURANT, facultyId: 4 },

  // Общеобразовательное / Строительное направление
  { id: 16001, name: '160', course: 1, department: DEP_GENERAL, facultyId: 5 },
  { id: 26001, name: '260', course: 2, department: DEP_GENERAL, facultyId: 5 },
  { id: 36001, name: '360', course: 3, department: DEP_GENERAL, facultyId: 5 },
  { id: 46001, name: '460', course: 4, department: DEP_GENERAL, facultyId: 5 },
];

export const POPULAR_KTGS_GROUPS = ['220д', '211', '124', '236', '243', '311'];

interface LessonTemplate {
  pair: number;
  subject: string;
  lessonType: LessonType;
  teacher: string;
  room: string;
  subgroup?: number;
}

type WeekTemplate = Record<number, LessonTemplate[]>; // weekday 1..6

const IT_WEEK_TEMPLATE: WeekTemplate = {
  1: [
    {
      pair: 1,
      subject: 'Иностранный язык в профессиональной деятельности',
      lessonType: 'practice',
      teacher: 'Булакова А.С.',
      room: '316',
      subgroup: 1,
    },
    {
      pair: 2,
      subject: 'Операционные системы и среды',
      lessonType: 'lecture',
      teacher: 'Долгих О.Л.',
      room: '311',
    },
    {
      pair: 3,
      subject: 'Архитектура аппаратных средств',
      lessonType: 'practice',
      teacher: 'Мяртмаа М.Р.',
      room: '410',
    },
    {
      pair: 4,
      subject: 'Информационные технологии в профессиональной деятельности',
      lessonType: 'lab',
      teacher: 'Кокиева И.Г.',
      room: '217',
    },
  ],
  2: [
    {
      pair: 1,
      subject: 'Основы алгоритмизации и программирования',
      lessonType: 'lecture',
      teacher: 'Мяртмаа М.Р.',
      room: '311',
    },
    {
      pair: 2,
      subject: 'Основы алгоритмизации и программирования',
      lessonType: 'lab',
      teacher: 'Мяртмаа М.Р.',
      room: '311',
      subgroup: 2,
    },
    {
      pair: 4,
      subject: 'Элементы высшей математики',
      lessonType: 'practice',
      teacher: 'Малышева О.А.',
      room: '215',
    },
  ],
  3: [
    {
      pair: 1,
      subject: 'Компьютерные сети',
      lessonType: 'lecture',
      teacher: 'Долгих О.Л.',
      room: '315',
    },
    {
      pair: 2,
      subject: 'МДК.01.01 Проектирование и разработка информационных систем',
      lessonType: 'mdk',
      teacher: 'Кокиева И.Г.',
      room: '411',
    },
    {
      pair: 3,
      subject: 'Базы данных и системы управления',
      lessonType: 'lab',
      teacher: 'Долгих О.Л.',
      room: '311',
    },
    {
      pair: 4,
      subject: 'Физическая культура',
      lessonType: 'practice',
      teacher: 'Соколов Д.А.',
      room: 'Спортзал',
    },
  ],
  4: [
    {
      pair: 1,
      subject: 'Иностранный язык в профессиональной деятельности',
      lessonType: 'practice',
      teacher: 'Регнер П.С.',
      room: '315',
      subgroup: 2,
    },
    {
      pair: 2,
      subject: 'Внедрение и поддержка компьютерных систем',
      lessonType: 'mdk',
      teacher: 'Мяртмаа М.Р.',
      room: '410',
    },
    {
      pair: 3,
      subject: 'Основы философии',
      lessonType: 'lecture',
      teacher: 'Ковтун Л.В.',
      room: '217',
    },
  ],
  5: [
    {
      pair: 1,
      subject: 'Информационная безопасность и защита данных',
      lessonType: 'lecture',
      teacher: 'Кокиева И.Г.',
      room: '315',
    },
    {
      pair: 2,
      subject: 'Информационная безопасность и защита данных',
      lessonType: 'lab',
      teacher: 'Кокиева И.Г.',
      room: '315',
    },
    {
      pair: 3,
      subject: 'Правовое и документационное обеспечение профессиональной деятельности',
      lessonType: 'practice',
      teacher: 'Кайибова В.К.',
      room: '117',
    },
    {
      pair: 4,
      subject: 'Психология общения',
      lessonType: 'practice',
      teacher: 'Корочкина С.А.',
      room: '216',
    },
  ],
  6: [
    {
      pair: 1,
      subject: 'Основы проектирования баз данных',
      lessonType: 'practice',
      teacher: 'Долгих О.Л.',
      room: '116',
    },
    {
      pair: 2,
      subject: 'Веб-разработка и проектирование интерфейсов',
      lessonType: 'lab',
      teacher: 'Мяртмаа М.Р.',
      room: '316',
    },
  ],
};

const HOTEL_WEEK_TEMPLATE: WeekTemplate = {
  1: [
    {
      pair: 1,
      subject: 'Иностранный язык',
      lessonType: 'practice',
      teacher: 'Авдиенко Е.А.',
      room: '316',
    },
    {
      pair: 2,
      subject: 'МДК.01.01 Организация деятельности служб бронирования гостиничных услуг',
      lessonType: 'mdk',
      teacher: 'Безрукова С.В.',
      room: '210',
    },
    {
      pair: 3,
      subject: 'МДК.02.01 Организация деятельности службы приема, размещения и выписки гостей',
      lessonType: 'mdk',
      teacher: 'Андреева Ю.А.',
      room: '211',
    },
    {
      pair: 4,
      subject: 'Деловой английский язык',
      lessonType: 'practice',
      teacher: 'Авдиенко Е.А.',
      room: '216',
    },
  ],
  2: [
    {
      pair: 1,
      subject: 'МДК.05.01 Управление персоналом',
      lessonType: 'mdk',
      teacher: 'Бондарь М.О.',
      room: '316',
    },
    {
      pair: 2,
      subject: 'Здания и инженерные системы гостиниц',
      lessonType: 'lecture',
      teacher: 'Гончаров С.М.',
      room: '411',
    },
    {
      pair: 3,
      subject: 'Экономика организации',
      lessonType: 'practice',
      teacher: 'Крылов М.Э.',
      room: '215',
    },
  ],
  3: [
    {
      pair: 1,
      subject: 'Правовое и документационное обеспечение профессиональной деятельности',
      lessonType: 'lecture',
      teacher: 'Кайибова В.К.',
      room: '211',
    },
    {
      pair: 2,
      subject: 'Санкт-Петербург — культурно-исторический центр',
      lessonType: 'lecture',
      teacher: 'Кузубов В.В.',
      room: '217',
    },
    {
      pair: 3,
      subject: 'МДК.03.01 Организация обслуживания гостей в процессе проживания',
      lessonType: 'mdk',
      teacher: 'Киселева О.С.',
      room: '215',
    },
  ],
  4: [
    {
      pair: 1,
      subject: 'Деловой английский язык',
      lessonType: 'practice',
      teacher: 'Авдиенко Е.А.',
      room: '315',
    },
    {
      pair: 2,
      subject: 'Психология общения и управления',
      lessonType: 'practice',
      teacher: 'Корочкина С.А.',
      room: '216',
    },
    {
      pair: 3,
      subject: 'МДК.04.01 Организация продаж гостиничного продукта',
      lessonType: 'mdk',
      teacher: 'Пермякова Е.В.',
      room: '215',
    },
    {
      pair: 4,
      subject: 'Управленческая психология',
      lessonType: 'lecture',
      teacher: 'Лебедева О.А.',
      room: '315',
    },
  ],
  5: [
    {
      pair: 1,
      subject: 'МДК.02.01 Организация деятельности службы приема, размещения и выписки гостей',
      lessonType: 'mdk',
      teacher: 'Андреева Т.А.',
      room: '117',
    },
    {
      pair: 2,
      subject: 'Информатика и ИКТ в профессиональной деятельности',
      lessonType: 'lab',
      teacher: 'Долгих О.Л.',
      room: '315',
    },
    {
      pair: 3,
      subject: 'Менеджмент',
      lessonType: 'lecture',
      teacher: 'Бондарь М.О.',
      room: '217',
    },
  ],
  6: [
    {
      pair: 1,
      subject: 'Организация гостиничного дела',
      lessonType: 'lecture',
      teacher: 'Долгих О.Л.',
      room: '116',
    },
    {
      pair: 2,
      subject: 'Менеджмент',
      lessonType: 'practice',
      teacher: 'Бондарь М.О.',
      room: '310',
    },
    {
      pair: 3,
      subject: 'Деловой английский язык',
      lessonType: 'practice',
      teacher: 'Авдиенко Е.А.',
      room: '116',
    },
  ],
};

const TOURISM_WEEK_TEMPLATE: WeekTemplate = {
  1: [
    {
      pair: 1,
      subject: 'География туризма',
      lessonType: 'lecture',
      teacher: 'Максимова Т.П.',
      room: '221',
    },
    {
      pair: 2,
      subject: 'Технология проведения маркетинговых исследований',
      lessonType: 'practice',
      teacher: 'Трубенева Т.Г.',
      room: '224',
    },
    {
      pair: 3,
      subject: 'Иностранный язык в профессиональной деятельности',
      lessonType: 'practice',
      teacher: 'Козырева М.А.',
      room: '210',
    },
  ],
  2: [
    {
      pair: 1,
      subject: 'Экономика туризма',
      lessonType: 'lecture',
      teacher: 'Крылов М.Э.',
      room: '222',
    },
    {
      pair: 2,
      subject: 'Организация торгово-сбытовой деятельности на внутреннем и внешнем рынках',
      lessonType: 'practice',
      teacher: 'Смирнова И.В.',
      room: '226',
    },
    {
      pair: 4,
      subject: 'Основы туристской деятельности',
      lessonType: 'lecture',
      teacher: 'Кузубов В.В.',
      room: '311',
    },
  ],
  3: [
    {
      pair: 1,
      subject: 'МДК.01.01 Технология и организация туроператорской деятельности',
      lessonType: 'mdk',
      teacher: 'Пермякова Е.В.',
      room: '215',
    },
    {
      pair: 2,
      subject: 'Санкт-Петербург — культурно-исторический центр',
      lessonType: 'lecture',
      teacher: 'Кузубов В.В.',
      room: '217',
    },
    {
      pair: 3,
      subject: 'Правовое обеспечение туристской деятельности',
      lessonType: 'practice',
      teacher: 'Кайибова В.К.',
      room: '116',
    },
  ],
  4: [
    {
      pair: 1,
      subject: 'Психология делового общения',
      lessonType: 'practice',
      teacher: 'Корочкина С.А.',
      room: '310',
    },
    {
      pair: 2,
      subject: 'Бухгалтерский учет в туризме',
      lessonType: 'practice',
      teacher: 'Крылов М.Э.',
      room: '195',
    },
    {
      pair: 3,
      subject: 'Информационные системы бронирования',
      lessonType: 'lab',
      teacher: 'Долгих О.Л.',
      room: '217',
    },
  ],
  5: [
    {
      pair: 1,
      subject: 'Безопасность туристских маршрутов',
      lessonType: 'lecture',
      teacher: 'Тесля Э.А.',
      room: '120',
    },
    {
      pair: 2,
      subject: 'Экономика туризма',
      lessonType: 'practice',
      teacher: 'Крылов М.Э.',
      room: '222',
    },
    {
      pair: 3,
      subject: 'Иностранный язык',
      lessonType: 'practice',
      teacher: 'Козырева М.А.',
      room: '217',
    },
  ],
  6: [
    {
      pair: 1,
      subject: 'Экскурсоведение',
      lessonType: 'practice',
      teacher: 'Кузубов В.В.',
      room: '217',
    },
    {
      pair: 2,
      subject: 'Технология продаж турпродукта',
      lessonType: 'practice',
      teacher: 'Трубенева Т.Г.',
      room: '224',
    },
  ],
};

const RESTAURANT_WEEK_TEMPLATE: WeekTemplate = {
  1: [
    {
      pair: 1,
      subject: 'Организация процессов приготовления и подготовки к реализации кулинарных полуфабрикатов',
      lessonType: 'mdk',
      teacher: 'Дмитриева С.А.',
      room: '140',
    },
    {
      pair: 2,
      subject: 'Оперативное управление текущей деятельностью подчиненного персонала',
      lessonType: 'mdk',
      teacher: 'Дмитриева С.А.',
      room: '142',
    },
    {
      pair: 3,
      subject: 'Товароведение продовольственных товаров',
      lessonType: 'lecture',
      teacher: 'Московская Т.В.',
      room: '144',
    },
  ],
  2: [
    {
      pair: 1,
      subject: 'Техническое оснащение и охрана труда на предприятиях питания',
      lessonType: 'lecture',
      teacher: 'Шиняева И.В.',
      room: '143',
    },
    {
      pair: 2,
      subject: 'Физиология питания и санитария',
      lessonType: 'practice',
      teacher: 'Московская Т.В.',
      room: '141',
    },
    {
      pair: 3,
      subject: 'Калькуляция и учет в общественном питании',
      lessonType: 'practice',
      teacher: 'Крылов М.Э.',
      room: '290',
    },
  ],
  3: [
    {
      pair: 1,
      subject: 'Лабораторная работа: Технология приготовления горячих блюд',
      lessonType: 'lab',
      teacher: 'Дмитриева С.А.',
      room: 'Учебный цех 1',
      subgroup: 1,
    },
    {
      pair: 2,
      subject: 'Лабораторная работа: Технология приготовления горячих блюд',
      lessonType: 'lab',
      teacher: 'Московская Т.В.',
      room: 'Учебный цех 2',
      subgroup: 2,
    },
    {
      pair: 3,
      subject: 'Организация обслуживания в ресторанах',
      lessonType: 'practice',
      teacher: 'Малиновская А.В.',
      room: '146',
    },
  ],
  4: [
    {
      pair: 1,
      subject: 'Иностранный язык в сфере гостеприимства',
      lessonType: 'practice',
      teacher: 'Булакова А.С.',
      room: '316',
    },
    {
      pair: 2,
      subject: 'Оперативное управление текущей деятельностью подчиненного персонала',
      lessonType: 'mdk',
      teacher: 'Малиновская А.В.',
      room: '142',
    },
    {
      pair: 3,
      subject: 'Психология общения и сервис',
      lessonType: 'practice',
      teacher: 'Корочкина С.А.',
      room: '217',
    },
  ],
  5: [
    {
      pair: 1,
      subject: 'Микробиология, санитария и гигиена в пищевом производстве',
      lessonType: 'lecture',
      teacher: 'Московская Т.В.',
      room: '144',
    },
    {
      pair: 2,
      subject: 'МДК.04.01 Технология приготовления сложных десертов и кондитерских изделий',
      lessonType: 'mdk',
      teacher: 'Дмитриева С.А.',
      room: 'Конд. лаб.',
    },
  ],
  6: [
    {
      pair: 1,
      subject: 'Этика делового общения в ресторане',
      lessonType: 'practice',
      teacher: 'Малиновская А.В.',
      room: '142',
    },
    {
      pair: 2,
      subject: 'Основы предпринимательской деятельности',
      lessonType: 'lecture',
      teacher: 'Трубенева Т.Г.',
      room: '224',
    },
  ],
};

const GENERAL_WEEK_TEMPLATE: WeekTemplate = {
  1: [
    {
      pair: 1,
      subject: 'География',
      lessonType: 'lecture',
      teacher: 'Максимова Т.П.',
      room: '160',
    },
    {
      pair: 2,
      subject: 'Математика',
      lessonType: 'practice',
      teacher: 'Малышева О.А.',
      room: '161',
    },
    {
      pair: 3,
      subject: 'Физика',
      lessonType: 'lecture',
      teacher: 'Тесля Э.А.',
      room: '165',
    },
    {
      pair: 4,
      subject: 'Русский язык и культура речи',
      lessonType: 'practice',
      teacher: 'Соловьева Н.В.',
      room: '166',
    },
  ],
  2: [
    {
      pair: 1,
      subject: 'Техническая механика',
      lessonType: 'lecture',
      teacher: 'Шиняева И.В.',
      room: '260',
    },
    {
      pair: 2,
      subject: 'Технология производства отделочных строительных работ',
      lessonType: 'mdk',
      teacher: 'Шиняева И.В.',
      room: '261',
    },
    {
      pair: 3,
      subject: 'Безопасность зданий и сооружений',
      lessonType: 'lecture',
      teacher: 'Осипова О.В.',
      room: '360',
    },
  ],
  3: [
    {
      pair: 1,
      subject: 'История России',
      lessonType: 'lecture',
      teacher: 'Кузубов В.В.',
      room: '167',
    },
    {
      pair: 2,
      subject: 'Информатика',
      lessonType: 'lab',
      teacher: 'Долгих О.Л.',
      room: '311',
    },
    {
      pair: 3,
      subject: 'Иностранный язык',
      lessonType: 'practice',
      teacher: 'Регнер П.С.',
      room: '215',
    },
  ],
  4: [
    {
      pair: 1,
      subject: 'Выполнение подготовительных работ на строительной площадке',
      lessonType: 'mdk',
      teacher: 'Осипова О.В.',
      room: '260',
    },
    {
      pair: 2,
      subject: 'Менеджмент организации',
      lessonType: 'practice',
      teacher: 'Трубенева Т.Г.',
      room: '360',
    },
    {
      pair: 3,
      subject: 'Основы безопасности жизнедеятельности',
      lessonType: 'lecture',
      teacher: 'Тесля Э.А.',
      room: '165',
    },
  ],
  5: [
    {
      pair: 1,
      subject: 'Математика',
      lessonType: 'practice',
      teacher: 'Малышева О.А.',
      room: '161',
    },
    {
      pair: 2,
      subject: 'Физика',
      lessonType: 'lab',
      teacher: 'Тесля Э.А.',
      room: '165',
    },
    {
      pair: 3,
      subject: 'Физическая культура',
      lessonType: 'practice',
      teacher: 'Соколов Д.А.',
      room: 'Спортзал',
    },
  ],
  6: [
    {
      pair: 1,
      subject: 'Литература',
      lessonType: 'lecture',
      teacher: 'Соловьева Н.В.',
      room: '166',
    },
    {
      pair: 2,
      subject: 'Индивидуальный проект',
      lessonType: 'practice',
      teacher: 'Осипова О.В.',
      room: '260',
    },
  ],
};

const WEEKDAY_NAMES_RU: Record<number, string> = {
  1: 'Понедельник',
  2: 'Вторник',
  3: 'Среда',
  4: 'Четверг',
  5: 'Пятница',
  6: 'Суббота',
  7: 'Воскресенье',
};

function parseIsoDateLocal(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatIsoDateUtc(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDotDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}.${m}.${y}`;
}

function shiftIsoDate(dateStr: string, offsetDays: number): string {
  const dt = parseIsoDateLocal(dateStr);
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return formatIsoDateUtc(dt);
}

function getMondayUtc(dateStr: string): string {
  const dt = parseIsoDateLocal(dateStr);
  const jsDay = dt.getUTCDay(); // 0=Sun..6=Sat
  const diff = jsDay === 0 ? -6 : 1 - jsDay;
  dt.setUTCDate(dt.getUTCDate() + diff);
  return formatIsoDateUtc(dt);
}

function pickTemplateForDepartment(department: string): WeekTemplate {
  if (department === DEP_IT) return IT_WEEK_TEMPLATE;
  if (department === DEP_HOTEL) return HOTEL_WEEK_TEMPLATE;
  if (department === DEP_TOURISM) return TOURISM_WEEK_TEMPLATE;
  if (department === DEP_RESTAURANT) return RESTAURANT_WEEK_TEMPLATE;
  return GENERAL_WEEK_TEMPLATE;
}

/**
 * Генерирует реалистичный 2-недельный снимок расписания КТиПТ относительно указанной даты.
 * Используется при недоступности eios.ktgs.ru (геоблок/офлайн/режим демо-снимка).
 */
export function buildDynamicKtgsSnapshot(referenceDateStr: string): ScheduleSnapshot {
  const mondayStr = getMondayUtc(referenceDateStr);
  const [refYear, refMonth] = referenceDateStr.split('-').map(Number);
  const academicYear =
    refMonth >= 8 ? `${refYear}-${refYear + 1}` : `${refYear - 1}-${refYear}`;

  const refDateObj = parseIsoDateLocal(referenceDateStr);
  const refWeekday = refDateObj.getUTCDay() === 0 ? 7 : refDateObj.getUTCDay();
  // Active day to highlight substitutions: today if Mon–Sat, otherwise Monday
  const subDateToday = refWeekday <= 6 ? referenceDateStr : shiftIsoDate(referenceDateStr, 1);
  const subDateTomorrow = shiftIsoDate(subDateToday, refWeekday === 6 ? 2 : 1);

  const lessonsByGroup: Record<string, Lesson[]> = {};

  for (let gIdx = 0; gIdx < KTGS_GROUPS.length; gIdx += 1) {
    const group = KTGS_GROUPS[gIdx];
    const baseTemplate = pickTemplateForDepartment(group.department);
    const groupBells =
      group.department === DEP_GENERAL ? KTGS_SHIFT_BELLS : KTGS_BELLS;
    const groupLessons: Lesson[] = [];

    // 2 weeks (14 days, Mon..Sat)
    for (let weekOffset = 0; weekOffset < 2; weekOffset += 1) {
      for (let weekday = 1; weekday <= 6; weekday += 1) {
        const dateStr = shiftIsoDate(mondayStr, weekOffset * 7 + (weekday - 1));
        const dayItems = baseTemplate[weekday] ?? [];

        // Slightly shift room numbers per group index so groups don't look identical
        for (let i = 0; i < dayItems.length; i += 1) {
          const tpl = dayItems[i];
          // Give upper courses slightly rotated schedule on week 2 for realism
          if (weekOffset === 1 && group.course >= 3 && weekday === 6 && i > 0) {
            continue;
          }
          const bell = getBellForPair(tpl.pair, groupBells);
          const roomNum = Number.parseInt(tpl.room, 10);
          const shiftedRoom =
            !Number.isNaN(roomNum) && gIdx % 3 === 1
              ? String(roomNum + 2)
              : tpl.room;

          groupLessons.push({
            id: `snap-${group.name}-${dateStr}-${tpl.pair}-${tpl.subgroup ?? 0}`,
            pairNumber: tpl.pair,
            date: dateStr,
            startTime: bell?.startTime ?? '09:00',
            endTime: bell?.endTime ?? '10:30',
            weekday,
            weekdayName: WEEKDAY_NAMES_RU[weekday] ?? '',
            subject: tpl.subject,
            rawSubject: tpl.subject,
            lessonType: tpl.lessonType,
            teacher: tpl.teacher,
            room: shiftedRoom,
            groupName: group.name,
            subgroup: tpl.subgroup ?? 0,
            isSubstitution: false,
          });
        }
      }
    }

    lessonsByGroup[group.name] = groupLessons;
  }

  // Realistic substitutions inspired directly by ktgs.ru/students/raspisanie/zameni/
  const substitutions: (SubstitutionItem & { newTeacher?: string })[] = [
    {
      id: `sub-220d-${subDateToday}-1`,
      date: subDateToday,
      dateDisplay: formatDotDate(subDateToday),
      groupName: '220д',
      pairNumber: 1,
      originalSubject: 'Иностранный язык в профессиональной деятельности (Булакова А.С.)',
      newSubject: 'Внедрение и поддержка компьютерных систем',
      newTeacher: 'Мяртмаа М.Р.',
      room: '410',
    },
    {
      id: `sub-124-${subDateToday}-1`,
      date: subDateToday,
      dateDisplay: formatDotDate(subDateToday),
      groupName: '124',
      pairNumber: 1,
      originalSubject: 'География (Максимова Т.П.)',
      newSubject: 'Физика',
      newTeacher: 'Тесля Э.А.',
      room: '165',
    },
    {
      id: `sub-236-${subDateToday}-2`,
      date: subDateToday,
      dateDisplay: formatDotDate(subDateToday),
      groupName: '236',
      pairNumber: 2,
      originalSubject: 'Технология проведения маркетинговых исследований (Трубенева Т.Г.)',
      newSubject: 'Организация торгово-сбытовой деятельности на внутреннем и внешнем рынках',
      newTeacher: 'Смирнова И.В.',
      room: '226',
    },
    {
      id: `sub-260-${subDateToday}-2`,
      date: subDateToday,
      dateDisplay: formatDotDate(subDateToday),
      groupName: '260',
      pairNumber: 2,
      originalSubject: 'Технология производства отделочных строительных работ (Шиняева И.В.)',
      newSubject: 'Выполнение подготовительных работ на строительной площадке',
      newTeacher: 'Осипова О.В.',
      room: '260',
    },
    {
      id: `sub-243-${subDateToday}-1`,
      date: subDateToday,
      dateDisplay: formatDotDate(subDateToday),
      groupName: '243',
      pairNumber: 1,
      originalSubject: 'Организация процессов приготовления кулинарных полуфабрикатов (Дмитриева С.А.)',
      newSubject: 'Организация процессов приготовления кулинарных полуфабрикатов',
      newTeacher: 'Московская Т.В.',
      room: '140',
    },
    {
      id: `sub-211-${subDateTomorrow}-2`,
      date: subDateTomorrow,
      dateDisplay: formatDotDate(subDateTomorrow),
      groupName: '211',
      pairNumber: 2,
      originalSubject: 'Здания и инженерные системы гостиниц (Гончаров С.М.)',
      newSubject: 'МДК.01.01 Организация деятельности служб бронирования гостиничных услуг',
      newTeacher: 'Андреева Ю.А.',
      room: '211',
    },
    {
      id: `sub-360-${subDateTomorrow}-2`,
      date: subDateTomorrow,
      dateDisplay: formatDotDate(subDateTomorrow),
      groupName: '360',
      pairNumber: 2,
      originalSubject: 'Безопасность зданий и сооружений (Осипова О.В.)',
      newSubject: 'Менеджмент организации (раздел 3)',
      newTeacher: 'Трубенева Т.Г.',
      room: '360',
    },
    {
      id: `sub-442-${subDateTomorrow}-3`,
      date: subDateTomorrow,
      dateDisplay: formatDotDate(subDateTomorrow),
      groupName: '442',
      pairNumber: 3,
      originalSubject: 'Оперативное управление текущей деятельностью подчиненного персонала (Дмитриева С.А.)',
      newSubject: 'Оперативное управление текущей деятельностью подчиненного персонала',
      newTeacher: 'Малиновская А.В.',
      room: '142',
    },
  ];

  // Apply substitutions into lessonsByGroup so schedule cards reflect them cleanly
  for (const sub of substitutions) {
    const groupLessons = lessonsByGroup[sub.groupName];
    if (!groupLessons) continue;
    const match = groupLessons.find(
      (l) => l.date === sub.date && l.pairNumber === sub.pairNumber,
    );
    if (match) {
      match.isSubstitution = true;
      match.originalSubject = match.subject;
      match.subject = sub.newSubject;
      match.substitutionNote = sub.originalSubject;
      if (sub.newTeacher) {
        match.teacher = sub.newTeacher;
      }
      if (sub.room) {
        match.room = sub.room;
      }
    } else {
      const subGroup = KTGS_GROUPS.find((g) => g.name === sub.groupName);
      const groupBells =
        subGroup?.department === DEP_GENERAL ? KTGS_SHIFT_BELLS : KTGS_BELLS;
      const bell = getBellForPair(sub.pairNumber, groupBells);
      const dt = parseIsoDateLocal(sub.date);
      const wd = dt.getUTCDay() === 0 ? 7 : dt.getUTCDay();
      groupLessons.push({
        id: `snap-sub-${sub.groupName}-${sub.date}-${sub.pairNumber}`,
        pairNumber: sub.pairNumber,
        date: sub.date,
        startTime: bell?.startTime ?? '09:00',
        endTime: bell?.endTime ?? '10:30',
        weekday: wd,
        weekdayName: WEEKDAY_NAMES_RU[wd] ?? '',
        subject: sub.newSubject,
        rawSubject: sub.newSubject,
        lessonType: 'other',
        teacher: sub.newTeacher || 'Замена по расписанию',
        room: sub.room || 'Уточнить в УЧ',
        groupName: sub.groupName,
        subgroup: 0,
        isSubstitution: true,
        originalSubject: sub.originalSubject,
        substitutionNote: sub.originalSubject,
      });
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    academicYear,
    groups: KTGS_GROUPS,
    lessonsByGroup,
    substitutions: substitutions.map(({ newTeacher, ...rest }) => ({
      ...rest,
      newSubject: newTeacher ? `${rest.newSubject} (${newTeacher})` : rest.newSubject,
    })),
  };
}
