import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LOGO_PATHS } from './logoPaths';

// Switch between 'monogram' | 'robot' | 'orbit' by changing this single constant
export const LOGO_VARIANT = 'monogram';

const PALETTE = {
  plum: '#1E1630',
  violet: '#6644EB',
  pink: '#F7A8D0',
  cream: '#F6F1FB',
  teal: '#3DDBC2',
};

export default function Logo({
  variant = 'mark',
  tone = 'auto',
  interactive = false,
  className = '',
  logoVariant = LOGO_VARIANT,
}) {
  const prefersReduced = useReducedMotion();
  const [hovered, setHovered] = useState(false);

  const isCream = tone === 'cream';
  const isMonoPlum = tone === 'plum';
  const isMono = isCream || isMonoPlum;

  const cPrimary = isCream ? PALETTE.cream : isMonoPlum ? PALETTE.plum : 'currentColor';
  const cViolet = isMono ? cPrimary : PALETTE.violet;
  const cPink = isMono ? cPrimary : PALETTE.pink;
  const cTeal = isMono ? cPrimary : PALETTE.teal;

  const isWordmark = variant === 'wordmark';
  const vw = isWordmark ? LOGO_PATHS.wordmark.width : 64;

  const canAnimate = interactive && !prefersReduced;

  const renderMark = () => {
    if (logoVariant === 'monogram') {
      const { a, s, dot } = LOGO_PATHS.monogram;
      return (
        <g>
          <path d={a} fill={cPrimary} />
          <motion.g
            style={{ transformOrigin: '42px 32px' }}
            animate={canAnimate && hovered ? { rotate: -6, x: 0.6 } : { rotate: 0, x: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
          >
            <path d={s} fill={cViolet} />
          </motion.g>
          <motion.circle
            cx={dot.cx}
            cy={dot.cy}
            r={dot.r}
            fill={cPink}
            animate={canAnimate && hovered ? { y: [0, -5.5, 0] } : { y: 0 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          />
        </g>
      );
    }

    if (logoVariant === 'orbit') {
      const { ring, s, dot } = LOGO_PATHS.orbit;
      return (
        <g>
          <circle
            cx={ring.cx}
            cy={ring.cy}
            r={ring.r}
            fill="none"
            stroke={cViolet}
            strokeWidth="3.6"
          />
          <path d={s} fill={cPrimary} />
          <motion.g
            style={{ transformOrigin: `${ring.cx}px ${ring.cy}px` }}
            animate={canAnimate && hovered ? { rotate: 360 } : { rotate: 0 }}
            transition={{ duration: 0.85, ease: [0.4, 0, 0.2, 1] }}
          >
            {!isMono && (
              <circle
                cx={dot.cx}
                cy={dot.cy}
                r={dot.r + 1.5}
                fill={PALETTE.cream}
                fillOpacity="0.72"
              />
            )}
            <circle cx={dot.cx} cy={dot.cy} r={dot.r} fill={cPink} />
          </motion.g>
        </g>
      );
    }

    // logoVariant === 'robot'
    return (
      <g>
        <line
          x1="32"
          y1="18"
          x2="32"
          y2="10.5"
          stroke={cPrimary}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <motion.circle
          cx="32"
          cy="8.2"
          r={isMono ? 3.7 : 3.8}
          fill={cTeal}
          stroke={isMono ? undefined : PALETTE.plum}
          strokeWidth={isMono ? 0 : 2.3}
          style={{ transformOrigin: '32px 8.2px' }}
          animate={
            canAnimate && hovered
              ? { opacity: [1, 0.28, 1], scale: [1, 1.24, 1] }
              : { opacity: 1, scale: 1 }
          }
          transition={{ duration: 0.48, ease: 'easeInOut' }}
        />
        <rect
          x="11"
          y="18"
          width="42"
          height="36"
          rx="11.5"
          fill={isMono ? 'none' : cViolet}
          stroke={cPrimary}
          strokeWidth={isMono ? 3.6 : 3.4}
        />
        <motion.g
          animate={canAnimate && hovered ? { x: [0, 2.4, 0] } : { x: 0 }}
          transition={{ duration: 0.46, ease: 'easeInOut' }}
        >
          <circle cx="24.5" cy="33" r="3.9" fill={isMono ? cPrimary : PALETTE.cream} />
          <circle cx="39.5" cy="33" r="3.9" fill={isMono ? cPrimary : PALETTE.cream} />
        </motion.g>
        <line
          x1="22.5"
          y1="43"
          x2="35"
          y2="43"
          stroke={isMono ? cPrimary : PALETTE.cream}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="43.5" cy="42.5" r="3.1" fill={cPink} />
      </g>
    );
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${vw} 64`}
      fill="none"
      aria-hidden="true"
      onPointerEnter={(e) => {
        if (interactive && e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => {
        if (interactive) setHovered(false);
      }}
      className={className}
    >
      {renderMark()}
      {isWordmark && <path d={LOGO_PATHS.wordmark.d} fill={cPrimary} />}
    </svg>
  );
}
