import { randomBytes } from 'crypto';

export function generatePoNumber(): string {
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const hexPart = randomBytes(2).toString('hex').toUpperCase();
  return `PO-${datePart}-${hexPart}`;
}

export function generateId(): string {
  return randomBytes(8).toString('hex');
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isDateInPast(dateStr: string): boolean {
  return dateStr < todayDateString();
}
