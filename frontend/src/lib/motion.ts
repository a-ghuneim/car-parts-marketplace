import type { Transition } from 'motion/react';

// Shared motion settings, so everything in the app moves like it belongs to the same machine.

export const easeOut = [0.2, 0.8, 0.2, 1] as const;
export const easeInOut = [0.65, 0, 0.2, 1] as const;

/** Panels, drawers and menus */
export const springPanel: Transition = { type: 'spring', stiffness: 380, damping: 38 };

/** Small things that slide along a line and settle */
export const springSeat = { stiffness: 420, damping: 32, mass: 0.8 };
