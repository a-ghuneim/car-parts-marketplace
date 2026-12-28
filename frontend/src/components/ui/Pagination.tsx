import Button from './Button';

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className: string;
  label: string;
}

export default function Pagination({ page, totalPages, onPageChange, className, label }: PaginationProps) {
  return (
    <nav className={className} aria-label={label}>
      <Button size="sm" variant="ghost" disabled={page === 1} onClick={() => onPageChange(page - 1)}>
        Previous
      </Button>
      <span>Page {page}{totalPages > 0 && ` of ${totalPages}`}</span>
      <Button size="sm" variant="ghost" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}
