import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { DataState, Icon, Skeleton, type IconName } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { usePageTitle } from '@/hooks/usePageTitle';
import { money } from '@/lib/format';
import { getAdminDashboard, getSellerDashboard } from '@/services/dashboard';
import type { AdminDashboard, DashboardRole, SellerDashboard } from '@/types/api';
import './overview.css';

interface Stat {
  label: string;
  value: string;
  description?: string;
  to?: string;
  actionLabel?: string;
}

interface Task {
  total: number;
  one: string;
  many: string;
  to: string;
  icon: IconName;
}

interface OverviewData {
  stats: Stat[];
  tasks: Task[];
}

const count = (value: number) => value.toLocaleString('en-US');

function sellerOverview(d: SellerDashboard): OverviewData {
  return {
    stats: [
      {
        label: 'Products',
        value: count(d.product_count),
        to: '/dashboard/listings',
        actionLabel: 'Manage listings',
      },
      {
        label: 'Low stock (1-3)',
        value: count(d.low_stock_count),
        to: '/dashboard/listings',
        actionLabel: 'View listings',
      },
      {
        label: 'Out of stock',
        value: count(d.out_of_stock_count),
        to: '/dashboard/listings',
        actionLabel: 'View listings',
      },
      {
        label: 'Pending orders',
        value: count(d.pending_order_count),
        to: '/dashboard/orders',
        actionLabel: 'View orders',
      },
      {
        label: 'Delivered sales',
        value: money(Number(d.delivered_sales_total)),
        description: 'Delivered subtotals; payment is not verified.',
      },
    ],
    tasks: [
      { total: d.pending_order_count, one: 'order to confirm', many: 'orders to confirm', to: '/dashboard/orders', icon: 'box' },
      { total: d.out_of_stock_count, one: 'listing out of stock', many: 'listings out of stock', to: '/dashboard/listings', icon: 'alert' },
      { total: d.low_stock_count, one: 'listing low on stock', many: 'listings low on stock', to: '/dashboard/listings', icon: 'alert' },
    ],
  };
}

function adminOverview(d: AdminDashboard): OverviewData {
  return {
    stats: [
      { label: 'Users', value: count(d.user_count) },
      { label: 'Sellers', value: count(d.seller_count) },
      { label: 'Live listings', value: count(d.active_listing_count) },
      { label: 'Orders', value: count(d.order_count) },
    ],
    tasks: [
      { total: d.pending_seller_count, one: 'seller to review', many: 'sellers to review', to: '/admin/sellers', icon: 'users' },
    ],
  };
}

export default function Overview({ role }: { role: DashboardRole }) {
  usePageTitle('Overview');
  const load = useCallback(
    async (signal: AbortSignal) =>
      role === 'seller' ? sellerOverview(await getSellerDashboard(signal)) : adminOverview(await getAdminDashboard(signal)),
    [role],
  );
  const overview = useAsync(load);

  return (
    <div className="stack stack--lg">
      <h1>Overview</h1>
      <DataState state={overview} onRetry={overview.reload} skeleton={<OverviewSkeleton />}>
        {({ stats, tasks }) => (
          <div className="overview">
            <section className="overview__stats" aria-label="Totals">
              {role === 'seller' ? (
                <div className="overview__seller-stats">
                  {stats.map((stat) => <StatCard key={stat.label} stat={stat} />)}
                </div>
              ) : (
                <dl>
                  {stats.map((stat) => (
                    <div key={stat.label} className="panel stat">
                      <dt>{stat.label}</dt>
                      <dd>{stat.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>
            <TaskList tasks={tasks} />
          </div>
        )}
      </DataState>
    </div>
  );
}

function StatCard({ stat }: { stat: Stat }) {
  const className = stat.to ? 'panel stat stat--seller stat--link' : 'panel stat stat--seller';
  const contents = (
    <>
      <span className="stat__label">{stat.label}</span>
      <span className="stat__value">{stat.value}</span>
      {stat.description && <span className="stat__description">{stat.description}</span>}
      {stat.to && <span className="stat__action">{stat.actionLabel ?? 'View'}</span>}
    </>
  );

  if (stat.to) {
    return <Link className={className} to={stat.to}>{contents}</Link>;
  }

  return <div className={className}>{contents}</div>;
}

function TaskList({ tasks }: { tasks: Task[] }) {
  const waiting = tasks.filter((task) => task.total > 0);

  return (
    <section className="overview__tasks on-ink">
      <h2>Waiting for you</h2>
      {waiting.length === 0 && <p>Nothing right now.</p>}
      <ul>
        {waiting.map((task) => (
          <li key={task.one}>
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

function OverviewSkeleton() {
  return (
    <div className="overview">
      <div className="panel overview__stats stack"><Skeleton width="30%" height={20} /><Skeleton height={56} /><Skeleton height={56} /></div>
      <div className="panel stack"><Skeleton width="60%" height={28} /><Skeleton height={72} /><Skeleton height={72} /></div>
    </div>
  );
}
