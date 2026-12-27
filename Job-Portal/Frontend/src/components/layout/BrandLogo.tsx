// Renders the pure RozgarHub bilingual wordmark (रोज़गारHub with accent dot).
type BrandLogoProps = {
  size?: 'sm' | 'md' | 'lg'
  inverted?: boolean
  showMark?: boolean
  className?: string
}

const sizeClasses: Record<
  NonNullable<BrandLogoProps['size']>,
  { text: string; dot: string }
> = {
  sm: {
    text: 'text-[19px]',
    dot: 'size-1.5',
  },
  md: {
    text: 'text-[23px]',
    dot: 'size-2',
  },
  lg: {
    text: 'text-[29px]',
    dot: 'size-2.5',
  },
}

export function BrandLogo({
  size = 'md',
  inverted = false,
  className = '',
}: BrandLogoProps) {
  const styles = sizeClasses[size]

  return (
    <span
      className={`inline-flex items-baseline whitespace-nowrap select-none leading-none tracking-[-0.03em] ${styles.text} ${className}`}
      aria-label="RozgarHub"
    >
      <span
        className={`font-devanagari font-bold ${
          inverted ? 'text-ink-fg' : 'text-text'
        }`}
      >
        रोज़गार
      </span>
      <span
        className={`font-black ${
          inverted ? 'text-accent-light' : 'text-accent-text'
        }`}
      >
        Hub
      </span>
      <span
        aria-hidden="true"
        className={`ml-0.5 inline-block shrink-0 rounded-full transition-transform duration-200 group-hover:scale-125 ${
          inverted ? 'bg-accent-light' : 'bg-accent'
        } ${styles.dot}`}
      />
    </span>
  )
}
