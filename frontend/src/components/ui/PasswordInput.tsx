import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import FormField, { type FieldProps } from './FormField';
import IconButton from './IconButton';

type PasswordInputProps = FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, keyof FieldProps | 'type'>;

/** Password box with a show and hide button. */
const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { label = 'Password', hint, error, required, className, ...rest },
  ref,
) {
  const [visible, setVisible] = useState(false);

  return (
    <FormField label={label} hint={hint} error={error} required={required} className={className}>
      {(a11y) => (
        <>
          <input ref={ref} type={visible ? 'text' : 'password'} className="control control--action" {...a11y} {...rest} />
          <IconButton
            className="field__action"
            icon={visible ? 'eyeOff' : 'eye'}
            iconSize={20}
            label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible((v) => !v)}
          />
        </>
      )}
    </FormField>
  );
});

export default PasswordInput;
