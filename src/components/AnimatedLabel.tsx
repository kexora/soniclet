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
 * inside a size-locked container so switching languages never shifts button geometry
 * or text dimensions.
 */
export function AnimatedLabel({
  transitionKey,
  text,
  compactText,
  className = '',
  align = 'center',
}: AnimatedLabelProps) {
  const justifyClass = align === 'left' ? 'justify-start text-left' : 'justify-center text-center';

  return (
    <span
      className={`relative inline-flex items-center ${justifyClass} flex-1 min-w-0 overflow-hidden`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={transitionKey}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className={`block w-full truncate leading-[1.7] py-0.5 will-change-[transform,opacity] ${className}`}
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
