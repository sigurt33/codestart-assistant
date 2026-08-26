import { chunkText } from '../lib/chunk'
test('короткий текст — один кусок', () => {
  expect(chunkText('Привет мир', 100, 20)).toEqual(['Привет мир'])
})
test('длинный текст режется с перекрытием', () => {
  const text = 'a'.repeat(250)
  const chunks = chunkText(text, 100, 20)
  expect(chunks.length).toBeGreaterThan(1)
  expect(chunks[0].length).toBeLessThanOrEqual(100)
  // перекрытие: конец 1-го куска встречается в начале 2-го
  expect(chunks[1].startsWith(chunks[0].slice(-20))).toBe(true)
})
test('пустой текст — пустой массив', () => {
  expect(chunkText('   ', 100, 20)).toEqual([])
})
