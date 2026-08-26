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

---

## 2026-08-27 — Фазы 3–5: чистая логика (TDD), ingest, Edge Function

**Фаза 3 (чистая логика, TDD):** реализованы `src/lib/{types,chunk,prompt,sources}.ts` через TDD (тест → RED → реализация → GREEN). Тесты `src/tests/{chunk,prompt,sources}.test.ts` — 6 юнит-тестов, все зелёные. Коммиты: `feat: text chunking`, `feat: prompt building`, `feat: source dedup + types`.

**Фаза 4 (ingest):** `scripts/ingest.mjs` — Node-скрипт (читает `.env.local`, Cohere embed-v4.0, идемпотентная вставка в Supabase). НЕ запускался (нет ключей — Фаза 8). Коммит `feat: ingest script (chunk + cohere embed + insert)`.

**Фаза 5 (Edge Function):** `supabase/functions/chat/index.ts` — Deno RAG-эндпоинт (эмбеддинг вопроса → RPC `match_chunks` → фильтр similarity>0.25 → промпт → Cohere command-r → ответ+источники; CORS; обработка ошибок). Файл вне tsconfig — на сборку не влияет. Коммит `feat: chat edge function (RAG endpoint)`.

**Адаптация:** в `tsconfig.app.json` добавлен `"vitest/globals"` в `types` — иначе `tsc -b` не видел глобальные `test`/`expect` из тест-файлов и ломал `npm run build`. Смысл кода не менялся.

**Проверка:** `npm test` — 6 passed. `npm run build` — успех (tsc -b + vite build). ingest.mjs и edge function НЕ входят в сборку src/.

**Concern (Фаза 8):** точные имена полей Cohere v2 API (`output_dimension`, `embedding_types`, `message.content[0].text`) требуют проверки реальным вызовом после получения ключа.

---

## 2026-08-27 — Фазы 6–7: чат-UI и CI/CD

**Фаза 6 (клиент):** `src/lib/api.ts` (`isConfigured`, `ask()` — вызов Edge Function). Компоненты `src/components/{ThemeToggle,SourceChips,Message,Examples,Chat}.tsx`, обновлены `src/App.tsx` и `src/main.tsx` — код дословно по плану. Добавлен `src/vite-env.d.ts` (типизация `ImportMetaEnv`: `VITE_CHAT_URL`, `VITE_SUPABASE_ANON_KEY`) — иначе TS strict не типизировал `import.meta.env.VITE_*`. Удалён неиспользуемый `src/App.css`. Коммит `722f57e` `feat: chat UI (messages, sources, examples, theme)`.

**Фаза 7 (CI/CD):** `.github/workflows/deploy.yml` — GitHub Pages через Actions (build + upload-pages-artifact + deploy-pages), секреты `VITE_CHAT_URL`/`VITE_SUPABASE_ANON_KEY`. Триггер на обе ветки `[main, master]` (репо на master). `index.html`: title «КодСтарт — AI-ассистент», favicon href сделан относительным (`./favicon.svg`) — чтобы не было 404 на Pages по подпути `/codestart-assistant/`.

**Адаптации под TS/React 19:** добавлен `src/vite-env.d.ts` (типы env). Больше правок не потребовалось — компоненты типизируются под React 19 без изменений смысла.

**Проверка:** `npm run build` — успех (tsc -b + vite build, ~200ms, типы чистые). `npm test` — 6 passed. Без `.env.local` `import.meta.env.VITE_*` = undefined → сборка проходит, рантайм покажет баннер «не настроено» через `isConfigured` (ожидаемо). В `dist/index.html` favicon и title корректны.
