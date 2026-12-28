import { createContext, useContext } from 'react';
export interface CartLine {
  product_id: number;
  quantity: number;
  /** Unit price the shopper last saw, used only to flag a later price change; never sent as the real price */
  seen_price?: string;
}
interface Cart {
  lines: CartLine[];
  error: string;
  available: boolean;
  add(id: number, quantity: number, stock: number, price: string): void;
  update(id: number, quantity: number, stock: number): void;
  acceptPrice(id: number, price: string): void;
  remove(id: number): void;
  clear(): void;
}
export const CartContext = createContext<Cart | null>(null);
export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('CartProvider required');
  return cart;
}
