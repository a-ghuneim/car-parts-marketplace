import { useId, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import Icon from './Icon';

/** Props shared by every form control in the app */
export interface FieldProps {
  label?: string;
  hint?: string;
  /** Validation message. Replaces the hint and marks the control as invalid. */
  error?: string;
  required?: boolean;
  className?: string;
}

export interface ControlA11yProps {
  id: string;
  required?: boolean;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}

interface FormFieldProps extends FieldProps {
  /** Receives the ids that tie the control to its label and messages */
  children: (a11y: ControlA11yProps) => ReactNode;
}

/** Label, hint and error around a control. Input, Select and Textarea are built on it. */
export default function FormField({ label, hint, error, required, className, children }: FormFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className={cx('field', error && 'field--error', className)}>
      {label && (
        <label className="field__label" htmlFor={id}>
          {label}
          {required && <span className="field__required" aria-hidden="true"> *</span>}
        </label>
      )}
      <div className="field__control">
        {children({
          id,
          required,
          'aria-describedby': message ? messageId : undefined,
          'aria-invalid': error ? true : undefined,
        })}
      </div>
      {message && (
        <p key={message} id={messageId} className={error ? 'field__error' : 'field__hint'} role={error ? 'alert' : undefined}>
          {error && <Icon name="alert" size={16} />}
          {message}
        </p>
      )}
    </div>
  );
}
