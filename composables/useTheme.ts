import { useCookie, useState } from '#app'

/**
 * Реактивное состояние темы (SHARED между всеми компонентами).
 * Читает cookie `theme` (SSR + клиент), по умолчанию — prefers-color-scheme.
 * Источник истины для класса body `dark` — один реактивный `isDark`
 * (layout вешает его на useHead bodyAttrs); здесь дополнительно синхронизируем
 * classList и cookie (1 год, path=/).
 */
export function useTheme() {
  const cookie = useCookie<string | null>('theme', { default: () => null })

  const prefersDark = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches

  const isDark = useState<boolean>(
    'sape-dark',
    () => cookie.value === 'dark' || (cookie.value === null && prefersDark())
  )

  const apply = (dark: boolean) => {
    if (typeof document !== 'undefined') {
      document.body.classList.toggle('dark', dark)
    }
  }

  const init = () => {
    const val = cookie.value
    if (val === 'dark') isDark.value = true
    else if (val === 'light') isDark.value = false
    else isDark.value = prefersDark()
    apply(isDark.value)
  }

  const toggleTheme = () => {
    const next = !isDark.value
    isDark.value = next
    cookie.value = next ? 'dark' : 'light'
    if (typeof document !== 'undefined') {
      document.cookie = `theme=${next ? 'dark' : 'light'};path=/;max-age=31536000;SameSite=Lax`
    }
    apply(next)
  }

  return { isDark, toggleTheme, init }
}