import { Children, isValidElement, useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { useProjectAsset } from '../../content/ProjectContext'
import { useI18n } from '../../i18n/useI18n'
import { Icon } from '../../ui/Icon/Icon'
import styles from './SlideDeck.module.css'

type SlideProps = {
  /** 相對於案例資料夾的路徑，例如 "images/slide-01.webp"（建議 16:9、寬 1920px） */
  src: string
  /** 這張投影片傳達的內容（給螢幕閱讀器，也是圖片載入失敗時的替代文字） */
  alt: string
}

/** 只用來在 MDX 裡列出投影片，實際畫面由 SlideDeck 負責。 */
export function Slide(_: SlideProps) {
  return null
}

type SlideDeckProps = {
  children: ReactNode
  /** 選填：原始簡報 PDF，例如 "images/deck.pdf"，會顯示下載按鈕 */
  pdf?: string
  /** 選填：下載時的檔名 */
  pdfName?: string
  caption?: string
}

const NEXT_KEYS = ['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter']
const PREV_KEYS = ['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace']
/** 不在簡報模式時只接管左右鍵，上下鍵與空白鍵留給頁面捲動 */
const INLINE_KEYS = ['ArrowRight', 'ArrowLeft', 'Home', 'End']
const IDLE_MS = 2500

/**
 * 案例中的投影片：可以用按鈕、縮圖、← → 鍵或滑動切換；「簡報模式」會全螢幕播放，
 * 支援簡報筆（PageUp / PageDown），點畫面左側上一張、右側下一張。
 */
export function SlideDeck({ children, pdf, pdfName, caption }: SlideDeckProps) {
  const { t } = useI18n()
  const text = t.case.deck
  const slides = Children.toArray(children)
    .filter(isValidElement)
    .map((child) => child.props as Partial<SlideProps>)
    .filter((props): props is SlideProps => typeof props.src === 'string')
  const total = slides.length
  const pdfUrl = useProjectAsset(pdf)

  const rootRef = useRef<HTMLElement>(null)
  const [index, setIndex] = useState(0)
  const [presenting, setPresenting] = useState(false)
  const [idle, setIdle] = useState(false)
  const swipeStart = useRef<number | null>(null)
  const swiped = useRef(false)

  const go = useCallback((n: number) => setIndex(Math.max(0, Math.min(total - 1, n))), [total])
  const step = useCallback((delta: number) => setIndex((i) => Math.max(0, Math.min(total - 1, i + delta))), [total])

  const exit = useCallback(() => {
    setPresenting(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }, [])

  const enter = () => {
    setPresenting(true)
    rootRef.current?.focus({ preventScroll: true })
    // 不支援全螢幕 API 的裝置（例如 iPhone）仍會以鋪滿視窗的方式播放
    rootRef.current?.requestFullscreen?.().catch(() => {})
  }

  const handleKey = useCallback(
    (key: string, all: boolean): boolean => {
      if (!all && !INLINE_KEYS.includes(key)) return false
      if (NEXT_KEYS.includes(key)) step(1)
      else if (PREV_KEYS.includes(key)) step(-1)
      else if (key === 'Home') go(0)
      else if (key === 'End') go(total - 1)
      else if (key === 'Escape') exit()
      else return false
      return true
    },
    [step, go, exit, total],
  )

  // 簡報模式：整頁接管鍵盤（焦點不一定在投影片上），並鎖住背後頁面的捲動
  useEffect(() => {
    if (!presenting) return
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (handleKey(event.key, true)) event.preventDefault()
    }
    const root = document.documentElement
    const overflow = root.style.overflow
    root.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    return () => {
      root.style.overflow = overflow
      document.removeEventListener('keydown', onKey)
    }
  }, [presenting, handleKey])

  // 使用者按 Esc 或瀏覽器的方式離開全螢幕時，同步結束簡報模式
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setPresenting(false)
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // 簡報模式中滑鼠靜止一段時間後，隱藏控制列與游標
  useEffect(() => {
    if (!presenting) {
      setIdle(false)
      return
    }
    let timer = window.setTimeout(() => setIdle(true), IDLE_MS)
    const wake = () => {
      setIdle(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setIdle(true), IDLE_MS)
    }
    document.addEventListener('pointermove', wake)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('pointermove', wake)
    }
  }, [presenting])

  if (total === 0) return null

  const onInlineKey = (event: KeyboardEvent) => {
    if (presenting || event.altKey || event.ctrlKey || event.metaKey) return
    if (handleKey(event.key, false)) event.preventDefault()
  }

  const onPointerDown = (event: PointerEvent) => {
    swipeStart.current = event.pointerType === 'mouse' ? null : event.clientX
  }
  const onPointerUp = (event: PointerEvent) => {
    if (swipeStart.current === null) return
    const dx = event.clientX - swipeStart.current
    swipeStart.current = null
    if (Math.abs(dx) < 40) return
    swiped.current = true
    step(dx < 0 ? 1 : -1)
  }
  const onStageClick = (event: MouseEvent<HTMLDivElement>) => {
    if (swiped.current) {
      swiped.current = false
      return
    }
    if (!presenting) return
    const { left, width } = event.currentTarget.getBoundingClientRect()
    step(event.clientX - left < width / 3 ? -1 : 1)
  }

  const status = text.status.replace('{n}', String(index + 1)).replace('{total}', String(total))

  return (
    <figure
      ref={rootRef}
      className={styles.deck}
      data-wide
      data-presenting={presenting || undefined}
      data-idle={(presenting && idle) || undefined}
      aria-roledescription="carousel"
      aria-label={text.label}
      tabIndex={-1}
      onKeyDown={onInlineKey}
    >
      <div
        className={styles.stage}
        tabIndex={presenting ? -1 : 0}
        aria-label={status}
        onClick={onStageClick}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeStart.current = null)}
      >
        {slides.map((slide, i) => (
          <SlideImage key={slide.src} {...slide} active={i === index} />
        ))}
        <div className={styles.progress} aria-hidden="true">
          <span style={{ width: `${((index + 1) / total) * 100}%` }} />
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.nav}>
          <button type="button" className={styles.iconButton} onClick={() => step(-1)} disabled={index === 0} aria-label={text.prev}>
            <Icon name="arrowLeft" size={18} />
          </button>
          <span className={styles.counter} aria-hidden="true">
            {index + 1} / {total}
          </span>
          <button type="button" className={styles.iconButton} onClick={() => step(1)} disabled={index === total - 1} aria-label={text.next}>
            <Icon name="arrowRight" size={18} />
          </button>
        </div>
        {presenting && <span className={styles.hint}>{text.hint}</span>}
        <div className={styles.actions}>
          {pdfUrl && !presenting && (
            <a className={styles.textButton} href={pdfUrl} download={pdfName ?? true}>
              <Icon name="download" size={18} />
              {text.download}
            </a>
          )}
          {presenting ? (
            <button type="button" className={styles.textButton} onClick={exit}>
              <Icon name="close" size={18} />
              {text.exit}
            </button>
          ) : (
            <button type="button" className={styles.primaryButton} onClick={enter}>
              <Icon name="expand" size={18} />
              {text.present}
            </button>
          )}
        </div>
      </div>

      {!presenting && total > 1 && (
        <div className={styles.thumbs}>
          {slides.map((slide, i) => (
            <button
              key={slide.src}
              type="button"
              className={styles.thumb}
              onClick={() => go(i)}
              aria-label={text.goTo.replace('{n}', String(i + 1))}
              aria-current={i === index || undefined}
            >
              <SlideThumb src={slide.src} />
              <span className={styles.thumbNumber} aria-hidden="true">
                {i + 1}
              </span>
            </button>
          ))}
        </div>
      )}

      <p className="visually-hidden" aria-live="polite">
        {status}
      </p>
      {caption && !presenting && <figcaption className={styles.caption}>{caption}</figcaption>}
    </figure>
  )
}

/** 投影片檔案不大，全部一起載入，切換時不需要等待 */
function SlideImage({ src, alt, active }: SlideProps & { active: boolean }) {
  const url = useProjectAsset(src)
  return (
    <img
      className={styles.slide}
      data-active={active || undefined}
      src={url}
      alt={alt}
      aria-hidden={!active || undefined}
      decoding="async"
      draggable={false}
    />
  )
}

function SlideThumb({ src }: { src: string }) {
  const url = useProjectAsset(src)
  return <img className={styles.thumbImage} src={url} alt="" decoding="async" draggable={false} />
}
