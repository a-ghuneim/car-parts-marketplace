import { animate, m, useInView, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';
import WheelFace, { TYRE_R } from '@/components/illustrations/exploded-wheel/WheelFace';

const SIZE = 132;
const DEGREES_PER_PX = 360 / (SIZE * Math.PI);
const STOP_AT = 0.8; // share of the road's width

/** Rolls in along the footer's top edge the first time it is seen, turning exactly as far as it travels. */
export default function RollingWheel() {
  const roadRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(-SIZE * 1.5);
  const rotate = useTransform(x, (value) => value * DEGREES_PER_PX);
  const inView = useInView(roadRef, { once: true, amount: 0.6 });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const road = roadRef.current;
    if (!road || !inView) return;

    const stop = () => road.clientWidth * STOP_AT - SIZE / 2;
    const roll = reduceMotion ? null : animate(x, stop(), { type: 'spring', stiffness: 22, damping: 8.5, mass: 1.3 });
    if (!roll) x.set(stop());

    const onResize = () => {
      roll?.stop();
      x.set(stop());
    };
    window.addEventListener('resize', onResize);
    return () => {
      roll?.stop();
      window.removeEventListener('resize', onResize);
    };
  }, [inView, reduceMotion, x]);

  return (
    <div ref={roadRef} className="rolling-wheel" aria-hidden="true">
      <m.svg className="rolling-wheel__wheel" viewBox="-232 -232 464 464" width={SIZE} height={SIZE} style={{ x, rotate }}>
        <circle r={TYRE_R} fill="none" />
        <WheelFace />
      </m.svg>
    </div>
  );
}
