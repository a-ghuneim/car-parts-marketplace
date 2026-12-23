import { createContext, useContext } from 'react';
export interface CartLine { product_id: number; quantity: number }
interface Cart {
  lines: CartLine[];
  error: string;
  available: boolean;
  add(id: number, quantity: number, stock: number): void;
  update(id: number, quantity: number, stock: number): void;
  remove(id: number): void;
  clear(): void;
}
export const CartContext = createContext<Cart | null>(null);
export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('CartProvider required');
  return cart;
}
