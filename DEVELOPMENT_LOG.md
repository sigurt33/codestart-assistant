# Журнал разработки — CodeStart AI Assistant (RAG)

История запросов пользователя и проделанной работы. Новые записи — в конце.

---

## 2026-08-27 — Брейнсторминг и спецификация

**Контекст:** проект №2 из плана усиления портфолио — AI-ассистент с RAG. Диалог через Telegram.

**Запросы/ответы пользователя (брейнсторминг):**
1. Цель → **A**: портфолио-витрина (готовая база знаний + публичный веб-чат). Просил «наполнить побольше контентом».
2. LLM → сказал «Gemini слабоват, поищи другие». Поиск (web) → выбран **Cohere** (embed-v4 + Command R, один бесплатный ключ, RAG+русский).
3. Поверхность → **A**: веб-чат (без Telegram-бота).
4. Контент → вымышленная школа программирования «КодСтарт» + набор документов.
5. Дизайн одобрен («Ок»).

**Окружение:** есть `GEMINI_API_KEY` (но слабый лимит → отказ), нет OpenAI/Anthropic. Node 24. Выбор — Cohere (бесплатный ключ пользователь заведёт).

**Сделано:**
- Создан проект `C:\Users\User\claudec\codestart-assistant`, git init.
- Спека: `docs/superpowers/specs/2026-08-27-codestart-assistant-design.md`.
- CONTEXT.md, DEVELOPMENT_LOG.md.

**Пререквизит на пользователе:** ключ Cohere (бесплатно) → секрет Edge Function; Supabase (существующий проект) + pgvector + Edge Function.

**Следующий шаг:** план реализации (writing-plans) → реализация субагентами по TDD.

---

## 2026-08-27 — Реализация Фаз 0–2 (каркас, контент, схема БД)

**Сделано по плану `docs/superpowers/plans/2026-08-27-codestart-assistant.md`:**

- **Фаза 0 (скаффолд):** Vite 8 + React 19 + TypeScript 6 + Tailwind v4 + Vitest 4. Проект создан через `npm create vite@latest` (шаблон react-ts), перенесён в корень. Настроены `postcss.config.js` (@tailwindcss/postcss), `src/index.css` (@import tailwindcss + бренд `--brand`), `vite.config.ts` (base `/codestart-assistant/`, vitest jsdom+globals+setup), `src/tests/setup.ts`, `.gitignore` (+`.env.local`/`.env`), `.env.example`, скрипт `test: vitest run`. Коммит `43a114c`.
- **Фаза 1 (контент):** 7 содержательных документов базы знаний КодСтарт в `content/`: faq, payment, schedule, courses, rules, teachers, support (по 200–500 слов, с заголовками и разделами). Коммит `0c42af1`.
- **Фаза 2 (схема БД):** `supabase/schema.sql` (pgvector, documents+chunks, HNSW-индекс, RPC `match_chunks`, RLS) и `supabase/README.md` (инструкция: SQL Editor → schema; Edge Function `chat` через панель; секрет `COHERE_API_KEY`; URL функции + anon key; GitHub Pages + секреты; ingest). Коммит `742dba7`.

**Проверка:** `npm run build` — успех (tsc -b + vite build, ~290ms). `npm test` — тестов пока нет (Фаза 3+), vitest выходит с кодом 1 «No test files found» — ожидаемо на этом этапе.

**Не сделано (вне задачи):** Фазы 3–8 (чистая логика с тестами, ingest, Edge Function, чат-UI, CI/CD, интеграция).
