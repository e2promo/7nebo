-- 7 НЕБО: минимальная настройка Supabase для Vercel/serverless.
-- Выполните в Supabase Dashboard → SQL Editor → New query → Run.

-- 1. таблица с единственной строкой состояния CMS
create table if not exists public.cms_state (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- RLS включён, но политик нет: запросы идут только с service_role,
-- который обходит RLS. Анонимный доступ к таблице закрыт.
alter table public.cms_state enable row level security;

-- Новые secret keys работают от роли service_role: выдаём ей права явно.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.cms_state to service_role;

-- 2. автообновление времени изменения (необязательно, но удобно)
create or replace function public.touch_cms_state_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists cms_state_touch_updated_at on public.cms_state;
create trigger cms_state_touch_updated_at
before update on public.cms_state
for each row execute function public.touch_cms_state_updated_at();

-- 3. публичный bucket для фото и видео
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'club-media',
  'club-media',
  true,
  209715200,
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
    'video/mp4', 'video/webm', 'video/quicktime'
  ]::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Новые secret keys работают от роли service_role: выдаём права и на Storage.
grant all on storage.objects to service_role;
grant all on storage.buckets to service_role;

-- Политики storage.objects создавать НЕ нужно:
-- загрузка/удаление идут с service_role, чтение — через публичный bucket.
