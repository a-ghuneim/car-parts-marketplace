import { forwardRef, type TextareaHTMLAttributes } from 'react';
import FormField, { type FieldProps } from './FormField';

type TextareaProps = FieldProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, keyof FieldProps>;

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, required, className, rows = 4, ...rest },
  ref,
) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} className={className}>
      {(a11y) => <textarea ref={ref} rows={rows} className="control" {...a11y} {...rest} />}
    </FormField>
  );
});

export default Textarea;
