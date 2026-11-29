import { AnimatePresence, motion } from 'motion/react';

interface AnimatedLabelProps {
  /** Unique key that triggers a smooth fade + vertical slide when changed */
  transitionKey: string;
  /** Default / full label text (shown on sm+ or all sizes when compactText is omitted) */
  text: string;
  /** Optional concise text for compact mobile screens (< sm) so labels never truncate awkwardly */
  compactText?: string;
  className?: string;
  align?: 'center' | 'left';
}

/**
 * Renders a single-line button/dropdown label whose text smoothly fades and slides
 * inside a size-locked button so switching languages never shifts button geometry
 * or separates the icon from its label.
 */
export function AnimatedLabel({
  transitionKey,
  text,
  compactText,
  className = '',
  align = 'center',
}: AnimatedLabelProps) {
  const alignClass = align === 'left' ? 'text-left' : 'text-center';

  return (
    <span className={`relative inline-flex items-center min-w-0 overflow-hidden ${alignClass}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={transitionKey}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className={`block truncate leading-[1.65] py-0.5 will-change-[transform,opacity] ${className}`}
        >
          {compactText ? (
            <>
              <span className="sm:hidden">{compactText}</span>
              <span className="hidden sm:inline">{text}</span>
            </>
          ) : (
            text
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
