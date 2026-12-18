import { searchUrl } from '@/services/catalog';

/** Labels of the drawing. Each one searches the shop, so it works with whatever is in the database. */
export const PART_LINKS = {
  hub: { text: 'Wheel hub', url: searchUrl('wheel hub') },
  disc: { text: 'Brake disc', url: searchUrl('brake disc') },
  pads: { text: 'Brake pads', url: searchUrl('brake pads') },
  caliper: { text: 'Caliper', url: searchUrl('caliper') },
  wheel: { text: 'Wheel', url: searchUrl('wheel') },
  nuts: { text: 'Lug nuts', url: searchUrl('lug nuts') },
} as const;

export type PartId = keyof typeof PART_LINKS;
