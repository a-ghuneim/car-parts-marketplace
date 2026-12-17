type ClassValue = string | false | null | undefined;

/** Joins class names and skips falsy ones: cx('btn', loading && 'is-loading') */
export const cx = (...values: ClassValue[]) => values.filter(Boolean).join(' ');
