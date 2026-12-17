# 7 НЕБО — деплой на GitHub и Vercel

## 1. GitHub

Распакуйте архив в пустую папку и выполните:

```bash
git init
git add .
git commit -m "Initial commit: 7 НЕБО"
git branch -M main
git remote add origin https://github.com/<USER>/<REPO>.git
git push -u origin main
```

Файлы `.env`, `node_modules`, `dist`, `research` и локальные данные исключены через `.gitignore`.

## 2. Vercel

1. Импортируйте репозиторий GitHub в Vercel (**Add New → Project**).
2. Framework Preset: **Other**. Команды берутся из `vercel.json`:
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Добавьте переменные окружения (**Settings → Environment Variables**):

| Переменная | Значение |
| --- | --- |
| `SITE_URL` | `https://<ваш-домен>.vercel.app` — задаётся **до сборки**, используется в canonical, Open Graph и sitemap |
| `ADMIN_PASSWORD` | случайный надёжный пароль |
| `SESSION_SECRET` | длинная случайная строка |
| `TELEGRAM_BOT_TOKEN` | необязательно |
| `TELEGRAM_CHAT_ID` | необязательно |

`SITE_URL` обязателен для корректного SEO: без него canonical и ссылки Open Graph будут локальными. Сервер подставляет адрес во время запроса, но при деплое переменную нужно задать заранее.

4. Deploy. API доступно по `/api/*`, сайт — по корневому URL.
5. После деплоя проверьте `https://<ваш-домен>/robots.txt` и `/sitemap.xml` — в них должен быть ваш домен.

## 3. Важное ограничение

Локально данные CMS хранятся в `server/data/db.json`. На Vercel файловая система доступна только для чтения, поэтому при `VERCEL=1` приложение автоматически переключается на **in-memory хранилище**:

- сайт, формы и админ-панель работают;
- заявки и правки CMS **сбрасываются** при перезапуске функции/новом cold start.

Для production с постоянными данными подключите внешнее хранилище (Vercel Postgres/KV или другую БД) и замените `server/db.js`. Telegram-уведомления при этом продолжат приходить, если задан токен.

## 4. Локальный запуск

```bash
npm install
npm run dev     # http://127.0.0.1:5173 + API :3001
npm run build && npm start   # http://127.0.0.1:3000
```

Пароль администратора по умолчанию: `7nebo-admin`. Обязательно замените его через `ADMIN_PASSWORD`.
