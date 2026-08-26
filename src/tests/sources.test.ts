import { uniqueSources } from '../lib/sources'
test('дедуп источников по имени, берём макс similarity', () => {
  const r = uniqueSources([
    { content:'a', source_name:'Оплата', similarity:0.7 },
    { content:'b', source_name:'Оплата', similarity:0.9 },
    { content:'c', source_name:'FAQ', similarity:0.6 },
  ])
  expect(r).toEqual([
    { source_name:'Оплата', similarity:0.9 },
    { source_name:'FAQ', similarity:0.6 },
  ])
})
