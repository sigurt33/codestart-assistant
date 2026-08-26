const Q = ['Как оплатить курс?', 'Когда проходят занятия?', 'Есть ли возврат денег?', 'Какие есть курсы?']
export function Examples({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="text-center space-y-3 mt-10">
      <div className="text-2xl font-bold">КодСтарт • <span style={{ color: 'var(--brand)' }}>AI-ассистент</span></div>
      <div className="opacity-70">Спроси что-нибудь про школу</div>
      <div className="flex flex-wrap gap-2 justify-center">{Q.map(q =>
        <button key={q} onClick={() => onPick(q)} className="px-3 py-1.5 rounded-full border hover:border-current">{q}</button>
      )}</div>
    </div>
  )
}
