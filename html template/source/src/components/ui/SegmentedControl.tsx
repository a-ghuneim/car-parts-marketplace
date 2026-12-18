import { useId, type CSSProperties } from 'react';
import { cx } from '@/lib/cx';
import type { Option } from './Select';

interface SegmentedControlProps<T extends string> {
  label: string;
  options: readonly (Option & { value: T })[];
  value: T;
  onChange: (value: T) => void;
  /** Keep the label for screen readers only */
  hideLabel?: boolean;
  className?: string;
}

/** Pick one of two to four options. Built on radio buttons, so arrow keys work. */
export default function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
  className,
}: SegmentedControlProps<T>) {
  const name = useId();
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const style = { '--count': options.length, '--index': index } as CSSProperties;

  return (
    <fieldset className={cx('segmented', className)}>
      <legend className={hideLabel ? 'visually-hidden' : 'field__label'}>{label}</legend>
      <div className="segmented__track" style={style}>
        <span className="segmented__thumb" aria-hidden="true" />
        {options.map((option) => (
          <label key={option.value} className="segmented__option">
            <input
              type="radio"
              className="visually-hidden"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
