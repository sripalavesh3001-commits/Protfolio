import { useEffect } from 'react'

function setDescription(text: string) {
  let m = document.querySelector<HTMLMetaElement>('meta[name="description"]')
  if (!m) { m = document.createElement('meta'); m.name = 'description'; document.head.appendChild(m) }
  const prev = m.content; m.content = text
  return () => { m!.content = prev }
}

/** Sets <meta name="description"> for the current page and restores the previous value on leave. */
export function useMetaDescription(text?: string) {
  useEffect(() => { if (text) return setDescription(text.replace(/\s+/g, ' ').trim().slice(0, 160)) }, [text])
}
