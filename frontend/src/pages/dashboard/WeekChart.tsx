import { useState, type CSSProperties } from 'react';
import { SegmentedControl } from '@/components/ui';
import { cx } from '@/lib/cx';
import { money } from '@/lib/format';

interface DayTotal {
  date: string;
  sales: number;
  orders: number;
}

type Metric = 'sales' | 'orders';

const metrics = [
  { value: 'sales', label: 'Sales' },
  { value: 'orders', label: 'Orders' },
] as const;

const show = (metric: Metric, value: number) => (metric === 'sales' ? money(value) : String(value));
/** Reads "2026-12-17" as that day here, not as midnight in London */
const toDay = (date: string) => new Date(date.length === 10 ? `${date}T00:00` : date);
const dayName = (date: string, weekday: 'short' | 'long') => toDay(date).toLocaleDateString('en-GB', { weekday });

const isToday = (date: string) => toDay(date).toDateString() === new Date().toDateString();

/** Rounds the top of the scale up to a tidy number that divides evenly into four */
function niceMax(value: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(value, 4) / 4));
  const tidy = [1, 2, 2.5, 5, 10].find((n) => n * step * 4 >= value && Number.isInteger(n * step)) ?? 10;
  return tidy * step * 4;
}

/** Daily totals for the last week, as columns. Hover or tab to a day for its figure. */
export default function WeekChart({ days }: { days: DayTotal[] }) {
  const [metric, setMetric] = useState<Metric>('sales');
  const values = days.map((day) => day[metric]);
  const total = values.reduce((sum, value) => sum + value, 0);
  const max = niceMax(Math.max(...values));
  const best = values.indexOf(Math.max(...values));
  const title = metric === 'sales' ? 'Sales, last 7 days' : 'Orders, last 7 days';

  return (
    <>
      <div className="week__head">
        <div>
          <h2>{title}</h2>
          <p key={metric} className="week__total">{show(metric, total)}</p>
        </div>
        <SegmentedControl label="Figure to show" hideLabel options={metrics} value={metric} onChange={setMetric} />
      </div>

      <div className="week" role="group" aria-label={title}>
        <div className="week__grid" aria-hidden="true">
          {[1, 0.75, 0.5, 0.25, 0].map((share) => <span key={share}>{show(metric, max * share)}</span>)}
        </div>
        <ol className="week__days">
          {days.map((day, index) => {
            const value = day[metric];
            return (
              <li
                key={day.date}
                className={cx('week__day', index === best && value > 0 && 'is-best', isToday(day.date) && 'is-today')}
                style={{ '--value': value / max, '--i': index } as CSSProperties}
                tabIndex={0}
                aria-label={`${dayName(day.date, 'long')}: ${show(metric, value)}`}
              >
                <span className="week__plot">
                  <span className="week__bar" />
                  <span className="week__value">{show(metric, value)}</span>
                </span>
                <span className="week__name">{isToday(day.date) ? 'Today' : dayName(day.date, 'short')}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </>
  );
}
