import { m } from 'motion/react';
import { Suspense, useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { NutSpinner } from '@/components/ui';
import { easeOut } from '@/lib/motion';

/** Eases each new page in, and shows a loader while its code downloads. The first page appears at once. */
export default function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const firstPage = useRef(true);

  useEffect(() => {
    if (firstPage.current) {
      firstPage.current = false;
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname]);

  return (
    <m.div
      key={pathname}
      initial={firstPage.current ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease: easeOut }}
    >
      <Suspense fallback={(
        <div className="page-loader" role="status">
          <NutSpinner size={44} />
          <span className="visually-hidden">Loading page</span>
        </div>
      )}>
        {children}
      </Suspense>
    </m.div>
  );
}
