/**
 * Client-side runtime for the Venin theme:
 * - 3-state color-scheme selector (auto / light / dark) synced with meta[name="color-scheme"]
 * - Right-gutter sticky TOC scroll-spy
 * - Libra-style full-screen blurred image zoom lightbox
 * - Top Batrick back-to-top bar reveal on upward scroll
 * - Social copy buttons & article interaction controls
 */

function readStoredOverride(): 'light' | 'dark' | null {
  try {
    const val = localStorage.getItem('color-scheme')
    if (val === 'light' || val === 'dark') {
      return val
    }
  }
  catch {
    // Ignore storage access errors
  }
  return null
}

function applyThemeOverride(override: 'light' | 'dark' | null): void {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const content = override ?? 'light dark'
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (meta) {
    meta.content = content
  }
  document.documentElement.style.colorScheme = content
  const isDark = override === 'dark' || (override === null && media.matches)
  document.documentElement.classList.toggle('dark', isDark)
}

export function initThemeToggle(): void {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  applyThemeOverride(readStoredOverride())

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    if (button.dataset.themeReady) {
      return
    }
    button.dataset.themeReady = 'true'
    button.addEventListener('click', (event) => {
      const systemScheme: 'light' | 'dark' = media.matches ? 'dark' : 'light'
      const currentRendered = readStoredOverride() ?? systemScheme
      const targetScheme: 'light' | 'dark' = currentRendered === 'dark' ? 'light' : 'dark'

      let nextOverride: 'light' | 'dark' | null = null
      if (targetScheme !== systemScheme) {
        nextOverride = targetScheme
        try {
          localStorage.setItem('color-scheme', targetScheme)
        }
        catch {
          // Apply even if storage is blocked
        }
      }
      else {
        nextOverride = null
        try {
          localStorage.removeItem('color-scheme')
        }
        catch {
          // Ignore storage errors
        }
      }

      const startVT = (document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void>, finished: Promise<void> }
      }).startViewTransition

      if (!startVT || reducedMotion.matches) {
        applyThemeOverride(nextOverride)
        return
      }

      const rect = button.getBoundingClientRect()
      const cx = event.clientX || rect.left + rect.width / 2
      const cy = event.clientY || rect.top + rect.height / 2
      const endRadius = Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy),
      )

      document.documentElement.classList.add('is-theme-transitioning')
      const transition = startVT.call(document, () => {
        applyThemeOverride(nextOverride)
      })

      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${cx}px ${cy}px)`,
              `circle(${endRadius}px at ${cx}px ${cy}px)`,
            ],
          },
          {
            duration: 460,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
      }).catch(() => {
        // Fallback already applied
      })

      transition.finished.finally(() => {
        document.documentElement.classList.remove('is-theme-transitioning')
      })
    })
  })

  if (!document.documentElement.dataset.veninThemeListeners) {
    document.documentElement.dataset.veninThemeListeners = 'true'
    media.addEventListener('change', () => {
      applyThemeOverride(readStoredOverride())
    })
    window.addEventListener('storage', (event) => {
      if (event.key === 'color-scheme') {
        applyThemeOverride(readStoredOverride())
      }
    })
  }
}

export function initTocSpy(): void {
  const toc = document.querySelector<HTMLElement>('[data-venin-toc]')
  if (!toc || toc.dataset.tocReady) {
    return
  }
  toc.dataset.tocReady = 'true'

  const items = Array.from(toc.querySelectorAll<HTMLLIElement>('[data-toc-item]'))
  const headingElements = items
    .map(li => ({
      li,
      heading: document.getElementById(li.dataset.tocItem || ''),
    }))
    .filter((entry): entry is { li: HTMLLIElement, heading: HTMLElement } => Boolean(entry.heading))

  if (!headingElements.length) {
    return
  }

  const activate = (activeSlug: string) => {
    items.forEach(li => li.classList.remove('active'))
    const target = items.find(li => li.dataset.tocItem === activeSlug)
    if (!target) {
      return
    }
    target.classList.add('active')
    const parentLi = target.parentElement?.closest<HTMLLIElement>('[data-toc-item]')
    if (parentLi) {
      parentLi.classList.add('active')
    }
  }

  const updateActive = () => {
    const offset = 120
    let current = headingElements[0].heading.id
    for (const { heading } of headingElements) {
      if (heading.getBoundingClientRect().top <= offset) {
        current = heading.id
      }
      else {
        break
      }
    }
    activate(current)
  }

  let ticking = false
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true
        window.requestAnimationFrame(() => {
          updateActive()
          ticking = false
        })
      }
    },
    { passive: true },
  )

  updateActive()
}

export function initLibraLightbox(): void {
  const images = Array.from(document.querySelectorAll<HTMLImageElement>('.markdown-body img'))
  if (!images.length) {
    return
  }

  let overlay = document.querySelector<HTMLDivElement>('.libra-overlay')
  if (!overlay) {
    overlay = document.createElement('div')
    overlay.className = 'libra-overlay'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.setAttribute('aria-label', '放大图片预览')
    document.body.append(overlay)
  }

  const closeOverlay = () => {
    overlay?.classList.remove('libra-visible')
    if (overlay) {
      overlay.innerHTML = ''
    }
  }

  if (!overlay.dataset.libraBound) {
    overlay.dataset.libraBound = 'true'
    overlay.addEventListener('click', closeOverlay)
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && overlay?.classList.contains('libra-visible')) {
        closeOverlay()
      }
    })
  }

  images.forEach((img) => {
    if (img.dataset.libraReady) {
      return
    }
    img.dataset.libraReady = 'true'
    img.setAttribute('data-libra', '')
    img.addEventListener('click', () => {
      if (!overlay) {
        return
      }
      const zoomImg = document.createElement('img')
      zoomImg.src = img.currentSrc || img.src
      zoomImg.alt = img.alt
      overlay.replaceChildren(zoomImg)
      overlay.classList.add('libra-visible')
    })
  })
}

export function initBackToTop(): void {
  const bar = document.querySelector<HTMLButtonElement>('[data-back-to-top]')
  if (!bar || bar.dataset.ready) {
    return
  }
  bar.dataset.ready = 'true'

  let lastScrollY = window.scrollY
  let shown = false

  const setVisible = (visible: boolean) => {
    if (shown === visible) {
      return
    }
    shown = visible
    bar.classList.toggle('is-visible', visible)
    if (visible) {
      bar.classList.remove('animate-head-shake')
      void bar.offsetWidth
      bar.classList.add('animate-head-shake')
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY
      if (y < 420) {
        setVisible(false)
      }
      else if (y < lastScrollY - 12) {
        setVisible(true)
      }
      else if (y > lastScrollY + 24) {
        setVisible(false)
      }
      lastScrollY = y
    },
    { passive: true },
  )

  bar.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  })
}

export function initCopyTriggers(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-copy-text]').forEach((button) => {
    if (button.dataset.copyReady) {
      return
    }
    button.dataset.copyReady = 'true'
    const labelEl = button.querySelector<HTMLElement>('.social-inline-label') ?? button
    const originalText = labelEl.textContent || ''
    let timer: number | undefined

    button.addEventListener('click', async () => {
      const value = button.dataset.copyText
      if (!value) {
        return
      }
      const copiedLabel = button.dataset.copiedLabel || '已复制'
      const ok = await navigator.clipboard.writeText(value).then(
        () => true,
        () => false,
      )
      labelEl.textContent = ok ? `${copiedLabel} (${value})` : '复制失败'
      if (timer) {
        window.clearTimeout(timer)
      }
      timer = window.setTimeout(() => {
        labelEl.textContent = originalText
      }, 2000)
    })
  })
}

export function initInteractionControls(): void {
  // Article reaction pill (localStorage persisted)
  document.querySelectorAll<HTMLButtonElement>('[data-updoot-btn]').forEach((btn) => {
    if (btn.dataset.ready) {
      return
    }
    btn.dataset.ready = 'true'
    const key = `keita.updoot.${btn.dataset.updootBtn}`
    const countEl = btn.querySelector<HTMLElement>('[data-updoot-count]')
    const base = Number.parseInt(btn.dataset.baseCount || '1', 10)
    let active = false
    try {
      active = localStorage.getItem(key) === '1'
    }
    catch {
      active = false
    }

    const sync = () => {
      btn.setAttribute('aria-pressed', active ? 'true' : 'false')
      btn.classList.toggle('is-active', active)
      if (countEl) {
        countEl.textContent = String(active ? base + 1 : base)
      }
    }

    sync()
    btn.addEventListener('click', () => {
      active = !active
      try {
        if (active) {
          localStorage.setItem(key, '1')
        }
        else {
          localStorage.removeItem(key)
        }
      }
      catch {
        // Ignore storage error
      }
      sync()
    })
  })

  // Dismissible #interaction-note
  const note = document.querySelector<HTMLElement>('[data-interaction-note]')
  const closeBtn = note?.querySelector<HTMLButtonElement>('[data-close-note]')
  if (note && closeBtn && !closeBtn.dataset.ready) {
    closeBtn.dataset.ready = 'true'
    try {
      if (localStorage.getItem('keita.closeInteractionNote') === '1') {
        note.hidden = true
      }
    }
    catch {
      // Ignore storage error
    }
    closeBtn.addEventListener('click', () => {
      note.hidden = true
      try {
        localStorage.setItem('keita.closeInteractionNote', '1')
      }
      catch {
        // Ignore storage error
      }
    })
  }
}

export function initVenin(): void {
  initThemeToggle()
  initTocSpy()
  initLibraLightbox()
  initBackToTop()
  initCopyTriggers()
  initInteractionControls()
}
