import type { CartLine } from '@/context/useCart';
import { api, ApiError } from '@/lib/api';
import { money } from '@/lib/format';

/** The current product details the cart and checkout need, from GET /products/:id */
export interface CartProduct {
  id: number;
  name: string;
  part_number: string | null;
  condition: string;
  price: string;
  stock: number;
  image_url: string;
  seller: { id: number; store_name: string; location: string };
}

export type ProductCheck =
  | { status: 'available'; product: CartProduct }
  | { status: 'unavailable' }
  | { status: 'failed' };

/** One cart line with the product's current details and anything the shopper must fix. */
export interface ReviewedLine {
  line: CartLine;
  product: CartProduct;
  /** Why the line cannot be bought as it is; such lines are left out of the estimate */
  problem: string;
  /** The price the shopper saw before, when it has changed since */
  previousPrice: string | null;
  lineCents: number;
}

export interface SellerGroup {
  seller: CartProduct['seller'];
  lines: ReviewedLine[];
  subtotalCents: number;
}

export interface CartReview {
  groups: SellerGroup[];
  reviewedLines: ReviewedLine[];
  includedLines: ReviewedLine[];
  changedPriceLines: ReviewedLine[];
  unavailableLines: CartLine[];
  failedLines: CartLine[];
  uncheckedCount: number;
  totalCents: number;
  itemCount: number;
  attentionCount: number;
}

export const toCents = (price: string) => Math.round(Number(price) * 100);
export const centsToMoney = (cents: number) => money(cents / 100);

export function groupSubtotal(group: SellerGroup) {
  const hasIncludedLine = group.lines.some((reviewedLine) => !reviewedLine.problem);
  return hasIncludedLine ? centsToMoney(group.subtotalCents) : 'Not included';
}

export async function checkProduct(productId: number, signal: AbortSignal): Promise<ProductCheck> {
  try {
    const { data } = await api.get<{ data: CartProduct }>(`/products/${productId}`, { signal });
    return { status: 'available', product: data };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return { status: 'unavailable' };
    }
    if (signal.aborted) {
      throw error;
    }
    return { status: 'failed' };
  }
}

function reviewLine(line: CartLine, product: CartProduct): ReviewedLine {
  let problem = '';
  if (product.stock === 0) {
    problem = 'Out of stock. Remove it from your cart.';
  } else if (line.quantity > product.stock) {
    problem = `Only ${product.stock} left in stock. Lower the quantity to include it in your order.`;
  }

  const currentPrice = toCents(product.price);
  const seenPrice = line.seen_price;
  const priceChanged = seenPrice !== undefined && toCents(seenPrice) !== currentPrice;
  return {
    line,
    product,
    problem,
    previousPrice: priceChanged ? seenPrice : null,
    lineCents: currentPrice * line.quantity,
  };
}

/** Groups the cart by seller and works out the estimate and anything that needs attention. */
export function reviewCart(lines: CartLine[], checks: Record<number, ProductCheck>): CartReview {
  const sellerGroups = new Map<number, SellerGroup>();
  const unavailableLines: CartLine[] = [];
  const failedLines: CartLine[] = [];
  let uncheckedCount = 0;

  for (const line of lines) {
    const check = checks[line.product_id];
    if (!check) {
      uncheckedCount += 1;
    } else if (check.status === 'unavailable') {
      unavailableLines.push(line);
    } else if (check.status === 'failed') {
      failedLines.push(line);
    } else {
      const reviewedLine = reviewLine(line, check.product);
      const sellerId = check.product.seller.id;
      const group = sellerGroups.get(sellerId) ?? { seller: check.product.seller, lines: [], subtotalCents: 0 };
      group.lines.push(reviewedLine);
      if (!reviewedLine.problem) {
        group.subtotalCents += reviewedLine.lineCents;
      }
      sellerGroups.set(sellerId, group);
    }
  }

  const groups = [...sellerGroups.values()];
  const reviewedLines = groups.flatMap((group) => group.lines);
  const includedLines = reviewedLines.filter((reviewedLine) => !reviewedLine.problem);
  return {
    groups,
    reviewedLines,
    includedLines,
    changedPriceLines: reviewedLines.filter((reviewedLine) => reviewedLine.previousPrice),
    unavailableLines,
    failedLines,
    uncheckedCount,
    totalCents: groups.reduce((sum, group) => sum + group.subtotalCents, 0),
    itemCount: includedLines.reduce((sum, reviewedLine) => sum + reviewedLine.line.quantity, 0),
    attentionCount: reviewedLines.length - includedLines.length + unavailableLines.length + failedLines.length,
  };
}
