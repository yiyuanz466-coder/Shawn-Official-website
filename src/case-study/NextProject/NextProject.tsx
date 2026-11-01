import { Link } from 'react-router'
import type { CardTone } from '../../styles/tokens'
import { Icon } from '../../ui/Icon/Icon'
import styles from './NextProject.module.css'

type NextProjectProps = { href: string; reloadDocument?: boolean; label: string; title: string; tone: CardTone }

export function NextProject({ href, reloadDocument, label, title, tone }: NextProjectProps) {
  return (
    <Link to={href} reloadDocument={reloadDocument} className={styles.next} data-tone={tone}>
      <div>
        <p className={styles.label}>{label}</p>
        <p className={styles.title}>{title}</p>
      </div>
      <span className={styles.arrow}>
        <Icon name="arrowRight" />
      </span>
    </Link>
  )
}
