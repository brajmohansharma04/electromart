"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { UserProfile } from "@/types/user.types";
import { API_BASE_URL, getApiConfigError, parseApiJson } from "@/config/api";

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  login: (email: string, password: string, requiredRole?: "customer" | "admin") => Promise<{ success: boolean; message?: string; code?: string; user?: UserProfile }>;
  adminLogin: (email: string, password: string) => Promise<{ success: boolean; message?: string; code?: string; user?: UserProfile }>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<{ success: boolean; requireOtp?: boolean; email?: string; message?: string; user?: UserProfile }>;
  verifyRegistrationOtp: (email: string, otp: string) => Promise<{ success: boolean; message?: string; remainingAttempts?: number; user?: UserProfile }>;
  resendRegistrationOtp: (email: string) => Promise<{ success: boolean; message?: string; cooldownRemaining?: number }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<{ success: boolean; message?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check current session from HTTP-only cookie on mount
  useEffect(() => {
    let isMounted = true;

    async function checkSession() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include", // Send HTTP-only cookie
        });

        if (res.ok) {
          const data = await parseApiJson<{ success?: boolean; user?: UserProfile }>(res);
          if (isMounted && data.success && data.user) {
            setUser(data.user);
            return;
          }
        }
        if (isMounted) setUser(null);
      } catch {
        if (isMounted) setUser(null);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    checkSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (res.ok) {
        const data = await parseApiJson<{ success?: boolean; user?: UserProfile }>(res);
        if (data.success && data.user) {
          setUser(data.user);
          return;
        }
      }
      setUser(null);
    } catch {
      setUser(null);
    }
  }, []);

  // General Login handler
  const login = async (
    email: string,
    password: string,
    requiredRole?: "customer" | "admin"
  ): Promise<{ success: boolean; message?: string; code?: string; user?: UserProfile }> => {
    try {
      const payload: { email: string; password: string; requiredRole?: "customer" | "admin" } = {
        email: email.trim(),
        password,
      };
      if (requiredRole) {
        payload.requiredRole = requiredRole;
      }

      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await parseApiJson<{
        success?: boolean;
        code?: string;
        message?: string;
        user?: UserProfile;
      }>(res);

      if (res.ok && data.success && data.user) {
        setUser(data.user);
        if (data.user.role === "admin" && typeof window !== "undefined") {
          localStorage.setItem("electromart_admin_auth", "true");
          window.dispatchEvent(new Event("electromart_admin_auth_change"));
        }
        return { success: true, message: data.message, user: data.user };
      } else {
        return {
          success: false,
          code: data.code,
          message: data.message || "Failed to log in. Please check your credentials.",
        };
      }
    } catch (err: unknown) {
      const msg = getApiConfigError() || (err instanceof Error ? err.message : "Unable to reach server");
      return {
        success: false,
        message: `Unable to connect to the server (${msg}). Please try again shortly.`,
      };
    }
  };

  // Dedicated Administrator Login handler (Strict Admin role)
  const adminLogin = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; message?: string; code?: string; user?: UserProfile }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await parseApiJson<{
        success?: boolean;
        code?: string;
        message?: string;
        user?: UserProfile;
      }>(res);

      if (res.ok && data.success && data.user) {
        setUser(data.user);
        if (typeof window !== "undefined") {
          localStorage.setItem("electromart_admin_auth", "true");
          window.dispatchEvent(new Event("electromart_admin_auth_change"));
        }
        return { success: true, message: data.message, user: data.user };
      } else {
        return {
          success: false,
          code: data.code,
          message: data.message || "Invalid administrator credentials.",
        };
      }
    } catch (err: unknown) {
      const msg = getApiConfigError() || (err instanceof Error ? err.message : "Unable to reach server");
      return {
        success: false,
        message: `Unable to connect to the server (${msg}). Please try again shortly.`,
      };
    }
  };

  // Register handler
  const register = async (
    name: string,
    email: string,
    password: string,
    phone?: string
  ): Promise<{ success: boolean; requireOtp?: boolean; email?: string; message?: string; user?: UserProfile }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ name, email, password, phone }),
      });

      const data = await parseApiJson<{
        success?: boolean;
        requireOtp?: boolean;
        email?: string;
        message?: string;
        user?: UserProfile;
      }>(res);

      if (res.ok && data.success) {
        if (data.requireOtp) {
          return {
            success: true,
            requireOtp: true,
            email: data.email || email,
            message: data.message,
          };
        }
        if (data.user) {
          setUser(data.user);
          return { success: true, message: data.message, user: data.user };
        }
      }
      return {
        success: false,
        requireOtp: data.requireOtp,
        email: data.email,
        message: data.message || "Registration failed. Please check your inputs.",
      };
    } catch (err: unknown) {
      const msg = getApiConfigError() || (err instanceof Error ? err.message : "Unable to reach server");
      return {
        success: false,
        message: `Unable to connect to the server (${msg}). Please try again shortly.`,
      };
    }
  };

  // Verify registration OTP handler
  const verifyRegistrationOtp = async (
    email: string,
    otp: string
  ): Promise<{ success: boolean; message?: string; remainingAttempts?: number; user?: UserProfile }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-registration-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, otp }),
      });

      const data = await parseApiJson<{
        success?: boolean;
        message?: string;
        remainingAttempts?: number;
        user?: UserProfile;
      }>(res);

      if (res.ok && data.success && data.user) {
        setUser(data.user);
        return { success: true, message: data.message, user: data.user };
      }
      return {
        success: false,
        message: data.message || "Invalid or expired verification code.",
        remainingAttempts: data.remainingAttempts,
      };
    } catch (err: unknown) {
      const msg = getApiConfigError() || (err instanceof Error ? err.message : "Unable to reach server");
      return {
        success: false,
        message: `Unable to connect to the server (${msg}). Please try again shortly.`,
      };
    }
  };

  // Resend registration OTP handler
  const resendRegistrationOtp = async (
    email: string
  ): Promise<{ success: boolean; message?: string; cooldownRemaining?: number }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/resend-registration-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email }),
      });

      const data = await parseApiJson<{
        success?: boolean;
        message?: string;
        cooldownRemaining?: number;
      }>(res);

      if (res.ok && data.success) {
        return { success: true, message: data.message };
      }
      return {
        success: false,
        message: data.message || "Failed to resend verification code.",
        cooldownRemaining: data.cooldownRemaining,
      };
    } catch (err: unknown) {
      const msg = getApiConfigError() || (err instanceof Error ? err.message : "Unable to reach server");
      return {
        success: false,
        message: `Unable to connect to the server (${msg}). Please try again shortly.`,
      };
    }
  };

  // Logout handler
  const logout = async (): Promise<void> => {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Ignore network errors on logout
    } finally {
      setUser(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem("electromart_admin_auth");
        window.dispatchEvent(new Event("electromart_admin_auth_change"));
      }
    }
  };

  // Update profile handler
  const updateProfile = async (
    data: Partial<UserProfile>
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(data),
      });

      const resData = await parseApiJson<{
        success?: boolean;
        message?: string;
        user?: UserProfile;
      }>(res);

      if (res.ok && resData.success && resData.user) {
        setUser(resData.user);
        return { success: true, message: resData.message };
      } else {
        return {
          success: false,
          message: resData.message || "Failed to update profile.",
        };
      }
    } catch (err: unknown) {
      const msg =
        getApiConfigError() ||
        (err instanceof Error ? err.message : "Unable to reach server");
      return {
        success: false,
        message: `Connection error: ${msg}`,
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        adminLogin,
        register,
        verifyRegistrationOtp,
        resendRegistrationOtp,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
