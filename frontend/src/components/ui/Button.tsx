import type { ComponentPropsWithoutRef, ElementType, ReactNode } from 'react';
import { cx } from '@/lib/cx';
import NutSpinner from './NutSpinner';

export type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonOwnProps<T extends ElementType> {
  /** Render as another element or component, e.g. <Button as={Link} to="/shop"> */
  as?: T;
  /** Use `dark` on yellow backgrounds, where `primary` would disappear */
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a turning nut and blocks clicks until the work is done */
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  children: ReactNode;
}

export type ButtonProps<T extends ElementType = 'button'> = ButtonOwnProps<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof ButtonOwnProps<T>>;

export default function Button<T extends ElementType = 'button'>({
  as,
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  className,
  children,
  ...rest
}: ButtonProps<T>) {
  const Tag: ElementType = as ?? 'button';
  const nativeProps = Tag === 'button' ? { type: 'button', ...rest, disabled: loading || rest.disabled } : rest;

  return (
    <Tag
      {...nativeProps}
      className={cx('btn', `btn--${variant}`, `btn--${size}`, fullWidth && 'btn--full', loading && 'is-loading', className)}
      aria-busy={loading || undefined}
    >
      {loading ? <NutSpinner /> : leftIcon}
      <span>{children}</span>
    </Tag>
  );
}
