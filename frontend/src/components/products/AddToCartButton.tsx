import { useEffect, useState } from 'react';
import { Button, Icon } from '@/components/ui';
import type { ButtonSize } from '@/components/ui';
import { useSession } from '@/context/Session';
import { useCart } from '@/context/useCart';

interface AddToCartButtonProps {
  productId: number;
  productName: string;
  /** Current unit price, remembered so the cart can point out a later change */
  price: string;
  stock: number;
  size?: ButtonSize;
  fullWidth?: boolean;
}

type Feedback = 'none' | 'added' | 'failed';

/** Adds one unit to the cart and confirms it on the button itself, so a card does not change height. */
export default function AddToCartButton({ productId, productName, price, stock, size = 'md', fullWidth = false }: AddToCartButtonProps) {
  const cart = useCart();
  const { state: session } = useSession();
  const [feedback, setFeedback] = useState<Feedback>('none');
  const quantityInCart = cart.lines.find((line) => line.product_id === productId)?.quantity ?? 0;

  useEffect(() => {
    if (feedback === 'none') {
      return;
    }
    // Return the button to its usual label after the confirmation has been seen.
    const timeout = window.setTimeout(() => setFeedback('none'), 2000);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  function handleAddToCart() {
    try {
      cart.add(productId, 1, stock, price);
      setFeedback('added');
    } catch {
      setFeedback('failed');
    }
  }

  let label = 'Add to cart';
  let isDisabled = false;
  if (session.status === 'loading') {
    isDisabled = true;
  } else if (!cart.available) {
    label = 'Cart unavailable';
    isDisabled = true;
  } else if (stock === 0) {
    label = 'Out of stock';
    isDisabled = true;
  } else if (quantityInCart >= stock && feedback !== 'added') {
    label = stock === 1 ? 'In your cart' : `All ${stock} in your cart`;
    isDisabled = true;
  }
  if (feedback === 'added') {
    label = 'Added to cart';
  }
  if (feedback === 'failed') {
    label = 'Could not add';
  }

  let announcement = '';
  if (feedback === 'added') {
    announcement = `${productName} added to your cart.`;
  } else if (feedback === 'failed') {
    announcement = `${productName} could not be added. You may already have all available stock in your cart.`;
  }

  return (
    <>
      <Button
        size={size}
        fullWidth={fullWidth}
        variant={feedback === 'added' ? 'dark' : 'primary'}
        disabled={isDisabled}
        leftIcon={<Icon name={feedback === 'added' ? 'check' : 'cart'} size={18} />}
        onClick={handleAddToCart}
      >
        {label}
      </Button>
      <span className="visually-hidden" role="status">{announcement}</span>
    </>
  );
}
