import { useEffect, useState, type ReactNode } from 'react';
import { CartContext, type CartLine } from './useCart';
import { useSession } from './Session';

const cartKeyPrefix = 'partline.cart.';
const guestCartKey = cartKeyPrefix + 'guest';

function isPositiveInteger(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

function mergeCartLines(lines: CartLine[]) {
  const quantitiesByProduct = new Map<number, number>();

  for (const line of lines) {
    if (!line || !isPositiveInteger(line.product_id) || !isPositiveInteger(line.quantity)) {
      continue;
    }

    const currentQuantity = quantitiesByProduct.get(line.product_id) ?? 0;
    const totalQuantity = Math.min(currentQuantity + line.quantity, Number.MAX_SAFE_INTEGER);
    quantitiesByProduct.set(line.product_id, totalQuantity);
  }

  return Array.from(quantitiesByProduct, ([productId, quantity]) => ({
    product_id: productId,
    quantity,
  }));
}

function readCart(storageKey: string): CartLine[] {
  const savedCart = localStorage.getItem(storageKey);
  if (!savedCart) {
    return [];
  }

  try {
    const lines = JSON.parse(savedCart);
    return Array.isArray(lines) ? mergeCartLines(lines) : [];
  } catch {
    return [];
  }
}

function useCartState(storageKey: string | null) {
  const [snapshot, setSnapshot] = useState<{ key: string | null; lines: CartLine[] }>({
    key: null,
    lines: [],
  });
  const [error, setError] = useState('');
  // Wait for the current cart to load when the account changes.
  const lines = snapshot.key === storageKey ? snapshot.lines : [];

  useEffect(() => {
    if (!storageKey) {
      return;
    }
    const key = storageKey;

    function loadCart() {
      try {
        let savedLines = readCart(key);
        if (key !== guestCartKey && localStorage.getItem(guestCartKey)) {
          savedLines = mergeCartLines([...savedLines, ...readCart(guestCartKey)]);
          // Keep the guest cart until the merged customer cart has been saved.
          localStorage.setItem(key, JSON.stringify(savedLines));
          localStorage.removeItem(guestCartKey);
        }
        setSnapshot({ key, lines: savedLines });
      } catch {
        setError('Cart storage is unavailable.');
      }
    }

    function syncFromOtherTab(event: StorageEvent) {
      if (event.key === key || event.key === null) {
        loadCart();
      }
    }

    loadCart();
    window.addEventListener('storage', syncFromOtherTab);
    return () => window.removeEventListener('storage', syncFromOtherTab);
  }, [storageKey]);

  function changeCart(updateLines: (currentLines: CartLine[]) => CartLine[]) {
    if (!storageKey) {
      throw new Error('Cart is unavailable for this account.');
    }

    const nextLines = updateLines(readCart(storageKey));
    localStorage.setItem(storageKey, JSON.stringify(nextLines));
    setSnapshot({ key: storageKey, lines: nextLines });
  }

  function changeQuantity(productId: number, quantity: number, stock: number, addToExisting: boolean) {
    changeCart((currentLines) => {
      const existingLine = currentLines.find((line) => line.product_id === productId);
      const existingQuantity = existingLine?.quantity ?? 0;
      const totalQuantity = addToExisting ? existingQuantity + quantity : quantity;
      const validQuantity = isPositiveInteger(quantity) && isPositiveInteger(totalQuantity);
      const enoughStock = Number.isSafeInteger(stock) && totalQuantity <= stock;

      if (!isPositiveInteger(productId) || !validQuantity || !enoughStock) {
        throw new Error('Quantity exceeds available stock or is invalid.');
      }

      const otherLines = currentLines.filter((line) => line.product_id !== productId);
      return [...otherLines, { product_id: productId, quantity: totalQuantity }];
    });
  }

  return {
    lines,
    error,
    available: Boolean(storageKey),
    add: (productId: number, quantity: number, stock: number) => changeQuantity(productId, quantity, stock, true),
    update: (productId: number, quantity: number, stock: number) => changeQuantity(productId, quantity, stock, false),
    remove: (productId: number) => changeCart((lines) => lines.filter((line) => line.product_id !== productId)),
    clear: () => changeCart(() => []),
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { state } = useSession();
  let storageKey: string | null = null;

  if (state.status === 'success') {
    const user = state.data?.user;
    if (!user) {
      storageKey = guestCartKey;
    } else if (user.role === 'CUSTOMER') {
      storageKey = `${cartKeyPrefix}customer.${user.id}`;
    }
  }

  const cart = useCartState(storageKey);
  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}
