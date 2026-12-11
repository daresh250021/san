import type { RegisterVehicleInput, TransferOwnershipInput } from '../types/rto';

// Mirrored verbatim from firebase-blueprint.json
export const REG_NUMBER_PATTERN = /^[A-Z0-9-]+$/;
export const REG_NUMBER_MIN = 4;
export const REG_NUMBER_MAX = 20;
export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function normalizeRegNumber(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-+/g, '-');
}

export function validateRegistrationNumber(regNo: string): string | null {
  const normalized = normalizeRegNumber(regNo);
  if (normalized.length < REG_NUMBER_MIN || normalized.length > REG_NUMBER_MAX) {
    return `Registration number must be ${REG_NUMBER_MIN}–${REG_NUMBER_MAX} characters (e.g., TN-09-AB-4821).`;
  }
  if (!REG_NUMBER_PATTERN.test(normalized)) {
    return 'Registration number may only contain uppercase letters, numbers, and hyphens.';
  }
  return null;
}

export function validateRegisterInput(input: RegisterVehicleInput): string | null {
  const regErr = validateRegistrationNumber(input.registrationNumber);
  if (regErr) return regErr;

  if (input.vehicleName.trim().length < 2 || input.vehicleName.trim().length > 80) {
    return 'Vehicle make & model must be between 2 and 80 characters.';
  }
  if (input.manufactureYear < 1980 || input.manufactureYear > 2030 || !Number.isInteger(input.manufactureYear)) {
    return 'Manufacture year must be an integer between 1980 and 2030.';
  }
  if (input.rtoZone.trim().length < 2 || input.rtoZone.trim().length > 60) {
    return 'RTO Zone must be between 2 and 60 characters.';
  }
  if (input.ownerName.trim().length < 2 || input.ownerName.trim().length > 80) {
    return 'Owner full name must be between 2 and 80 characters.';
  }
  if (input.ownerCity.trim().length < 2 || input.ownerCity.trim().length > 60) {
    return 'Owner city must be between 2 and 60 characters.';
  }
  if (input.ownerPhone.trim().length < 6 || input.ownerPhone.trim().length > 20) {
    return 'Owner phone number must be between 6 and 20 characters.';
  }
  if (input.ownerEmail.trim().length > 100) {
    return 'Owner email must be 100 characters or fewer.';
  }
  if (input.ownerAddress.trim().length < 3 || input.ownerAddress.trim().length > 200) {
    return 'Owner address must be between 3 and 200 characters.';
  }
  if (input.chassisNumber.trim().length < 5 || input.chassisNumber.trim().length > 30) {
    return 'Chassis number must be between 5 and 30 characters.';
  }
  if (input.engineNumber.trim().length < 5 || input.engineNumber.trim().length > 30) {
    return 'Engine number must be between 5 and 30 characters.';
  }
  return null;
}

export function validateTransferInput(
  input: TransferOwnershipInput,
  currentOwnerName: string,
): string | null {
  if (input.newOwnerName.trim().length < 2 || input.newOwnerName.trim().length > 80) {
    return 'New owner name must be between 2 and 80 characters.';
  }
  if (input.newOwnerName.trim().toLowerCase() === currentOwnerName.trim().toLowerCase()) {
    return 'New owner name must differ from the current registered owner.';
  }
  if (input.newOwnerCity.trim().length < 2 || input.newOwnerCity.trim().length > 60) {
    return 'New owner city must be between 2 and 60 characters.';
  }
  if (!DATE_PATTERN.test(input.transferDate.trim())) {
    return 'Transfer date must follow YYYY-MM-DD format.';
  }
  return null;
}
