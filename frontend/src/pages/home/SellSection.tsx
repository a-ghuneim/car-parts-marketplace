import { animate, m, useMotionValue, useReducedMotion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Input, SegmentedControl } from '@/components/ui';
import { dashboardPath, useSession } from '@/context/Session';
import { money } from '@/lib/format';
import type { ListingDraft } from '@/types';

const conditions = [
  { value: 'NEW', label: 'New' },
  { value: 'USED', label: 'Used' },
] as const;

/** Invites sellers in: fill in three details and the hanging tag writes itself. */
export default function SellSection() {
  const navigate = useNavigate();
  const { state: session } = useSession();
  const reduceMotion = useReducedMotion();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState<ListingDraft['condition']>('USED');
  const tilt = useMotionValue(0);

  const swing = (push: number) => {
    if (reduceMotion) return;
    animate(tilt, 0, { type: 'spring', stiffness: 46, damping: 2.6, velocity: push });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (dashboardPath(session.data) === '/dashboard') {
      const listingDraft: ListingDraft = { name: name.trim(), price, condition };
      navigate('/dashboard/listings/new', { state: { listingDraft } });
    } else {
      navigate('/sell');
    }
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
            min="0.01"
            max="99999999.99"
            step="0.01"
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
        <Button type="submit" size="lg" disabled={session.status === 'loading'}>Start this listing</Button>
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
