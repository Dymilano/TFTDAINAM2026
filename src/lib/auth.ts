export function getAdminPin(): string {
  return (process.env.ADMIN_PIN || '1234').trim();
}

export function verifyPin(pin: string | null | undefined): boolean {
  if (!pin) return false;
  return pin.trim() === getAdminPin();
}
