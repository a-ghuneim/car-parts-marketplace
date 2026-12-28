import { m, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';
import { springSeat } from '@/lib/motion';

const NUT_SIZE = 18;
const DEGREES_PER_PX = 360 / (NUT_SIZE * Math.PI);
const ITEM = '[data-rail]';
const ACTIVE = '[data-rail][aria-expanded="true"], [data-rail][aria-current="page"]';

interface NutRailProps {
  /** Positioned element that holds the links. Mark each link with data-rail. */
  containerRef: RefObject<HTMLElement>;
  orientation?: 'horizontal' | 'vertical';
}

/**
 * The line that runs along the navbar and sidebar, with a nut threaded on it.
 * The nut rolls to the link under the pointer, then back to the current page.
 */
export default function NutRail({ containerRef, orientation = 'horizontal' }: NutRailProps) {
  const vertical = orientation === 'vertical';
  const position = useSpring(0, springSeat);
  const rotate = useTransform(position, (value) => value * DEGREES_PER_PX);
  const reduceMotion = useReducedMotion();
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);
  const placed = useRef(false);

  const moveTo = useCallback(
    (item: Element | null | undefined, instant = false) => {
      const container = containerRef.current;
      if (!container || !item) {
        setVisible(false);
        placed.current = false;
        return;
      }
      const box = container.getBoundingClientRect();
      const target = item.getBoundingClientRect();
      const centre = vertical ? target.top - box.top + target.height / 2 : target.left - box.left + target.width / 2;
      if (instant || reduceMotion || !placed.current) position.jump(centre);
      else position.set(centre);
      placed.current = true;
      setVisible(true);
    },
    [containerRef, position, reduceMotion, vertical],
  );

  const toActive = useCallback(
    (instant = false) => moveTo(containerRef.current?.querySelector(ACTIVE), instant),
    [containerRef, moveTo],
  );

  useLayoutEffect(() => toActive(), [pathname, toActive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const follow = (event: Event) => {
      const item = (event.target as Element).closest(ITEM);
      if (item) moveTo(item);
    };
    const settle = () => toActive();
    const resize = new ResizeObserver(() => toActive(true));
    const navigationChanges = new MutationObserver(settle);

    resize.observe(container);
    // Account links appear after the session loads, even when the page URL stays the same.
    navigationChanges.observe(container, {
      subtree: true,
      childList: true,
      attributeFilter: ['aria-current', 'aria-expanded'],
    });
    container.addEventListener('pointerover', follow);
    container.addEventListener('focusin', follow);
    container.addEventListener('pointerleave', settle);
    container.addEventListener('focusout', settle);
    return () => {
      resize.disconnect();
      navigationChanges.disconnect();
      container.removeEventListener('pointerover', follow);
      container.removeEventListener('focusin', follow);
      container.removeEventListener('pointerleave', settle);
      container.removeEventListener('focusout', settle);
    };
  }, [containerRef, moveTo, toActive]);

  return (
    <span className={`nut-rail nut-rail--${orientation}`} aria-hidden="true">
      <m.span className="nut-rail__slide" style={vertical ? { y: position } : { x: position }}>
        <m.svg
          className="nut-rail__nut"
          viewBox="0 0 24 24"
          width={NUT_SIZE}
          height={NUT_SIZE}
          style={{ rotate }}
          initial={false}
          animate={{ scale: visible ? 1 : 0 }}
          transition={{ duration: 0.18 }}
        >
          <path d="M12 1 21.5 6.5v11L12 23l-9.5-5.5v-11z" />
          <circle cx="12" cy="12" r="4.2" />
        </m.svg>
      </m.span>
    </span>
  );
}
