import { useCallback, useState, type ReactNode } from 'react';
import { Button, Input } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { api } from '@/lib/api';

interface ListRow {
  id: number;
}

interface ListResponse<Row> {
  data: Row[];
  meta: { total_pages: number };
}

interface ManagementListProps<Row extends ListRow> {
  title: string;
  path: string;
  filters?: Record<string, string[]>;
  headings: string[];
  cells: (row: Row) => ReactNode[];
  actions?: (row: Row, reload: () => void) => ReactNode;
  version?: number;
  extraParams?: Record<string, string>;
}

export default function ManagementList<Row extends ListRow>(props: ManagementListProps<Row>) {
  // A new version resets the filters and page after a record is saved.
  return <ListContent key={props.version} {...props} />;
}

function ListContent<Row extends ListRow>({
  title,
  path,
  filters = {},
  headings,
  cells,
  actions,
  extraParams,
}: ManagementListProps<Row>) {
  const [page, setPage] = useState(1);
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string>>({});

  const load = useCallback((signal: AbortSignal) => {
    return api.get<ListResponse<Row>>(path, {
      signal,
      params: { ...selectedFilters, ...extraParams, page },
    });
  }, [path, selectedFilters, extraParams, page]);

  const list = useAsync(load);

  function changeFilter(name: string, value: string) {
    setSelectedFilters((previousFilters) => {
      const nextFilters = { ...previousFilters };
      if (value) {
        nextFilters[name] = value;
      } else {
        delete nextFilters[name];
      }
      return nextFilters;
    });
    setPage(1);
  }

  return (
    <section className="stack">
      <h1>{title}</h1>
      <Input
        label="Search"
        type="search"
        value={selectedFilters.search ?? ''}
        onChange={(event) => changeFilter('search', event.target.value)}
      />

      {Object.entries(filters).map(([name, options]) => (
        <label key={name}>
          {name.replaceAll('_', ' ')}{' '}
          <select value={selectedFilters[name] ?? ''} onChange={(event) => changeFilter(name, event.target.value)}>
            <option value="">All</option>
            {options.map((option) => <option key={option}>{option}</option>)}
          </select>
        </label>
      ))}

      {list.status === 'loading' && <p role="status">Loading…</p>}
      {list.status === 'error' && (
        <p role="alert">
          {list.error.message} <button onClick={list.reload}>Retry</button>
        </p>
      )}

      {list.status === 'success' && (
        <>
          {list.data.data.length === 0 ? (
            <p>No results.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    {headings.map((heading) => <th key={heading}>{heading}</th>)}
                    {actions && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {list.data.data.map((row) => (
                    <tr key={row.id}>
                      {cells(row).map((cell, columnIndex) => <td key={columnIndex}>{cell}</td>)}
                      {actions && <td>{actions(row, list.reload)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div>
            <Button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
            {' '}Page {page}{' '}
            <Button disabled={page >= list.data.meta.total_pages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </>
      )}
    </section>
  );
}

interface ConfirmActionProps {
  label: string;
  onConfirm: () => Promise<void>;
}

export function ConfirmAction({ label, onConfirm }: ConfirmActionProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function confirmUpdate() {
    if (!window.confirm(label + '?')) {
      return;
    }

    setIsUpdating(true);
    try {
      await onConfirm();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Update failed.');
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <>
      <Button loading={isUpdating} onClick={confirmUpdate}>{label}</Button>
      {errorMessage && <span role="alert">{errorMessage}</span>}
    </>
  );
}
