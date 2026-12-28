import { useCallback, useState, type ReactNode } from 'react';
import { Button, DataState, Input, Select, Skeleton, Table, type Column, type Option } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { api } from '@/lib/api';
import { formatEnumLabel } from '@/lib/format';
import './management-list.css';

interface ListRow {
  id: number;
}

interface ListResponse<Row> {
  data: Row[];
  meta: { total_pages: number };
}

interface ListFilter {
  name: string;
  label: string;
  options: (Option | string)[];
}

interface ManagementListProps<Row extends ListRow> {
  title: string;
  path: string;
  filters?: ListFilter[];
  extraFilters?: (resetFilters: () => void) => ReactNode;
  columns: Column<Row>[];
  actions?: (row: Row, reload: () => void) => ReactNode;
  version?: number;
  extraParams?: Record<string, string>;
}

export default function ManagementList<Row extends ListRow>(props: ManagementListProps<Row>) {
  usePageTitle(props.title);
  // A new version resets the filters and page after a record is saved.
  return <ListContent key={props.version} {...props} />;
}

function ListContent<Row extends ListRow>({
  title,
  path,
  filters = [],
  extraFilters,
  columns,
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
  const tableColumns = [...columns];
  if (actions) {
    tableColumns.push({
      label: 'Actions',
      cell: (row) => <div className="table-actions">{actions(row, list.reload)}</div>,
    });
  }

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

  function resetFilters() {
    setSelectedFilters({});
    setPage(1);
  }

  return (
    <section className="stack stack--lg">
      <h1>{title}</h1>
      <div className="panel management-list">
        <div className="management-list__filters">
          <Input
            className="management-list__search"
            label="Search"
            type="search"
            placeholder={`Search ${title.toLowerCase()}`}
            value={selectedFilters.search ?? ''}
            onChange={(event) => changeFilter('search', event.target.value)}
          />
          {extraFilters?.(resetFilters)}
          {filters.map(({ name, label, options }) => (
            <Select
              key={name}
              label={label}
              placeholder="All"
              options={options.map((option) => typeof option === 'string'
                ? { value: option, label: formatEnumLabel(option) }
                : option)}
              value={selectedFilters[name] ?? ''}
              onChange={(event) => changeFilter(name, event.target.value)}
            />
          ))}
        </div>

        <DataState state={list} onRetry={list.reload} skeleton={(
          <div className="management-list__body stack">
            <Skeleton height={24} width="35%" />
            <Skeleton height={44} />
            <Skeleton height={44} />
          </div>
        )}>
          {({ data: rows, meta }) => (
            <>
              {rows.length > 0 ? (
                <Table label={title} columns={tableColumns} rows={rows} rowKey={(row) => row.id} />
              ) : (
                <p className="management-list__body">No results.</p>
              )}
              <div className="management-list__pagination">
                <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>
                  Previous
                </Button>
                <span>Page {page}{meta.total_pages > 0 && ` of ${meta.total_pages}`}</span>
                <Button size="sm" variant="ghost" disabled={page >= meta.total_pages} onClick={() => setPage(page + 1)}>
                  Next
                </Button>
              </div>
            </>
          )}
        </DataState>
      </div>
    </section>
  );
}

interface ConfirmActionProps {
  label: string;
  subject: string;
  onConfirm: () => Promise<void>;
}

export function ConfirmAction({ label, subject, onConfirm }: ConfirmActionProps) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const action = `${label} ${subject}`;

  async function confirmUpdate() {
    if (!window.confirm(action + '?')) {
      return;
    }

    setIsUpdating(true);
    setErrorMessage('');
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
      <Button size="sm" variant="ghost" aria-label={action} loading={isUpdating} onClick={confirmUpdate}>{label}</Button>
      {errorMessage && <span className="form-message" role="alert">{errorMessage}</span>}
    </>
  );
}
