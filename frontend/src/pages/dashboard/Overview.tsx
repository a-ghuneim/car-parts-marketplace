import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { DataState, Icon, Skeleton, Table, type IconName } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { money } from '@/lib/format';
import { getOverview } from '@/services/dashboard';
import type { DashboardRole, OrderStatus, RecentOrder } from '@/types/api';
import WeekChart from './WeekChart';
import './overview.css';

interface TaskType {
  /** Key in the `counts` object the API sends */
  count: string;
  one: string;
  many: string;
  to: string;
  icon: IconName;
}

const TASKS: Record<DashboardRole, TaskType[]> = {
  seller: [
    { count: 'ordersToShip', one: 'order to ship', many: 'orders to ship', to: '/dashboard/orders', icon: 'box' },
    { count: 'unreadMessages', one: 'message to answer', many: 'messages to answer', to: '/dashboard/messages', icon: 'chat' },
    { count: 'outOfStock', one: 'listing out of stock', many: 'listings out of stock', to: '/dashboard/listings', icon: 'alert' },
  ],
  admin: [
    { count: 'listingsToApprove', one: 'listing to approve', many: 'listings to approve', to: '/admin/products', icon: 'box' },
    { count: 'sellersToVerify', one: 'seller to verify', many: 'sellers to verify', to: '/admin/users', icon: 'users' },
    { count: 'emptyCategories', one: 'category without parts', many: 'categories without parts', to: '/admin/categories', icon: 'tag' },
  ],
};

const STATUS: Record<OrderStatus, { label: string; icon: IconName }> = {
  pending: { label: 'To ship', icon: 'box' },
  shipped: { label: 'Shipped', icon: 'receipt' },
  delivered: { label: 'Delivered', icon: 'check' },
  cancelled: { label: 'Cancelled', icon: 'close' },
};

/** A status this page does not know yet is shown as it is in the database */
const statusOf = (order: RecentOrder) => STATUS[order.status] ?? { label: order.status, icon: 'receipt' };

export default function Overview({ role }: { role: DashboardRole }) {
  usePageTitle('Overview');
  const load = useCallback((signal: AbortSignal) => getOverview(role, signal), [role]);
  const overview = useAsync(load);

  return (
    <div className="stack stack--lg">
      <h1>Overview</h1>
      <DataState state={overview} onRetry={overview.reload} skeleton={<OverviewSkeleton />}>
        {({ counts, week, recentOrders }) => (
          <div className="overview">
            <section className="panel overview__week">
              <WeekChart days={week} />
            </section>
            <TaskList types={TASKS[role]} counts={counts} />
            <section className="panel overview__orders">
              <h2>Recent orders</h2>
              {recentOrders.length > 0 ? <OrdersTable orders={recentOrders} /> : <p className="overview__none">No orders yet. New orders will show up here.</p>}
            </section>
          </div>
        )}
      </DataState>
    </div>
  );
}

function TaskList({ types, counts }: { types: TaskType[]; counts: Record<string, number> }) {
  const tasks = types.flatMap((type) => {
    const total = counts[type.count] ?? 0;
    return total > 0 ? [{ ...type, total }] : [];
  });

  return (
    <section className="overview__tasks on-ink">
      <h2>Waiting for you</h2>
      {tasks.length === 0 && <p>Nothing right now.</p>}
      <ul>
        {tasks.map((task) => (
          <li key={task.count}>
            <Link to={task.to} className="task">
              <span className="task__count">{task.total}</span>
              <span className="task__text">{task.total === 1 ? task.one : task.many}</span>
              <Icon name={task.icon} size={24} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OrdersTable({ orders }: { orders: RecentOrder[] }) {
  return (
    <Table label="Recent orders" className="orders" rows={orders} rowKey={order => order.id}
      columns={[
        { label: 'Order', cell: order => `#${order.id}` },
        { label: 'Part', className: 'orders__part', cell: order => order.part },
        { label: 'Fits', cell: order => order.car ?? 'Any car' },
        { label: 'Status', cell: order => (
          <span className={`status status--${order.status}`}>
            <Icon name={statusOf(order).icon} size={16} />{statusOf(order).label}
          </span>
        ) },
        { label: 'Total', className: 'orders__total', cell: order => money(order.total) },
      ]}
    />
  );
}

function OverviewSkeleton() {
  return (
    <div className="overview">
      <div className="panel overview__week stack"><Skeleton width="40%" height={28} /><Skeleton height={248} /></div>
      <div className="panel stack"><Skeleton width="60%" height={28} /><Skeleton height={72} /><Skeleton height={72} /><Skeleton height={72} /></div>
      <div className="panel overview__orders stack"><Skeleton width="30%" height={28} /><Skeleton height={200} /></div>
    </div>
  );
}
