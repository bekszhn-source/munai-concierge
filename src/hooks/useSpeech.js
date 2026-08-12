/**
 * Голосовой ввод через Web Speech API, без библиотек (PRD §6, §9).
 * Главный пользователь — вахтовик в перчатках, печатать неудобно.
 */

import { useCallback, useEffect, useRef, useState } from 'react'

export default function useSpeech(lang, onResult) {
  const [listening, setListening] = useState(false)
  const recRef = useRef(null)
  const cbRef = useRef(onResult)
  cbRef.current = onResult

  const supported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)

  useEffect(() => {
    if (!supported) return
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
    const rec = new Ctor()
    rec.lang = lang === 'kz' ? 'kk-KZ' : 'ru-RU'
    rec.interimResults = true
    rec.continuous = false
    rec.maxAlternatives = 1

    rec.onresult = (e) => {
      let text = ''
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript
      cbRef.current?.(text, e.results[e.results.length - 1].isFinal)
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)

    recRef.current = rec
    return () => {
      try {
        rec.abort()
      } catch {
        /* уже остановлено */
      }
      recRef.current = null
    }
  }, [lang, supported])

  const toggle = useCallback(() => {
    const rec = recRef.current
    if (!rec) return
    if (listening) {
      rec.stop()
      setListening(false)
    } else {
      try {
        rec.start()
        setListening(true)
      } catch {
        setListening(false)
      }
    }
  }, [listening])

  return { supported, listening, toggle }
}
