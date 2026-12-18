import { useScroll, useSpring, useTransform } from 'motion/react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ExplodedWheel from '@/components/illustrations/exploded-wheel/ExplodedWheel';
import { PART_LINKS } from '@/components/illustrations/exploded-wheel/partLinks';
import { Button } from '@/components/ui';
import { BRAND } from '@/config/brand';
import VehiclePicker from './VehiclePicker';

export default function Hero() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [assembled, setAssembled] = useState(false);

  // Scrolling past the drawing bolts the wheel back together
  const { scrollYProgress } = useScroll({ target: stageRef, offset: ['center center', 'end start'] });
  const closing = useTransform(scrollYProgress, [0.06, 0.62], [0, 1]);
  const progress = useSpring(closing, { stiffness: 140, damping: 26 });

  // "Find the part." and "Fit the car." each get their own line
  const lines = BRAND.tagline.split(/(?<=\.)\s/);

  return (
    <section className="hero on-brand">
      <div className="container hero__intro">
        <h1 className="hero__title">
          {lines.map((line) => <span key={line}>{line} </span>)}
        </h1>
        <VehiclePicker />
      </div>

      <div className="hero__stage" ref={stageRef}>
        <ExplodedWheel assembled={assembled} progress={progress} />
        <div className="container hero__controls">
          <Button variant="dark" size="sm" onClick={() => setAssembled((v) => !v)}>
            {assembled ? 'Take it apart' : 'Put it together'}
          </Button>
        </div>
      </div>

      <ul className="container hero__parts" aria-label="Parts in the drawing">
        {Object.values(PART_LINKS).map((part) => (
          <li key={part.text}><Link to={part.url}>{part.text}</Link></li>
        ))}
      </ul>
    </section>
  );
}
