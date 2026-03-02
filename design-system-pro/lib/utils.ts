
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/**
 * Merges class names using clsx and tailwind-merge.
 * This ensures that Tailwind classes passed via className prop correctly override
 * the default classes defined within components.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
