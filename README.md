# Расписание КТиПТ — Telegram Mini App

Мобильное веб-приложение расписания пар, звонков и замен для **Колледжа туризма и прикладных технологий Санкт-Петербурга (КТиПТ)** с поддержкой запуска внутри Telegram-бота (**Telegram Mini App**).

## Возможности

- **Выбор и запоминание группы** (сохраняется в `localStorage` и `Telegram.WebApp.CloudStorage`, поддерживаются deep-ссылки `?group=220д` и `?startapp=group_220д`).
- **Индикатор текущей / следующей пары** по времени Санкт-Петербурга (`Europe/Moscow`), с прогресс-баром пары и отсчётом до звонка (включая большую перемену 40 мин после 2-й пары).
- **Расписание на неделю** (Пн–Сб) с переключением недель, отметкой «Окно», подгрупп и подсвеченными заменами («Было → Стало»).
- **Звонки КТиПТ** (обычные дни 90 мин и шаблон сокращённых дней 60 мин).
- **Замены и объявления**: фильтр «Моя группа / Весь колледж», срочные объявления из `public/data/announcements.json` и ссылка на [ktgs.ru/students/raspisanie/zameni/](https://www.ktgs.ru/students/raspisanie/zameni/).
- **Отказоустойчивая работа с ЭИОС**: приложение поддерживает формат API `eios.ktgs.ru/api` (`/api/raspGrouplist`, `/api/Rasp`, `/api/Rasp/ListYears`), кэширует данные локально и автоматически переключается на резервный снимок, если ЭИОС недоступен.

---

## Гибридная архитектура (0 ₽ и полностью автономно)

Проверка показала две ключевые особенности сайтов колледжа:
1. **`eios.ktgs.ru/api`** отдаёт CORS-заголовки для браузера с российских IP без VPN, но блокирует облачные дата-центры (`HTTP 403`).
2. **`ktgs.ru/students/raspisanie/zameni/`** открывается из облака, но не отдаёт CORS для браузера.

Поэтому Mini App использует гибридную схему без платных серверов:
- **Группы и пары** загружаются **напрямую** с `https://eios.ktgs.ru/api` с устройства студента в РФ (плюс кэш на 30 мин для групп и 5 мин для расписания).
- **Замены с `ktgs.ru`** парсятся через **Yandex Cloud Function** ([`proxy/yandex-cloud/index.js`](proxy/yandex-cloud/index.js), `?action=zameni`), подробная инструкция — в [`docs/YANDEX_CLOUD_SETUP.md`](docs/YANDEX_CLOUD_SETUP.md).
- На случай работы под VPN, за пределами РФ или при перегрузке ЭИОС встроен локальный кэш и резервный снимок КТиПТ (или `VITE_SNAPSHOT_URL` / `npm run sync:schedule`).

---

## Локальный запуск и разработка

```bash
npm install
npm run dev
```

Проверка тестов и продакшен-сборки:

```bash
npm test
npm run build
```

---

## Деплой сайта (обязателен HTTPS для Telegram Mini App)

### Вариант А: Vercel
1. Залейте папку `ktgs-schedule` в GitHub-репозиторий.
2. Импортируйте проект в [Vercel](https://vercel.com), команда сборки: `npm run build`, выходная папка: `dist`.
3. В Environment Variables добавьте:
   - `VITE_EIOS_API_BASE=https://eios.ktgs.ru/api`
   - `VITE_YANDEX_PROXY_URL=https://functions.yandexcloud.net/<ID_ФУНКЦИИ>`
4. Получите HTTPS-ссылку вида `https://ktgs-rasp.vercel.app`.

### Вариант Б: GitHub Pages
1. В настройках сборки передайте базовый путь репозитория: `VITE_BASE_PATH=/имя-репо/ npm run build`.
2. Опубликуйте содержимое `dist/` в ветку `gh-pages` или через GitHub Actions.

---

## Подключение к боту в Telegram

1. Откройте [@BotFather](https://t.me/BotFather) в Telegram.
2. Чтобы добавить кнопку слева от поля ввода (Menu Button):
   - Выполните `/mybots` → выберите своего бота → **Bot Settings** → **Menu Button** → **Configure menu button**.
   - Укажите HTTPS-URL вашего задеплоенного сайта (например, `https://ktgs-rasp.vercel.app`).
   - Введите название кнопки, например: `Расписание`.
3. (Опционально) Зарегистрируйте прямую ссылку Mini App через `/newapp`:
   - После создания вы сможете открывать расписание конкретной группы по ссылке:
     `https://t.me/<ваш_бот>/<short_name>?startapp=group_220d`
4. Если ваш бот отправляет сообщение с inline-кнопкой (пример на Python `aiogram 3`):

```python
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

kb = InlineKeyboardMarkup(inline_keyboard=[[
    InlineKeyboardButton(
        text="📅 Открыть расписание",
        web_app=WebAppInfo(url="https://ktgs-rasp.vercel.app")
    )
]])
```

---

## Как редактировать звонки и объявления

- **Звонки**: файл [`src/config/bells.ts`](src/config/bells.ts) (`KTGS_BELLS` и `SHORTENED_BELLS`).
- **Объявления**: файл [`public/data/announcements.json`](public/data/announcements.json) — можно задавать `severity` (`"urgent"`, `"warning"`, `"info"`) и необязательный массив `targetGroups` (например `["220д", "320д"]`).
- **Новые разделы**: добавьте пункт в тип `AppTab` ([`src/types/schedule.ts`](src/types/schedule.ts)) и кнопку в [`src/components/BottomNav.tsx`](src/components/BottomNav.tsx).
