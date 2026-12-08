import { defineNuxtPlugin, useRouter } from '#app'

// Разметка ссылок остаётся обычной (<a href="...">), но клики по внутренним
// адресам обрабатываем через router.push — без полной перезагрузки страницы.
// Внешние ссылки, target="_blank", download и ссылки с модификаторами
// (Ctrl/Cmd/Shift/Alt, средняя кнопка) не трогаем.
export default defineNuxtPlugin(() => {
  const router = useRouter()

  document.addEventListener('click', (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }

    const target = event.target as Element | null
    const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null
    if (!anchor) return
    if (anchor.hasAttribute('download') || anchor.hasAttribute('data-no-spa')) return
    if (anchor.target && anchor.target !== '_self') return

    const href = anchor.getAttribute('href')
    if (!href) return

    let url: URL
    try {
      url = new URL(href, window.location.href)
    } catch {
      return
    }

    if (url.origin !== window.location.origin) return
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return

    const current = window.location
    if (url.pathname === current.pathname && url.search === current.search) {
      // Якоря на текущей странице оставляем браузеру — работает штатный скролл.
      if (url.hash) return
      // Ссылка на саму себя не должна перезагружать страницу.
      event.preventDefault()
      return
    }

    event.preventDefault()
    router.push(url.pathname + url.search + url.hash)
  })
})
