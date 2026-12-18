import type { ReactNode } from 'react';
import type { AsyncState } from '@/hooks/useAsync';
import Button from './Button';
import Icon from './Icon';
import Skeleton from './Skeleton';

interface DataStateProps<T> {
  /** The result of useAsync */
  state: AsyncState<T>;
  onRetry?: () => void;
  /** Shape of the content to come. Defaults to three lines. */
  skeleton?: ReactNode;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}

/** Shows the right thing for each stage of a request: skeleton, error with retry, empty message or content. */
export default function DataState<T>({ state, onRetry, skeleton, isEmpty, empty, children }: DataStateProps<T>) {
  if (state.status === 'loading') {
    return (
      <div role="status">
        <span className="visually-hidden">Loading</span>
        {skeleton ?? (
          <div className="stack">
            <Skeleton height={20} width="45%" />
            <Skeleton height={20} />
            <Skeleton height={20} width="80%" />
          </div>
        )}
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="notice notice--error" role="alert">
        <Icon name="alert" size={24} />
        <div>
          <p className="notice__title">This could not be loaded</p>
          <p>{state.error.message}</p>
        </div>
        {onRetry && (
          <Button variant="secondary" size="sm" leftIcon={<Icon name="retry" size={16} />} onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  if (isEmpty?.(state.data)) {
    return <div className="notice">{empty ?? 'Nothing here yet.'}</div>;
  }

  return <div className="data-in">{children(state.data)}</div>;
}
