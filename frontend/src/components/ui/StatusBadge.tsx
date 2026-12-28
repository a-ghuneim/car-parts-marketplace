import { cx } from '@/lib/cx';
import { formatEnumLabel } from '@/lib/format';

const statusTones: Record<string, string> = {
  ACTIVE: 'status-badge--positive',
  APPROVED: 'status-badge--positive',
  PENDING: 'status-badge--pending',
  REJECTED: 'status-badge--negative',
  SUSPENDED: 'status-badge--negative',
  ARCHIVED: 'status-badge--pending',
  REMOVED: 'status-badge--negative',
};

export default function StatusBadge({ status }: { status: string }) {
  return <span className={cx('status-badge', statusTones[status])}>{formatEnumLabel(status)}</span>;
}
