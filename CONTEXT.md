# CONTEXT — CodeStart AI Assistant (RAG)

## Что это
Портфолио-витрина: AI-ассистент с RAG по базе знаний вымышленной онлайн-школы «КодСтарт». Веб-чат: вопрос → ответ по документам со ссылкой на источник. Демонстрирует эмбеддинги, векторный поиск (pgvector), генерацию с цитатами, serverless-бэкенд.

## Текущее состояние (2026-08-27)
- ✅ Брейнсторминг завершён, дизайн утверждён.
- ✅ Спека: `docs/superpowers/specs/2026-08-27-codestart-assistant-design.md`.
- ⏳ Следующий шаг: план реализации (writing-plans) → сборка субагентами.
- Код ещё не написан.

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
TBD — появится после реализации.

## Вне scope
Загрузка файлов юзером, авторизация, стриминг, аналитика, Telegram-бот.
