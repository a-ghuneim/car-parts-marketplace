import { cx } from '@/lib/cx';
import { formatEnumLabel } from '@/lib/format';

const statusTones: Record<string, string> = {
  ACTIVE: 'status-badge--positive',
  APPROVED: 'status-badge--positive',
  PENDING: 'status-badge--pending',
  REJECTED: 'status-badge--negative',
  SUSPENDED: 'status-badge--negative',
  // Seller order statuses; CONFIRMED and SHIPPED keep the neutral look while the order is on its way.
  DELIVERED: 'status-badge--positive',
  CANCELLED: 'status-badge--negative',
  ARCHIVED: 'status-badge--pending',
  REMOVED: 'status-badge--negative',
};

export default function StatusBadge({ status }: { status: string }) {
  return <span className={cx('status-badge', statusTones[status])}>{formatEnumLabel(status)}</span>;
}
