import type { RegistrationRole } from '../types';

export function calculateAge(dobString: string): number | null {
  if (!dobString || !/^\d{4}-\d{2}-\d{2}$/.test(dobString)) return null;
  const [year, month, day] = dobString.split('-').map(Number);
  const dob = new Date(year, month - 1, day);
  if (Number.isNaN(dob.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

export function getMinAgeForRole(role: RegistrationRole): number {
  return role === 'groom' ? 21 : 18;
}

export function generateRegistrationId(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `KND-${year}-${rand}`;
}

export function normalizeMobile(input: string): string {
  return input.replace(/\D/g, '');
}

export function normalizeUtr(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function isValidMobile(mobile: string): boolean {
  return /^[0-9]{10,15}$/.test(mobile);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidUtr(utr: string): boolean {
  return /^[A-Z0-9]{6,32}$/.test(utr);
}

export function maskUtr(utr: string): string {
  if (utr.length <= 4) return utr;
  return `****${utr.slice(-4)}`;
}

export function buildStatusLookupKey(registrationId: string, mobile: string): string {
  return `${registrationId.trim().toUpperCase()}_${normalizeMobile(mobile)}`;
}

export function getFirstDisplayName(fullName: string): string {
  const trimmed = fullName.trim();
  const parts = trimmed.split(/\s+/);
  return (parts[0] || trimmed).slice(0, 40);
}
