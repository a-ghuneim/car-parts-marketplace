import type { Key, ReactNode } from 'react';
import { cx } from '@/lib/cx';

export interface Column<T> {
  label: string;
  cell: (row: T) => ReactNode;
  className?: string;
}

interface TableProps<T> {
  label: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => Key;
  className?: string;
}

export default function Table<T>({ label, columns, rows, rowKey, className }: TableProps<T>) {
  return (
    <div className="table-scroll" role="region" aria-label={`${label} table`} tabIndex={0}>
      <table aria-label={label} className={cx('ui-table', className)} role="table">
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((column) => (
              <th key={column.label} scope="col" role="columnheader" className={column.className}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row) => (
            <tr key={rowKey(row)} role="row">
              {columns.map((column) => (
                <td key={column.label} role="cell" className={column.className}>
                  <span className="table-cell-label" aria-hidden="true">{column.label}</span>
                  <div className="table-cell-value">{column.cell(row)}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
