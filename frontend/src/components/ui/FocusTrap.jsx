import { useEffect, useRef } from 'react'

export default function FocusTrap({ children, active = true }) {
  const ref = useRef(null)

  useEffect(() => {
    if (!active) return
    const el = ref.current
    if (!el) return

    const prev = document.activeElement
    const focusable = el.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    if (focusable.length) focusable[0].focus()

    const handleKeyDown = (e) => {
      if (e.key !== 'Tab') return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    el.addEventListener('keydown', handleKeyDown)
    return () => {
      el.removeEventListener('keydown', handleKeyDown)
      prev?.focus()
    }
  }, [active])

  return <div ref={ref}>{children}</div>
}
