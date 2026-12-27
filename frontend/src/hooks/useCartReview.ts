import { useCallback, useEffect, useRef, useState } from 'react';
import { useCart, type CartLine } from '@/context/useCart';
import { checkProduct, reviewCart, type ProductCheck } from '@/lib/cartReview';

/**
 * Looks up the current details of each cart product. A product is fetched once, so changing a
 * quantity or removing another line does not send the requests again; `refresh` checks all of them.
 */
function useProductChecks(productIds: number[]) {
  const [checks, setChecks] = useState<Record<number, ProductCheck>>({});
  const [refreshCount, setRefreshCount] = useState(0);
  const requestedIds = useRef(new Set<number>());
  const productIdsKey = productIds.join(',');

  useEffect(() => {
    const controller = new AbortController();
    const ids = productIdsKey ? productIdsKey.split(',').map(Number) : [];
    const idsToCheck = ids.filter((id) => !requestedIds.current.has(id));
    const unfinishedIds = new Set(idsToCheck);

    for (const id of idsToCheck) {
      requestedIds.current.add(id);
      checkProduct(id, controller.signal)
        .then((check) => {
          unfinishedIds.delete(id);
          setChecks((currentChecks) => ({ ...currentChecks, [id]: check }));
        })
        .catch(() => {
          // The request was cancelled; the cleanup below lets the next run send it again.
        });
    }

    return () => {
      controller.abort();
      for (const id of unfinishedIds) {
        requestedIds.current.delete(id);
      }
    };
  }, [productIdsKey, refreshCount]);

  const refresh = useCallback(() => {
    requestedIds.current.clear();
    setRefreshCount((count) => count + 1);
  }, []);

  return { checks, refresh };
}

/** Current details, seller groups and estimate for the cart, shared by the cart and checkout pages. */
export function useCartReview(lines: CartLine[]) {
  const cart = useCart();
  const { checks, refresh } = useProductChecks(lines.map((line) => line.product_id));

  // Lines saved before prices were remembered get today's price, so later changes are flagged.
  useEffect(() => {
    for (const line of cart.lines) {
      const check = checks[line.product_id];
      if (!line.seen_price && check?.status === 'available') {
        try {
          cart.acceptPrice(line.product_id, check.product.price);
        } catch {
          // Without a saved price the line simply shows no price-change notice.
        }
      }
    }
  }, [cart, checks]);

  return { review: reviewCart(lines, checks), refresh };
}
