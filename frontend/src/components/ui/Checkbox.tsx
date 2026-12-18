import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cx } from '@/lib/cx';

interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
}

export const Checkbox = forwardRef<HTMLInputElement, ToggleProps>(function Checkbox({ label, className, ...rest }, ref) {
  return (
    <label className={cx('toggle', className)}>
      <input ref={ref} type="checkbox" className="checkbox" {...rest} />
      <svg className="checkbox__tick" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4.2 4.2L18.5 7.5" pathLength="1" /></svg>
      <span>{label}</span>
    </label>
  );
});

/** On and off setting. The knob is a nut that turns as it slides. */
export const Switch = forwardRef<HTMLInputElement, ToggleProps>(function Switch({ label, className, ...rest }, ref) {
  return (
    <label className={cx('toggle', className)}>
      <span className="switch">
        <input ref={ref} type="checkbox" role="switch" className="switch__input" {...rest} />
        <svg className="switch__knob" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 1.5 21.1 6.75v10.5L12 22.5 2.9 17.25V6.75z" />
          <circle cx="12" cy="12" r="3.8" />
        </svg>
      </span>
      <span>{label}</span>
    </label>
  );
});
