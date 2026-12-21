# 7 НЕБО — деплой на GitHub и хостинг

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

## 2. Выбор хостинга

| Хостинг | Данные CMS | Загрузка фото и видео |
| --- | --- | --- |
| Node/VPS (рекомендуется) | Постоянно в `DATA_DIR/db.json` | Да, в `DATA_DIR/uploads` |
| Vercel / serverless | В памяти процесса, сбрасывается на cold start | Нет, файловая система доступна только для чтения |

Полноценная работа админ-панели — афиша, меню, галерея, заявки **и загрузка медиа** — требует хостинга с постоянным диском.

## 3. Постоянный хостинг (Node/VPS)

1. Установите Node.js 20+ и распакуйте проект.
2. `npm ci`
3. Скопируйте `.env.example` в `.env` и задайте:
   - `ADMIN_PASSWORD` — случайный надёжный пароль;
   - `SESSION_SECRET` — длинная случайная строка;
   - `SITE_URL` — публичный адрес сайта без завершающего `/`;
   - `HOST=0.0.0.0` и `PORT=3000` (если нужен внешний доступ);
   - `DATA_DIR=/var/lib/7nebo-data` — каталог на постоянном диске.
4. `npm run build`
5. Запустите `npm start` (например, через systemd) и откройте `http://<сервер>:3000/admin`.
6. Создайте каталог данных и дайте сервису право записи:
   ```bash
   mkdir -p /var/lib/7nebo-data
   chown -R www-data:www-data /var/lib/7nebo-data
   ```
   Если Node запускается не от `www-data`, укажите соответствующего пользователя.
7. Настройте reverse proxy (Nginx) на порт 3000. Обязательно увеличьте лимит размера запроса — иначе загрузка видео будет обрываться:

```nginx
server {
    listen 80;
    server_name example.com;

    client_max_body_size 210m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_request_buffering off;
        proxy_read_timeout 300s;
    }
}
```

После проверки подключите HTTPS (например, `certbot --nginx`).

Пример systemd- сервиса:

```ini
[Unit]
Description=7 NEBO site and API
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/srv/7nebo
ExecStart=/usr/bin/node server/index.js
Restart=always
EnvironmentFile=/srv/7nebo/.env

[Install]
WantedBy=multi-user.target
```

Резервные копии: достаточно каталога `DATA_DIR` — он содержит `db.json` и все загруженные файлы.

## 4. Vercel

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

## 5. Ограничение serverless

На Vercel файловая система доступна только для чтения, поэтому при `VERCEL=1` приложение автоматически переключается на **in-memory хранилище**:

- сайт, формы и админ-панель работают;
- заявки и правки CMS **сбрасываются** при перезапуске функции/новом cold start;
- кнопка «Загрузить» в афише и галерее возвращает понятную ошибку; можно продолжать работать с внешними ссылками на изображения и видео.

Для production с постоянными данными и медиа используйте Node/VPS по разделу 3, либо подключите внешнюю БД и объектное хранилище и замените `server/db.js` и обработчики `/api/admin/upload`. Telegram-уведомления продолжат приходить, если задан токен.

## 6. Локальный запуск

```bash
npm install
npm run dev     # http://127.0.0.1:5173 + API :3001
npm run build && npm start   # http://127.0.0.1:3000
```

Пароль администратора по умолчанию: `7nebo-admin`. Обязательно замените его через `ADMIN_PASSWORD`.
