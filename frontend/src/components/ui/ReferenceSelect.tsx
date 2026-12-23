import { useCallback } from 'react';
import { api } from '@/lib/api';
import { useAsync } from '@/hooks/useAsync';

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
  onChange?: (value: string) => void;
}

export default function ReferenceSelect({ path, label, onChange, ...selectProps }: ReferenceSelectProps) {
  const loadOptions = useCallback(async (signal: AbortSignal) => {
    if (!path) {
      return [];
    }

    const response = await api.get<{ data: ReferenceOption[] }>(path, { signal });
    return response.data;
  }, [path]);

  const options = useAsync(loadOptions);
  const placeholder = options.status === 'loading' ? 'Loading…' : `Choose ${label.toLowerCase()}`;

  return (
    <label>
      {label}{' '}
      <select {...selectProps} onChange={(event) => onChange?.(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.data?.map((option) => (
          <option key={option.id} value={option.id}>{option.name}</option>
        ))}
      </select>
      {options.error && <button type="button" onClick={options.reload}>Retry {label}</button>}
    </label>
  );
}
