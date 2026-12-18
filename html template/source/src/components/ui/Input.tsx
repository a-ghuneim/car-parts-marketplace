import { forwardRef, type InputHTMLAttributes } from 'react';
import { cx } from '@/lib/cx';
import FormField, { type FieldProps } from './FormField';
import Icon, { type IconName } from './Icon';

export interface InputProps extends FieldProps, Omit<InputHTMLAttributes<HTMLInputElement>, keyof FieldProps> {
  icon?: IconName;
  /** Short unit shown at the end of the box, such as USD or km */
  unit?: string;
}

/** Text-style input: text, email, number, search, tel and so on. */
const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, required, className, icon, unit, type = 'text', ...rest },
  ref,
) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} className={className}>
      {(a11y) => (
        <>
          {icon && <span className="field__icon"><Icon name={icon} /></span>}
          <input ref={ref} type={type} className={cx('control', icon && 'control--icon', unit && 'control--unit')} {...a11y} {...rest} />
          {unit && <span className="field__unit" aria-hidden="true">{unit}</span>}
        </>
      )}
    </FormField>
  );
});

export default Input;
