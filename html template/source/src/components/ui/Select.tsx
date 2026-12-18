import { forwardRef, type SelectHTMLAttributes } from 'react';
import FormField, { type FieldProps } from './FormField';
import Icon from './Icon';

export interface Option {
  value: string;
  label: string;
}

interface SelectProps extends FieldProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, keyof FieldProps> {
  /** Plain strings work when the value and the label are the same */
  options: readonly (Option | string)[];
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, required, className, options, placeholder, ...rest },
  ref,
) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} className={className}>
      {(a11y) => (
        <>
          <select ref={ref} className="control control--select" {...a11y} {...rest}>
            {placeholder && <option value="">{placeholder}</option>}
            {options.map((option) => {
              const { value, label: text } = typeof option === 'string' ? { value: option, label: option } : option;
              return <option key={value} value={value}>{text}</option>;
            })}
          </select>
          <span className="field__chevron"><Icon name="chevronDown" /></span>
        </>
      )}
    </FormField>
  );
});

export default Select;
