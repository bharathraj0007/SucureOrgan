import { Donor, Recipient } from '../types';

/**
 * Check if a donor profile is complete (has all required fields)
 * Required: organType, bloodType
 */
export function isDonorProfileComplete(donor: Donor | null): boolean {
  if (!donor) return false;
  return !!(donor.organType && donor.bloodType);
}

/**
 * Check if a recipient profile is complete (has all required fields)
 * Required: organNeeded, bloodType, medicalCondition
 */
export function isRecipientProfileComplete(recipient: Recipient | null): boolean {
  if (!recipient) return false;
  return !!(recipient.organNeeded && recipient.bloodType && recipient.medicalCondition);
}

/**
 * Get list of missing fields for donor profile
 */
export function getDonorMissingFields(donor: Donor | null): string[] {
  const missingFields: string[] = [];
  if (!donor) {
    return ['Complete donor registration'];
  }
  if (!donor.organType) missingFields.push('Organ Type');
  if (!donor.bloodType) missingFields.push('Blood Type');
  return missingFields;
}

/**
 * Get list of missing fields for recipient profile
 */
export function getRecipientMissingFields(recipient: Recipient | null): string[] {
  const missingFields: string[] = [];
  if (!recipient) {
    return ['Complete recipient registration'];
  }
  if (!recipient.organNeeded) missingFields.push('Organ Needed');
  if (!recipient.bloodType) missingFields.push('Blood Type');
  if (!recipient.medicalCondition) missingFields.push('Medical Condition');
  return missingFields;
}
