import type { ReactNode } from 'react'
import { useInView } from '../hooks/useInView'

type Props = {
  children: ReactNode
  className?: string
  once?: boolean
}

export function Reveal({ children, className, once = true }: Props) {
  const { ref, inView } = useInView<HTMLDivElement>({ once })
  const classes = ['reveal', inView ? 'isVisible' : '', className ?? '']
    .filter(Boolean)
    .join(' ')

  return (
    <div ref={ref} className={classes}>
      {children}
    </div>
  )
}

