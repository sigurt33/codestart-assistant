# Настройка Supabase (pgvector + Edge Function)

Инструкция по развёртыванию бэкенда КодСтарт AI-ассистента. Всё делается через панель Supabase — CLI не требуется.

## 1. Схема базы данных

1. Создайте проект на [supabase.com](https://supabase.com) (или откройте существующий).
2. Откройте **SQL Editor** в боковом меню.
3. Скопируйте содержимое [`schema.sql`](./schema.sql) и выполните его (**Run**).

Скрипт идемпотентный — его можно запускать повторно. Он включает расширение `vector` (pgvector), создаёт таблицы `documents` и `chunks`, HNSW-индекс по эмбеддингам (`vector_cosine_ops`), RPC-функцию `match_chunks(query_embedding, match_count)` для поиска релевантных кусков и включает RLS на обе таблицы.

> RLS включён, но политик доступа для клиента нет: напрямую к таблицам обращаться нельзя. Весь доступ идёт только через Edge Function (использует `service_role`) и RPC `match_chunks` (`security definer`, поэтому работает в обход RLS).

## 2. Edge Function `chat`

1. В боковом меню откройте **Edge Functions**.
2. Нажмите **Create a new function**, назовите её ровно `chat`.
3. Вставьте код из [`functions/chat/index.ts`](./functions/chat/index.ts) и задеплойте функцию через панель.

Переменные `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY` доступны в Edge Functions автоматически — задавать их вручную не нужно.

## 3. Секрет COHERE_API_KEY

1. Получите API-ключ на [dashboard.cohere.com](https://dashboard.cohere.com).
2. В Supabase откройте **Edge Functions → Secrets** (или **Project Settings → Edge Functions → Secrets**).
3. Добавьте секрет с именем `COHERE_API_KEY` и значением вашего ключа.

Ключ Cohere живёт только здесь, в секрете функции, и никогда не попадает в клиент.

## 4. Данные для клиента

Для фронтенда понадобятся два значения:

- **URL функции** — `https://<ref>.functions.supabase.co/chat` либо `https://<ref>.supabase.co/functions/v1/chat` (где `<ref>` — референс вашего проекта). Точный адрес показан на странице функции `chat`.
- **anon key** — публичный ключ проекта из **Project Settings → API** (поле `anon` / `public`).

Эти значения безопасно раскрывать в клиенте: anon key публичный, а секрет Cohere и `service_role` остаются на стороне сервера.

## 5. Наполнение базы (ingest)

Заполните `.env.local` в корне проекта (переменные `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE`, `COHERE_API_KEY`) и запустите:

```bash
node scripts/ingest.mjs
```

Скрипт нарежет документы из `content/*.md`, получит эмбеддинги в Cohere и зальёт их в таблицы. Запускать можно повторно — старые данные очищаются перед вставкой.

## 6. Деплой клиента на GitHub Pages

1. **Settings → Pages** → Source: **GitHub Actions**.
2. **Settings → Secrets and variables → Actions** → добавьте секреты:
   - `VITE_CHAT_URL` — URL функции `chat` из шага 4;
   - `VITE_SUPABASE_ANON_KEY` — anon key из шага 4.

Workflow (`.github/workflows/deploy.yml`) соберёт клиент с этими переменными и опубликует его на Pages.
