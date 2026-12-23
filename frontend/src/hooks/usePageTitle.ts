import { useEffect } from 'react';
import { BRAND } from '@/config/brand';

export function usePageTitle(title?: string) {
  useEffect(() => {
    if (title) document.title = `${title} | ${BRAND.name}`;
  }, [title]);
}
