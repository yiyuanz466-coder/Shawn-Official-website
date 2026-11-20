import type { AnchorHTMLAttributes, ImgHTMLAttributes } from 'react'
import { Link } from 'react-router'
import type { MDXComponents } from 'mdx/types'
import { useProjectAsset } from '../content/ProjectContext'
import { BeforeAfter } from './BeforeAfter/BeforeAfter'
import { Callout } from './Callout/Callout'
import { Figure } from './Figure/Figure'
import { MetricRow } from './MetricRow/MetricRow'
import { Slide, SlideDeck } from './SlideDeck/SlideDeck'
import { Video } from './Video/Video'

/** Markdown 圖片 ![說明](images/x.jpg) 也支援相對路徑。 */
function MarkdownImage({ src, alt = '', ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  const url = useProjectAsset(typeof src === 'string' ? src : undefined)
  return <img {...rest} src={url ?? (typeof src === 'string' ? src : undefined)} alt={alt} loading="lazy" decoding="async" />
}

/** 站內連結（例如 [案例](/zh/work/openhci-2026)）交給 router，部署在子路徑（GitHub Pages）時也能正確連結。 */
function MarkdownLink({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  if (href && /^\/(?!\/)/.test(href)) return <Link to={href} {...rest} />
  return <a href={href} {...rest} />
}

export const mdxComponents: MDXComponents = {
  Figure,
  BeforeAfter,
  MetricRow,
  Callout,
  Video,
  SlideDeck,
  Slide,
  img: MarkdownImage,
  a: MarkdownLink,
}
