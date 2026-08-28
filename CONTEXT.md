# CONTEXT — CodeStart AI Assistant (RAG)

## Что это
Портфолио-витрина: AI-ассистент с RAG по базе знаний вымышленной онлайн-школы «КодСтарт». Веб-чат: вопрос → ответ по документам со ссылкой на источник. Демонстрирует эмбеддинги, векторный поиск (pgvector), генерацию с цитатами, serverless-бэкенд.

## Текущее состояние (2026-08-28) — ГОТОВО И ЗАДЕПЛОЕНО
- ✅ Весь код написан (Фазы 0–7), бэкенд поднят, база наполнена, сквозная верификация пройдена.
- ✅ **Живой сайт: https://sigurt33.github.io/codestart-assistant/**
- ✅ Репозиторий (public): https://github.com/sigurt33/codestart-assistant (дефолтная ветка `main`).
- ✅ Supabase: проект «Schoolflow» (ref `emnppysuhfmzergqedqs`) — pgvector, Edge Function `chat`, секрет `COHERE_API_KEY`, 31 чанк из 7 документов.
- Модель чата: `command-r-08-2024` (старую `command-r` Cohere удалил 15.09.2025).
- Спека: `docs/superpowers/specs/2026-08-27-codestart-assistant-design.md`. План: `docs/superpowers/plans/2026-08-27-codestart-assistant.md`.

## Ключевые решения
- Стек: Vite + React + TypeScript + Tailwind (как SchoolFlow), веб-чат на GitHub Pages.
- LLM+эмбеддинги: **Cohere** (embed-v4.0 + command-r), один бесплатный ключ, RAG+русский.
- Бэкенд: **Supabase Edge Function** (Deno) — ключ Cohere на сервере; создаётся через панель (без Docker/CLI).
- БД: Supabase (переиспользуем проект) + **pgvector** (documents, chunks, RPC match_chunks).
- Наполнение: `scripts/ingest.mjs` (чанкинг + эмбеддинг + вставка), запуск разово локально.
- Бренд: оранжевый #ff4d12, светлая/тёмная тема.

## Пререквизиты (за пользователем)
- Ключ Cohere (бесплатно, cohere.com) → секрет Edge Function `COHERE_API_KEY`.
- Supabase: включить pgvector, создать Edge Function `chat`, задать секрет. Service_role key → в `.env.local` для ingest.

## Как запускать
- **Прод:** пуш в `main` → GitHub Actions собирает и публикует на Pages автоматически.
- **Локально:** `.env.local` уже настроен (публичные `VITE_*` + секреты `SUPABASE_SERVICE_ROLE`/`COHERE_API_KEY` для ingest, файл в .gitignore). `npm run dev` → чат обращается к боевой Edge Function.
- **Переналить базу:** `node scripts/ingest.mjs` (идемпотентно, чистит и заливает заново).
- **Тесты:** `npm test` (6 юнитов). **Правки функции:** менять `supabase/functions/chat/index.ts`, деплой — через панель Supabase (Edge Functions → chat → Edit → Deploy).
- ⚠️ Тест функции с кириллицей — только через Node fetch, НЕ inline `curl -d` в Git Bash (ломает кодировку тела).

## Вне scope
Загрузка файлов юзером, авторизация, стриминг, аналитика, Telegram-бот.
