import { useEffect, useState } from 'react'
export function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('theme', dark ? 'dark' : 'light') }, [dark])
  return <button onClick={() => setDark(d => !d)} className="px-3 py-1 rounded-full border">{dark ? '☀️' : '🌙'}</button>
}
