import { useEffect, useState, type ReactNode } from 'react';
import { CartContext, type CartLine } from './useCart';
import { useSession } from './Session';

const cartKeyPrefix = 'partline.cart.';
const guestCartKey = cartKeyPrefix + 'guest';

const pricePattern = /^\d{1,8}(\.\d{1,2})?$/;

function isPositiveInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) > 0;
}

/** Keeps a saved price only when it looks like one the API sends, such as "45.00". */
function readSeenPrice(value: unknown) {
  return typeof value === 'string' && pricePattern.test(value) ? value : undefined;
}

/** Drops invalid entries from storage and combines lines for the same product. */
function mergeCartLines(lines: unknown[]) {
  const linesByProduct = new Map<number, CartLine>();

  for (const line of lines) {
    if (!line || typeof line !== 'object') {
      continue;
    }
    const { product_id: productId, quantity, seen_price: seenPrice } = line as Record<string, unknown>;
    if (!isPositiveInteger(productId) || !isPositiveInteger(quantity)) {
      continue;
    }

    const existingLine = linesByProduct.get(productId);
    const totalQuantity = Math.min((existingLine?.quantity ?? 0) + quantity, Number.MAX_SAFE_INTEGER);
    const mergedLine: CartLine = { product_id: productId, quantity: totalQuantity };
    const price = existingLine?.seen_price ?? readSeenPrice(seenPrice);
    if (price) {
      mergedLine.seen_price = price;
    }
    linesByProduct.set(productId, mergedLine);
  }

  return Array.from(linesByProduct.values());
}

function checkQuantity(productId: number, quantity: number, totalQuantity: number, stock: number) {
  const validQuantity = isPositiveInteger(quantity) && isPositiveInteger(totalQuantity);
  const enoughStock = Number.isSafeInteger(stock) && totalQuantity <= stock;
  if (!isPositiveInteger(productId) || !validQuantity || !enoughStock) {
    throw new Error('Quantity exceeds available stock or is invalid.');
  }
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

  function addToCart(productId: number, quantity: number, stock: number, price: string) {
    changeCart((currentLines) => {
      const existingLine = currentLines.find((line) => line.product_id === productId);
      const totalQuantity = (existingLine?.quantity ?? 0) + quantity;
      checkQuantity(productId, quantity, totalQuantity, stock);

      // Remember the price shown when adding, so the cart can point out a later change.
      const addedLine: CartLine = { product_id: productId, quantity: totalQuantity };
      const seenPrice = readSeenPrice(price);
      if (seenPrice) {
        addedLine.seen_price = seenPrice;
      }
      const otherLines = currentLines.filter((line) => line.product_id !== productId);
      return [...otherLines, addedLine];
    });
  }

  function updateQuantity(productId: number, quantity: number, stock: number) {
    changeCart((currentLines) => {
      checkQuantity(productId, quantity, quantity, stock);
      // Keep the line in place so the cart does not reorder while the shopper edits it.
      return currentLines.map((line) => (line.product_id === productId ? { ...line, quantity } : line));
    });
  }

  function acceptPrice(productId: number, price: string) {
    const seenPrice = readSeenPrice(price);
    if (!seenPrice) {
      throw new Error('The current price could not be read.');
    }
    changeCart((currentLines) => currentLines.map((line) => (
      line.product_id === productId ? { ...line, seen_price: seenPrice } : line
    )));
  }

  return {
    lines,
    error,
    available: Boolean(storageKey),
    add: addToCart,
    update: updateQuantity,
    acceptPrice,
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
