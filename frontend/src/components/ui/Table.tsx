import type { Key, ReactNode } from 'react';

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
  return <div style={{ overflowX: 'auto' }}>
    <table aria-label={label} className={className}>
      <thead><tr>{columns.map(column => (
        <th key={column.label} scope="col" className={column.className}>{column.label}</th>
      ))}</tr></thead>
      <tbody>{rows.map(row => (
        <tr key={rowKey(row)}>{columns.map(column => (
          <td key={column.label} data-label={column.label} className={column.className}>{column.cell(row)}</td>
        ))}</tr>
      ))}</tbody>
    </table>
  </div>;
}
