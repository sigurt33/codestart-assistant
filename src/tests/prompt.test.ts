import { buildSystemPrompt, buildContext } from '../lib/prompt'
test('system-промпт требует опору на контекст и русский', () => {
  const s = buildSystemPrompt()
  expect(s).toMatch(/контекст/i)
  expect(s).toMatch(/русск/i)
})
test('контекст собирается с именами источников', () => {
  const ctx = buildContext([
    { content: 'Оплата 39000', source_name: 'Оплата', similarity: 0.9 },
    { content: 'Занятия вечером', source_name: 'Расписание', similarity: 0.8 },
  ])
  expect(ctx).toMatch(/Оплата/)
  expect(ctx).toMatch(/39000/)
  expect(ctx).toMatch(/Расписание/)
})
