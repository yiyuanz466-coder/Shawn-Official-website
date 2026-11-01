/** 系統設定「減少動態效果」時直接跳過去，不做平滑捲動。 */
const behavior = (): ScrollBehavior => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: behavior() })
}

/** 捲動到頁內元素（尊重 CSS scroll-margin-top），並用 replaceState 更新網址 hash，避免路由把它當成新的導覽。 */
export function scrollToElement(el: HTMLElement) {
  el.scrollIntoView({ behavior: behavior(), block: 'start' })
  history.replaceState(history.state, '', `#${el.id}`)
}
