import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Fusion Tailwind-safe pour variants conditionnels. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
