import { animate, m, useMotionValue, useReducedMotion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, SegmentedControl } from '@/components/ui';
import { money } from '@/lib/format';

const conditions = [
  { value: 'new', label: 'New' },
  { value: 'used', label: 'Used' },
  { value: 'refurbished', label: 'Refurbished' },
] as const;

type Condition = (typeof conditions)[number]['value'];

/** Invites sellers in: fill in three details and the hanging tag writes itself. */
export default function SellSection() {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState<Condition>('used');
  const tilt = useMotionValue(0);

  const swing = (push: number) => {
    if (reduceMotion) return;
    animate(tilt, 0, { type: 'spring', stiffness: 46, damping: 2.6, velocity: push });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    // The sell page can read these from useLocation().state to pre-fill the listing form
    navigate('/sell', { state: { name, price, condition } });
  };

  const amount = Number(price);

  return (
    <section className="container sell">
      <form className="sell__form" onSubmit={onSubmit}>
        <h2>Someone needs the part on your shelf</h2>
        <p className="lead">Write the tag, then finish the listing with photos and the cars it fits.</p>
        <Input
          label="Part name"
          maxLength={36}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            swing(event.target.value.length % 2 ? 60 : -60);
          }}
        />
        <div className="sell__pair">
          <Input
            label="Price"
            type="number"
            min="0"
            inputMode="decimal"
            unit="USD"
            value={price}
            onChange={(event) => {
              setPrice(event.target.value);
              swing(75);
            }}
          />
          <SegmentedControl
            label="Condition"
            options={conditions}
            value={condition}
            onChange={(next) => {
              setCondition(next);
              swing(-110);
            }}
          />
        </div>
        <Button type="submit" size="lg">Start this listing</Button>
      </form>

      <div className="sell__display" aria-hidden="true">
        <m.div className="tag" style={{ rotate: tilt }} onPointerEnter={(event) => swing(event.movementX >= 0 ? -140 : 140)}>
          <svg className="tag__wire" viewBox="0 0 40 120"><path d="M20 0v84c-9 4-9 22 0 26 9-4 9-22 0-26" /></svg>
          <div className="tag__card">
            <p className="tag__name">{name || 'Part name'}</p>
            <p className="tag__condition">{conditions.find((c) => c.value === condition)?.label}</p>
            <p className="tag__price">{money(Math.max(amount, 0))}</p>
          </div>
        </m.div>
      </div>
    </section>
  );
}
