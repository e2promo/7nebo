# Supabase + Vercel: постоянное CMS и загрузка медиа

Эта инструкция включает постоянное хранение данных и файлов на serverless-хостинге. Без неё Vercel работает в памяти процесса: после перезапуска функции изменения в админке исчезают, а загрузка файлов заблокирована.

## 1. Создать проект Supabase

1. Войдите в [Supabase Dashboard](https://supabase.com/dashboard) и создайте проект.
2. Сохраните **Project URL** — это `SUPABASE_URL`.
3. В **Project Settings → API** возьмите **service_role** key — это `SUPABASE_SERVICE_ROLE_KEY`.

> ⚠️ `service_role` обходит все проверки безопасности. Никогда не добавляйте его в переменные с префиксом `VITE_`, не вставляйте в код фронтенда и не публикуйте в GitHub. Он используется только серверной частью API.

## 2. Подготовить базу и Storage

Откройте **SQL Editor** в Supabase, создайте новый запрос, вставьте содержимое файла [`supabase-setup.sql`](./supabase-setup.sql) и нажмите **Run**.

Скрипт создаёт:

- таблицу `public.cms_state` с одной строкой `id = 'main'` (всё состояние CMS хранится в колонке `data`);
- триггер обновления `updated_at`;
- публичный bucket `club-media` с лимитом 200 МБ и разрешёнными MIME-типами JPG, PNG, WebP, GIF, AVIF, MP4, WebM, MOV.

RLS на таблице включён, политик нет: анонимные запросы к таблице запрещены, а сервер работает с `service_role`. Если вы используете новый ключ `sb_secret_...`, скрипт дополнительно выдаёт права `SELECT/INSERT/UPDATE/DELETE` роли `service_role` — без этого в `/api/health` появится `HTTP 403 permission denied`. Публичный bucket не требует политик `storage.objects` — чтение идёт через публичный URL.

Если вы хотите другие имена, задайте их переменными `SUPABASE_CMS_TABLE` и `SUPABASE_BUCKET` и измените скрипт соответствующим образом.

## 3. Переменные окружения Vercel

В **Project Settings → Environment Variables** добавьте для Production/Preview:

| Переменная | Значение |
| --- | --- |
| `SUPABASE_URL` | `https://<project>.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key из шага 1 |
| `SUPABASE_CMS_TABLE` | `cms_state` (необязательно, по умолчанию `cms_state`) |
| `SUPABASE_BUCKET` | `club-media` (необязательно, по умолчанию `club-media`) |
| `ADMIN_PASSWORD` | пароль входа в CMS |
| `SESSION_SECRET` | случайная строка для подписи токена |
| `SITE_URL` | публичный адрес сайта, например `https://7nebo.ru` |

`SERVERLESS` на Vercel включается автоматически через переменную `VERCEL`; задавать её вручную не нужно.

После добавления переменных сделайте **Redeploy** проекта.

## 4. Как это работает

- **CMS.** Админка читает и пишет одну JSON-строку в `cms_state`. Перед каждой записью сервер перечитывает текущее состояние, поэтому два администратора не перезапишут друг друга.
- **Медиа.** Кнопка «Загрузить» сначала запрашивает у API одноразовую подпись, затем браузер отправляет файл **напрямую** в Supabase Storage. Это обходит лимит Vercel на размер тела запроса (4,5 МБ), поэтому MP4 до 200 МБ загружаются нормально.
- **Ссылки.** Файлы получают публичный адрес вида `https://<project>.supabase.co/storage/v1/object/public/club-media/media-....mp4`. Он сохраняется в афише/галерее и работает на любом домене.
- **Локальный Node/VPS.** Если переменные Supabase не заданы, всё остаётся как раньше: `DATA_DIR/db.json` и `DATA_DIR/uploads`. Никакие дополнительные шаги не нужны.

## 5. Проверка

1. Откройте `/admin`, войдите и измените любое событие афиши.
2. Обновите страницу — изменение должно остаться.
3. Загрузите маленькое фото и MP4 в афишу; в выпадающем списке поля должны появиться новые файлы.
4. Откройте публичную ссылку файла в новой вкладке — должно открываться изображение/видео.
5. В Supabase Dashboard → **Table Editor → cms_state** должна быть строка `main`, а в **Storage → club-media** — загруженные файлы.

## 6. Частые ошибки

| Симптом | Причина и решение |
| --- | --- |
| `Supabase вернул 401/403` | Неверный или отсутствующий `service_role` key; проверьте переменные и redeploy. |
| `Supabase вернул 404` | Не создана таблица `cms_state` или bucket `club-media`; выполните SQL ещё раз. |
| `HTTP 403: permission denied for table cms_state` | Роли `service_role` не выданы права на таблицу. Выполните SQL ещё раз — в скрипте есть `GRANT SELECT, INSERT, UPDATE, DELETE ON public.cms_state TO service_role;`. |
| `HTTP 403: permission denied for table objects` | Нет прав на Storage. Выполните SQL ещё раз — в скрипте есть `GRANT ALL ON storage.objects TO service_role;` и `GRANT ALL ON storage.buckets TO service_role;`. |
| `relation "storage.buckets" does not exist` | SQL выполняется не в том проекте или у пользователя нет прав; используйте аккаунт владельца проекта. |
| Файл загружается, но не отображается | Bucket должен быть публичным; проверьте `public = true` в `storage.buckets`. |
| Загрузка обрывается на 4,5 МБ | Старая сборка без прямой загрузки; убедитесь, что задеплоены актуальные `server/index.js`, `server/db.js` и `src/lib/api.ts`. |
| Admin показывает предупреждение о недоступной загрузке | Переменные Supabase не заданы в окружении Vercel или деплой старый. |
