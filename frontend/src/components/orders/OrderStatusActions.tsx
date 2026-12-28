import { useState } from 'react';
import { Button } from '@/components/ui';
import { api } from '@/lib/api';
import type { SellerOrderStatus } from '@/lib/orders';

const nextStatuses: Record<SellerOrderStatus, SellerOrderStatus[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const actionLabels: Partial<Record<SellerOrderStatus, string>> = {
  CONFIRMED: 'Confirm order',
  SHIPPED: 'Mark as shipped',
  DELIVERED: 'Mark as delivered',
  CANCELLED: 'Cancel order',
};

interface OrderStatusActionsProps {
  status: SellerOrderStatus;
  path: string;
  onUpdated: () => void;
}

export default function OrderStatusActions({ status, path, onUpdated }: OrderStatusActionsProps) {
  const [changingTo, setChangingTo] = useState<SellerOrderStatus | null>(null);
  const [error, setError] = useState('');

  async function changeStatus(nextStatus: SellerOrderStatus) {
    if (changingTo) {
      return;
    }
    if (nextStatus === 'CANCELLED' && !window.confirm('Cancel this seller’s part of the order and return its items to stock?')) {
      return;
    }
    setChangingTo(nextStatus);
    setError('');
    try {
      await api.patch(path, { status: nextStatus });
      onUpdated();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not update the order.');
    } finally {
      setChangingTo(null);
    }
  }

  const options = nextStatuses[status];
  if (options.length === 0) {
    return null;
  }

  return (
    <div className="stack">
      <div className="row">
        {options.map((nextStatus) => (
          <Button
            key={nextStatus}
            size="sm"
            variant={nextStatus === 'CANCELLED' ? 'secondary' : 'primary'}
            disabled={changingTo !== null}
            loading={changingTo === nextStatus}
            onClick={() => changeStatus(nextStatus)}
          >
            {actionLabels[nextStatus]}
          </Button>
        ))}
      </div>
      {error && <p className="form-message" role="alert">{error}</p>}
    </div>
  );
}
