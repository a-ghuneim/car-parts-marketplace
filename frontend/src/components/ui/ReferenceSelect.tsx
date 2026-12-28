import { useCallback } from 'react';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';
import Button from './Button';
import Select from './Select';

interface ReferenceOption {
  id: number;
  name: string;
}

interface ReferenceSelectProps {
  path: string;
  label: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  required?: boolean;
  placeholder?: string;
  error?: string;
  onChange?: (value: string) => void;
}

export default function ReferenceSelect({ path, label, placeholder, onChange, ...selectProps }: ReferenceSelectProps) {
  const loadOptions = useCallback(async (signal: AbortSignal) => {
    if (!path) {
      return [];
    }

    const response = await api.get<{ data: ReferenceOption[] }>(path, { signal });
    return response.data;
  }, [path]);

  const options = useAsync(loadOptions);
  const prompt = options.status === 'loading' ? 'Loading…' : placeholder ?? `Choose ${label.toLowerCase()}`;
  const choices = options.data?.map((option) => ({ value: String(option.id), label: option.name })) ?? [];

  return (
    <div className="field">
      <Select
        {...selectProps}
        label={label}
        options={choices}
        placeholder={prompt}
        onChange={(event) => onChange?.(event.target.value)}
      />
      {options.error && (
        <div><Button size="sm" variant="ghost" onClick={options.reload}>Retry {label.toLowerCase()}</Button></div>
      )}
    </div>
  );
}
