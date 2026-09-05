import { useState, useEffect } from 'react'
import localQuotes from '../data/quotes.json'

export function useQuote() {
  const [quote, setQuote] = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = () => {
    localStorage.removeItem('studyflow_daily_quote')
    setLoading(true)
    fetchAndSet()
  }

  async function fetchAndSet() {
    const todayStr = new Date().toISOString().split('T')[0]
    setLoading(true)
    try {
      const res = await fetch('https://api.quotable.io/random')
      if (!res.ok) throw new Error('quotable failed')
      const data = await res.json()
      const q = { date: todayStr, text: data.content, author: data.author }
      setQuote(q)
      localStorage.setItem('studyflow_daily_quote', JSON.stringify(q))
    } catch {
      try {
        const res2 = await fetch('https://zenquotes.io/api/random')
        if (!res2.ok) throw new Error('zenquotes failed')
        const data2 = await res2.json()
        const q2 = { date: todayStr, text: data2[0].q, author: data2[0].a }
        setQuote(q2)
        localStorage.setItem('studyflow_daily_quote', JSON.stringify(q2))
      } catch {
        // Both APIs failed — use local fallback
        const random = localQuotes[Math.floor(Math.random() * localQuotes.length)]
        const q3 = { date: todayStr, text: random.text, author: random.author }
        setQuote(q3)
        localStorage.setItem('studyflow_daily_quote', JSON.stringify(q3))
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const todayStr = new Date().toISOString().split('T')[0]
    const cached = JSON.parse(localStorage.getItem('studyflow_daily_quote') || 'null')
    if (cached && cached.date === todayStr) {
      setQuote(cached)
      setLoading(false)
      return
    }
    fetchAndSet()
  }, [])

  return { quote, loading, refresh }
}
