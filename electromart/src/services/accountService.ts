import { UserAddress, UserPreferences, UserProfile } from "@/types/user.types";
import { API_BASE_URL } from "@/config/api";

export interface SecurityInfo {
  accountStatus: string;
  email: string;
  isEmailVerified: boolean;
  phone: string;
  isPhoneVerified: boolean;
  memberSince: string;
  passwordChangedAt: string;
  role: string;
}

/**
 * 1. Change customer password (Initiates Gmail OTP verification)
 */
export async function requestPasswordChangeOtp(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{
  success: boolean;
  message?: string;
  requireOtp?: boolean;
  email?: string;
  cooldownSeconds?: number;
  expiresInSeconds?: number;
}> {
  const res = await fetch(`${API_BASE_URL}/api/auth/change-password/request-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return res.json();
}

/**
 * 1.1 Resend Password Change Gmail OTP
 */
export async function resendPasswordChangeOtp(): Promise<{
  success: boolean;
  message?: string;
  cooldownSeconds?: number;
  expiresInSeconds?: number;
}> {
  const res = await fetch(`${API_BASE_URL}/api/auth/change-password/resend-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  return res.json();
}

/**
 * 1.2 Verify Password Change Gmail OTP & finalize update
 */
export async function verifyPasswordChangeOtp(payload: {
  otp: string;
}): Promise<{
  success: boolean;
  message?: string;
  user?: UserProfile;
  remainingAttempts?: number;
}> {
  const res = await fetch(`${API_BASE_URL}/api/auth/change-password/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return res.json();
}

/**
 * Legacy Change password fallback (calls backend endpoint)
 */
export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ success: boolean; message?: string; user?: UserProfile }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return res.json();
}

/**
 * 2. Get delivery addresses
 */
export async function getAddresses(): Promise<{ success: boolean; addresses?: UserAddress[]; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/addresses`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  return res.json();
}

/**
 * 3. Add delivery address
 */
export async function addAddress(
  address: Omit<UserAddress, "_id">
): Promise<{ success: boolean; addresses?: UserAddress[]; address?: UserAddress; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/addresses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(address),
  });
  return res.json();
}

/**
 * 4. Update delivery address
 */
export async function updateAddress(
  id: string,
  address: Partial<UserAddress>
): Promise<{ success: boolean; addresses?: UserAddress[]; address?: UserAddress; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/addresses/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(address),
  });
  return res.json();
}

/**
 * 5. Delete delivery address
 */
export async function deleteAddress(
  id: string
): Promise<{ success: boolean; addresses?: UserAddress[]; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/addresses/${id}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  return res.json();
}

/**
 * 6. Set default delivery address
 */
export async function setDefaultAddress(
  id: string
): Promise<{ success: boolean; addresses?: UserAddress[]; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/addresses/${id}/default`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  return res.json();
}

/**
 * 7. Request OTP for phone update
 */
export async function requestPhoneOtp(
  phone: string
): Promise<{ success: boolean; message?: string; demoOtp?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/update-phone/otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ phone }),
  });
  return res.json();
}

/**
 * 8. Verify OTP for phone update
 */
export async function verifyPhoneOtp(
  otp: string
): Promise<{ success: boolean; message?: string; user?: UserProfile }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/update-phone/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ otp }),
  });
  return res.json();
}

/**
 * 9. Request OTP for email update
 */
export async function requestEmailOtp(
  newEmail: string
): Promise<{ success: boolean; message?: string; demoOtp?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/update-email/otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ newEmail }),
  });
  return res.json();
}

/**
 * 10. Verify OTP for email update
 */
export async function verifyEmailOtp(
  otp: string
): Promise<{ success: boolean; message?: string; user?: UserProfile }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/update-email/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ otp }),
  });
  return res.json();
}

/**
 * 11. Get notification & consent preferences
 */
export async function getPreferences(): Promise<{ success: boolean; preferences?: UserPreferences; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/preferences`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  return res.json();
}

/**
 * 12. Update notification & consent preferences
 */
export async function updatePreferences(
  preferences: UserPreferences
): Promise<{ success: boolean; preferences?: UserPreferences; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/preferences`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(preferences),
  });
  return res.json();
}

/**
 * 13. Get account security info
 */
export async function getSecurityInfo(): Promise<{ success: boolean; security?: SecurityInfo; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/security`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });
  return res.json();
}

/**
 * 14. Request account deactivation & deletion
 */
export async function deleteAccount(payload: {
  password: string;
  confirmationText: string;
}): Promise<{ success: boolean; message?: string }> {
  const res = await fetch(`${API_BASE_URL}/api/auth/delete-account`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  return res.json();
}
