"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Eye, 
  EyeOff, 
  Lock, 
  Mail, 
  User, 
  ArrowRight, 
  ShieldCheck, 
  AlertCircle, 
  Loader2, 
  RotateCw, 
  ArrowLeft,
  MailCheck,
  CheckCircle2,
  Clock
} from "lucide-react";
import { useToast } from "@/components/common/Toast";
import { useAuth } from "@/providers/AuthProvider";
import InternationalPhoneInput from "@/components/common/InternationalPhoneInput";
import WelcomeCelebrationModal from "@/components/auth/WelcomeCelebrationModal";

export default function RegisterForm() {
  // Step State: 'register' | 'otp' | 'welcome'
  const [step, setStep] = useState<"register" | "otp" | "welcome">("register");
  const [registeredCustomerName, setRegisteredCustomerName] = useState("");

  // Form Fields
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // 6-digit OTP fields
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Timers & Cooldowns
  const [cooldown, setCooldown] = useState(60);
  const [expirySeconds, setExpirySeconds] = useState(300); // 5 minutes

  // UI / Status States
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverNotice, setServerNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const router = useRouter();
  const { showToast } = useToast();
  const { register, verifyRegistrationOtp, resendRegistrationOtp } = useAuth();

  // Cooldown countdown timer (60s)
  useEffect(() => {
    if (step !== "otp") return;
    if (cooldown <= 0) return;

    const interval = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [step, cooldown]);

  // Expiry countdown timer (300s = 5m)
  useEffect(() => {
    if (step !== "otp") return;
    if (expirySeconds <= 0) return;

    const interval = setInterval(() => {
      setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [step, expirySeconds]);

  // Auto-focus first OTP input when transitioning to OTP step
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    }
  }, [step]);

  // Validate initial registration fields
  const validate = () => {
    const errs: Record<string, string> = {};

    if (!fullName.trim()) {
      errs.fullName = "Full name is required.";
    } else if (fullName.trim().length < 2) {
      errs.fullName = "Name must be at least 2 characters.";
    }

    if (!email.trim()) {
      errs.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Please enter a valid email address.";
    }

    if (!phone.trim()) {
      errs.phone = "Phone number is required.";
    } else {
      const digits = phone.replace(/\D/g, "");
      if (digits.length < 10) {
        errs.phone = "Enter a valid phone number with country code.";
      }
    }

    if (!password) {
      errs.password = "Password is required.";
    } else if (password.length < 6) {
      errs.password = "Password must be at least 6 characters.";
    }

    if (password !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match.";
    }

    if (!agreeTerms) {
      errs.agreeTerms = "You must agree to the Terms & Conditions.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Submit initial registration and trigger OTP
  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setServerError(null);
    if (!validate()) return;

    setIsLoading(true);

    try {
      const result = await register(fullName.trim(), email.trim(), password, phone.trim());

      if (result.success && result.requireOtp) {
        setStep("otp");
        setCooldown(60);
        setExpirySeconds(300);
        setOtpDigits(["", "", "", "", "", ""]);
        setServerNotice(result.message || "A 6-digit verification code has been sent to your email.");
        showToast(
          "Verification Code Sent",
          `Check ${email.trim()} for your 6-digit code.`,
          "success"
        );
      } else if (result.success && result.user) {
        // Direct creation fallback if OTP not enforced
        setRegisteredCustomerName(result.user.name || fullName);
        setStep("welcome");
        showToast("Account Created!", "Welcome to ElectroMart!", "success");
      } else {
        const message = result.message || "Registration failed. Please check your inputs.";
        setServerError(message);
        showToast("Registration Failed", message, "warning");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to reach server";
      setServerError(msg);
      showToast("Error", msg, "warning");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle single digit input change with auto-advance
  const handleDigitChange = (index: number, val: string) => {
    // Only accept numeric digit
    const cleaned = val.replace(/\D/g, "");
    if (!cleaned) {
      const newDigits = [...otpDigits];
      newDigits[index] = "";
      setOtpDigits(newDigits);
      return;
    }

    // If pasted multiple digits
    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 6).split("");
      const newDigits = [...otpDigits];
      pasted.forEach((d, i) => {
        if (i < 6) newDigits[i] = d;
      });
      setOtpDigits(newDigits);
      const nextIndex = Math.min(pasted.length, 5);
      otpInputRefs.current[nextIndex]?.focus();
      return;
    }

    // Single digit input
    const newDigits = [...otpDigits];
    newDigits[index] = cleaned[cleaned.length - 1];
    setOtpDigits(newDigits);
    setServerError(null);

    // Auto-advance to next input
    if (cleaned && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  // Handle backspace key navigation
  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!otpDigits[index] && index > 0) {
        otpInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  // Handle clipboard paste across digit boxes
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasteData) return;

    const newDigits = [...otpDigits];
    for (let i = 0; i < 6; i++) {
      newDigits[i] = pasteData[i] || "";
    }
    setOtpDigits(newDigits);
    setServerError(null);

    const focusIdx = Math.min(pasteData.length, 5);
    otpInputRefs.current[focusIdx]?.focus();
  };

  // Submit OTP Verification
  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading) return;

    const fullOtp = otpDigits.join("");
    if (fullOtp.length !== 6) {
      setServerError("Please enter the complete 6-digit verification code.");
      return;
    }

    if (expirySeconds <= 0) {
      setServerError("Verification code has expired. Please click 'Resend Code'.");
      return;
    }

    setIsLoading(true);
    setServerError(null);

    try {
      const result = await verifyRegistrationOtp(email.trim(), fullOtp);

      if (result.success) {
        setRegisteredCustomerName(result.user?.name || fullName);
        setStep("welcome");
        showToast(
          "Email Verified!",
          `Welcome to ElectroMart, ${(result.user?.name || fullName).split(" ")[0]}!`,
          "success"
        );
      } else {
        const message = result.message || "Invalid verification code. Please try again.";
        setServerError(message);
        showToast("Verification Failed", message, "warning");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to reach server";
      setServerError(msg);
      showToast("Error", msg, "warning");
    } finally {
      setIsLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (cooldown > 0 || isResending) return;

    setIsResending(true);
    setServerError(null);

    try {
      const result = await resendRegistrationOtp(email.trim());

      if (result.success) {
        setCooldown(60);
        setExpirySeconds(300);
        setOtpDigits(["", "", "", "", "", ""]);
        setServerNotice("A fresh 6-digit verification code has been dispatched to your email.");
        showToast("New Code Sent", "Please check your inbox.", "success");
        otpInputRefs.current[0]?.focus();
      } else {
        const message = result.message || "Failed to resend code. Please wait.";
        setServerError(message);
        if (result.cooldownRemaining) {
          setCooldown(result.cooldownRemaining);
        }
        showToast("Resend Notice", message, "warning");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error contacting server";
      setServerError(msg);
      showToast("Error", msg, "warning");
    } finally {
      setIsResending(false);
    }
  };

  // Format expiry seconds into MM:SS
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <div className="w-full max-w-lg mx-auto rounded-3xl bg-white border border-natural-beige p-7 sm:p-9 shadow-sm transition-all duration-300">
      {/* ---------------- STEP 1: INITIAL REGISTRATION FORM ---------------- */}
      {step === "register" && (
        <>
          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-natural-beige/60 text-[11px] font-bold text-coffee-brown uppercase tracking-wider mb-2">
              <ShieldCheck className="h-3.5 w-3.5 text-olive-green" />
              <span>New Customer Registration</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
              Create an Account
            </h1>
            <p className="mt-1.5 text-xs text-coffee-brown/70">
              Join ElectroMart for exclusive discounts, order tracking, and verified warranty benefits.
            </p>
          </div>

          <form onSubmit={handleSubmitRegistration} className="space-y-4">
            {/* Server Error Alert */}
            {serverError && (
              <div className="p-3.5 rounded-2xl bg-terracotta/10 border border-terracotta/30 flex items-start gap-2.5 text-terracotta">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold text-xs">Registration Notice</p>
                  <p className="text-[11px] text-coffee-brown/80 mt-0.5">{serverError}</p>
                </div>
              </div>
            )}

            {/* Full Name */}
            <div>
              <label htmlFor="reg-name" className="block text-xs font-bold text-coffee-brown mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
                <input
                  id="reg-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: "" }));
                  }}
                  placeholder="e.g. Aarav Mehta"
                  className={`w-full rounded-xl border bg-warm-ivory/30 pl-10 pr-4 py-2.5 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-all ${
                    errors.fullName
                      ? "border-terracotta focus:border-terracotta"
                      : "border-natural-beige focus:border-olive-green"
                  }`}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.fullName}</p>
              )}
            </div>

            {/* Email & Phone Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-email" className="block text-xs font-bold text-coffee-brown mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
                    }}
                    placeholder="name@example.com"
                    className={`w-full rounded-xl border bg-warm-ivory/30 pl-10 pr-4 py-2.5 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-all ${
                      errors.email
                        ? "border-terracotta focus:border-terracotta"
                        : "border-natural-beige focus:border-olive-green"
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-xs font-bold text-coffee-brown mb-1.5">
                  Phone Number
                </label>
                <InternationalPhoneInput
                  id="reg-phone"
                  value={phone}
                  onChange={(val) => {
                    setPhone(val);
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: "" }));
                  }}
                  error={!!errors.phone}
                  placeholder="Enter phone number"
                  rounded="xl"
                  sizeVariant="md"
                />
                {errors.phone && (
                  <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.phone}</p>
                )}
              </div>
            </div>

            {/* Passwords Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-pass" className="block text-xs font-bold text-coffee-brown mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
                  <input
                    id="reg-pass"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
                    }}
                    placeholder="At least 6 characters"
                    className={`w-full rounded-xl border bg-warm-ivory/30 pl-10 pr-10 py-2.5 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-all ${
                      errors.password
                        ? "border-terracotta focus:border-terracotta"
                        : "border-natural-beige focus:border-olive-green"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-coffee-brown/40 hover:text-coffee-brown cursor-pointer p-0.5"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-confirm" className="block text-xs font-bold text-coffee-brown mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
                  <input
                    id="reg-confirm"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: "" }));
                    }}
                    placeholder="Re-enter password"
                    className={`w-full rounded-xl border bg-warm-ivory/30 pl-10 pr-4 py-2.5 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-all ${
                      errors.confirmPassword
                        ? "border-terracotta focus:border-terracotta"
                        : "border-natural-beige focus:border-olive-green"
                    }`}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            {/* Terms and Conditions Checkbox */}
            <div className="pt-1">
              <div className="flex items-start gap-2">
                <input
                  id="agree-terms"
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => {
                    setAgreeTerms(e.target.checked);
                    if (errors.agreeTerms) setErrors((prev) => ({ ...prev, agreeTerms: "" }));
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-natural-beige text-olive-green accent-olive-green cursor-pointer"
                />
                <label htmlFor="agree-terms" className="text-xs text-coffee-brown/80 leading-snug cursor-pointer select-none">
                  I agree to ElectroMart&apos;s{" "}
                  <span className="font-bold text-coffee-brown underline">Terms of Service</span> and{" "}
                  <span className="font-bold text-coffee-brown underline">Privacy Policy</span>.
                </label>
              </div>
              {errors.agreeTerms && (
                <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.agreeTerms}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-3 inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white py-3 text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60 active:scale-98 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Sending Verification Code...</span>
                </>
              ) : (
                <>
                  <span>Continue with Email Verification</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Link to Login */}
          <div className="mt-6 pt-5 border-t border-natural-beige text-center">
            <p className="text-xs text-coffee-brown/75">
              Already have an account?{" "}
              <Link href="/login" className="font-bold text-olive-green hover:underline">
                Sign In Here
              </Link>
            </p>
          </div>
        </>
      )}

      {/* ---------------- STEP 2: PROFESSIONAL OTP VERIFICATION SCREEN ---------------- */}
      {step === "otp" && (
        <div>
          {/* Back button */}
          <button
            type="button"
            onClick={() => {
              setStep("register");
              setServerError(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-coffee-brown/70 hover:text-coffee-brown mb-4 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Change Registration Details</span>
          </button>

          {/* Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-olive-green/10 text-olive-green mb-3 mx-auto">
              <MailCheck className="h-7 w-7" />
            </div>
            <h2 className="text-2xl font-extrabold text-coffee-brown tracking-tight">
              Verify Your Email
            </h2>
            <p className="mt-1.5 text-xs text-coffee-brown/70">
              We&apos;ve sent a 6-digit verification code to
            </p>
            <p className="mt-1 text-xs font-bold text-coffee-brown break-all px-3 py-1 bg-warm-ivory/60 rounded-lg inline-block border border-natural-beige">
              {email}
            </p>
            <p className="mt-2 text-[11px] text-coffee-brown/60">
              Please check your inbox (and <span className="font-semibold text-coffee-brown">Spam</span> or <span className="font-semibold text-coffee-brown">Promotions</span> tab if not visible immediately).
            </p>
          </div>

          {/* Server Info / Error notices */}
          {serverNotice && !serverError && (
            <div className="mb-4 p-3 rounded-2xl bg-olive-green/10 border border-olive-green/20 text-olive-green text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{serverNotice}</span>
            </div>
          )}

          {serverError && (
            <div className="mb-4 p-3.5 rounded-2xl bg-terracotta/10 border border-terracotta/30 flex items-start gap-2.5 text-terracotta">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold text-xs">Verification Error</p>
                <p className="text-[11px] text-coffee-brown/80 mt-0.5">{serverError}</p>
              </div>
            </div>
          )}

          {/* 6-Digit OTP Inputs */}
          <form onSubmit={handleVerifyOtp} className="space-y-6">
            <div>
              <label className="block text-center text-xs font-bold text-coffee-brown mb-3">
                Enter 6-Digit Code
              </label>

              <div className="flex justify-center items-center gap-2 sm:gap-3" onPaste={handlePaste}>
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      otpInputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className={`h-12 w-10 sm:h-14 sm:w-12 text-center text-lg sm:text-xl font-extrabold rounded-xl border bg-warm-ivory/30 text-coffee-brown transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-olive-green/20 ${
                      digit
                        ? "border-olive-green bg-white shadow-xs"
                        : "border-natural-beige focus:border-olive-green"
                    } ${serverError ? "border-terracotta" : ""}`}
                  />
                ))}
              </div>

              {/* Expiry Countdown */}
              <div className="mt-4 flex items-center justify-center gap-1.5 text-xs">
                <Clock className="h-3.5 w-3.5 text-coffee-brown/50" />
                {expirySeconds > 0 ? (
                  <span className="text-coffee-brown/70">
                    Code expires in:{" "}
                    <span className="font-bold text-coffee-brown">
                      {formatTime(expirySeconds)}
                    </span>
                  </span>
                ) : (
                  <span className="font-bold text-terracotta">
                    Code expired. Please request a new code.
                  </span>
                )}
              </div>
            </div>

            {/* Verify Button */}
            <button
              type="submit"
              disabled={isLoading || otpDigits.join("").length !== 6 || expirySeconds <= 0}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white py-3.5 text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50 active:scale-98 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying Code...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verify & Activate Account</span>
                </>
              )}
            </button>
          </form>

          {/* Resend Cooldown Section */}
          <div className="mt-6 pt-5 border-t border-natural-beige text-center">
            <p className="text-xs text-coffee-brown/70 mb-2">
              Didn&apos;t receive the verification email?
            </p>
            {cooldown > 0 ? (
              <p className="text-xs text-coffee-brown/60 font-medium">
                Resend code available in{" "}
                <span className="font-bold text-coffee-brown">{cooldown}s</span>
              </p>
            ) : (
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isResending}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-olive-green hover:text-olive-dark underline cursor-pointer disabled:opacity-60"
              >
                {isResending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Sending New Code...</span>
                  </>
                ) : (
                  <>
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Resend Verification Code</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ---------------- STEP 3: WELCOME CELEBRATION MODAL ---------------- */}
      {step === "welcome" && (
        <WelcomeCelebrationModal
          isOpen={step === "welcome"}
          isNewCustomer={true}
          customerName={registeredCustomerName || fullName}
          onComplete={() => {
            setStep("register");
            if (typeof window !== "undefined") {
              window.location.href = "/";
            } else {
              router.push("/");
            }
          }}
        />
      )}
    </div>
  );
}
