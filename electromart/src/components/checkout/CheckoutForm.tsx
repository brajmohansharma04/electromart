"use client";

import React, { useState } from "react";
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Building, 
  CreditCard, 
  Banknote, 
  ShieldCheck, 
  Lock,
  ArrowRight
} from "lucide-react";
import InternationalPhoneInput from "@/components/common/InternationalPhoneInput";

export interface CheckoutFormData {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  paymentMethod: "razorpay" | "cod";
  notes?: string;
}

interface CheckoutFormProps {
  initialData?: Partial<CheckoutFormData>;
  onSubmit: (data: CheckoutFormData) => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

export default function CheckoutForm({
  initialData,
  onSubmit,
  isSubmitting = false,
  submitLabel,
}: CheckoutFormProps) {
  const [formData, setFormData] = useState<CheckoutFormData>({
    fullName: initialData?.fullName || "",
    email: initialData?.email || "",
    phone: initialData?.phone || "",
    street: initialData?.street || "",
    city: initialData?.city || "",
    state: initialData?.state || "Karnataka",
    pinCode: initialData?.pinCode || "",
    paymentMethod: initialData?.paymentMethod || "razorpay",
    notes: initialData?.notes || "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    } else if (formData.fullName.trim().length < 3) {
      newErrors.fullName = "Full name must be at least 3 characters";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    const cleanPhone = formData.phone.replace(/[^0-9]/g, "");
    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (cleanPhone.length < 10) {
      newErrors.phone = "Enter a valid 10-digit mobile number";
    }

    if (!formData.street.trim()) {
      newErrors.street = "Street address and house/flat number is required";
    }

    if (!formData.city.trim()) {
      newErrors.city = "City is required";
    }

    if (!formData.state.trim()) {
      newErrors.state = "State is required";
    }

    const cleanPin = formData.pinCode.replace(/[^0-9]/g, "");
    if (!formData.pinCode.trim()) {
      newErrors.pinCode = "6-digit PIN code is required";
    } else if (cleanPin.length !== 6) {
      newErrors.pinCode = "PIN code must be exactly 6 digits";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleChange = (field: keyof CheckoutFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      fullName: true,
      email: true,
      phone: true,
      street: true,
      city: true,
      state: true,
      pinCode: true,
    });

    if (validate()) {
      onSubmit(formData);
    }
  };

  const statesList = [
    "Andhra Pradesh",
    "Delhi",
    "Gujarat",
    "Haryana",
    "Karnataka",
    "Kerala",
    "Maharashtra",
    "Punjab",
    "Rajasthan",
    "Tamil Nadu",
    "Telangana",
    "Uttar Pradesh",
    "West Bengal",
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-8" noValidate>
      {/* 1. Contact & Customer Details */}
      <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3 pb-4 mb-6 border-b border-natural-beige/70">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-olive-green text-pure-white font-bold text-sm">
            1
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-coffee-brown">
              Customer & Contact Details
            </h2>
            <p className="text-xs text-coffee-brown/70">
              We will send order confirmation and tracking updates to these details.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {/* Full Name */}
          <div className="sm:col-span-2">
            <label htmlFor="fullName" className="block text-xs font-bold text-coffee-brown mb-1.5">
              Full Name <span className="text-terracotta">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
              <input
                id="fullName"
                type="text"
                value={formData.fullName}
                onChange={(e) => handleChange("fullName", e.target.value)}
                onBlur={() => handleBlur("fullName")}
                placeholder="e.g. Aarav Mehta"
                className={`w-full rounded-2xl border pl-10 pr-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-colors ${
                  touched.fullName && errors.fullName
                    ? "border-terracotta focus:border-terracotta"
                    : "border-natural-beige focus:border-olive-green"
                }`}
              />
            </div>
            {touched.fullName && errors.fullName && (
              <p className="mt-1.5 text-xs text-terracotta font-medium">{errors.fullName}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label htmlFor="email" className="block text-xs font-bold text-coffee-brown mb-1.5">
              Email Address <span className="text-terracotta">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
              <input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                onBlur={() => handleBlur("email")}
                placeholder="aarav@example.com"
                className={`w-full rounded-2xl border pl-10 pr-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-colors ${
                  touched.email && errors.email
                    ? "border-terracotta focus:border-terracotta"
                    : "border-natural-beige focus:border-olive-green"
                }`}
              />
            </div>
            {touched.email && errors.email && (
              <p className="mt-1.5 text-xs text-terracotta font-medium">{errors.email}</p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label htmlFor="phone" className="block text-xs font-bold text-coffee-brown mb-1.5">
              Mobile Phone <span className="text-terracotta">*</span>
            </label>
            <InternationalPhoneInput
              id="phone"
              value={formData.phone}
              onChange={(val) => handleChange("phone", val)}
              onBlur={() => handleBlur("phone")}
              error={!!(touched.phone && errors.phone)}
              placeholder="Enter mobile phone number"
              rounded="2xl"
              sizeVariant="md"
            />
            {touched.phone && errors.phone && (
              <p className="mt-1.5 text-xs text-terracotta font-medium">{errors.phone}</p>
            )}
          </div>
        </div>
      </div>

      {/* 2. Shipping Address */}
      <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3 pb-4 mb-6 border-b border-natural-beige/70">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-olive-green text-pure-white font-bold text-sm">
            2
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-coffee-brown">
              Shipping Address
            </h2>
            <p className="text-xs text-coffee-brown/70">
              Where should we deliver your insured package?
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {/* Street Address */}
          <div className="sm:col-span-2">
            <label htmlFor="street" className="block text-xs font-bold text-coffee-brown mb-1.5">
              Flat / House No., Street, Landmark <span className="text-terracotta">*</span>
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
              <input
                id="street"
                type="text"
                value={formData.street}
                onChange={(e) => handleChange("street", e.target.value)}
                onBlur={() => handleBlur("street")}
                placeholder="Flat 402, Green Glen Palms, Bellandur"
                className={`w-full rounded-2xl border pl-10 pr-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-colors ${
                  touched.street && errors.street
                    ? "border-terracotta focus:border-terracotta"
                    : "border-natural-beige focus:border-olive-green"
                }`}
              />
            </div>
            {touched.street && errors.street && (
              <p className="mt-1.5 text-xs text-terracotta font-medium">{errors.street}</p>
            )}
          </div>

          {/* City */}
          <div>
            <label htmlFor="city" className="block text-xs font-bold text-coffee-brown mb-1.5">
              City / District <span className="text-terracotta">*</span>
            </label>
            <div className="relative">
              <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
              <input
                id="city"
                type="text"
                value={formData.city}
                onChange={(e) => handleChange("city", e.target.value)}
                onBlur={() => handleBlur("city")}
                placeholder="Bengaluru"
                className={`w-full rounded-2xl border pl-10 pr-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-colors ${
                  touched.city && errors.city
                    ? "border-terracotta focus:border-terracotta"
                    : "border-natural-beige focus:border-olive-green"
                }`}
              />
            </div>
            {touched.city && errors.city && (
              <p className="mt-1.5 text-xs text-terracotta font-medium">{errors.city}</p>
            )}
          </div>

          {/* State */}
          <div>
            <label htmlFor="state" className="block text-xs font-bold text-coffee-brown mb-1.5">
              State <span className="text-terracotta">*</span>
            </label>
            <select
              id="state"
              value={formData.state}
              onChange={(e) => handleChange("state", e.target.value)}
              className="w-full rounded-2xl border border-natural-beige px-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
            >
              {statesList.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {/* PIN Code */}
          <div>
            <label htmlFor="pinCode" className="block text-xs font-bold text-coffee-brown mb-1.5">
              PIN Code <span className="text-terracotta">*</span>
            </label>
            <input
              id="pinCode"
              type="text"
              maxLength={6}
              value={formData.pinCode}
              onChange={(e) => handleChange("pinCode", e.target.value)}
              onBlur={() => handleBlur("pinCode")}
              placeholder="560103"
              className={`w-full rounded-2xl border px-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-colors ${
                touched.pinCode && errors.pinCode
                  ? "border-terracotta focus:border-terracotta"
                  : "border-natural-beige focus:border-olive-green"
              }`}
            />
            {touched.pinCode && errors.pinCode && (
              <p className="mt-1.5 text-xs text-terracotta font-medium">{errors.pinCode}</p>
            )}
          </div>

          {/* Delivery Note */}
          <div>
            <label htmlFor="notes" className="block text-xs font-bold text-coffee-brown mb-1.5">
              Delivery Instructions (Optional)
            </label>
            <input
              id="notes"
              type="text"
              value={formData.notes}
              onChange={(e) => handleChange("notes", e.target.value)}
              placeholder="e.g. Leave with security guard"
              className="w-full rounded-2xl border border-natural-beige px-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 placeholder:text-coffee-brown/40 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
            >
            </input>
          </div>
        </div>
      </div>

      {/* 3. Payment Method Selection (Razorpay + COD) */}
      <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-natural-beige/70">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-olive-green text-pure-white font-bold text-sm">
              3
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-coffee-brown">
                Payment Method
              </h2>
              <p className="text-xs text-coffee-brown/70">
                Choose Razorpay for instant online payment or Cash on Delivery.
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-natural-beige/60 text-coffee-brown text-[11px] font-semibold">
            <Lock className="h-3.5 w-3.5 text-olive-green" />
            <span>256-Bit Encrypted Checkout</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {/* Razorpay Online Payment */}
          <label
            className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
              formData.paymentMethod === "razorpay"
                ? "border-olive-green bg-olive-green/5 shadow-xs"
                : "border-natural-beige/80 bg-white hover:border-natural-beige"
            }`}
          >
            <input
              type="radio"
              name="paymentMethod"
              checked={formData.paymentMethod === "razorpay"}
              onChange={() => handleChange("paymentMethod", "razorpay")}
              className="mt-1 h-4 w-4 text-olive-green focus:ring-olive-green"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <CreditCard className="h-4 w-4 text-olive-green" />
                <span className="font-bold text-xs sm:text-sm text-coffee-brown">
                  Razorpay Online Payment
                </span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-olive-green/15 text-olive-green">
                  UPI / Cards / NetBanking
                </span>
              </div>
              <p className="mt-1 text-xs text-coffee-brown/70">
                Pay securely via UPI, Credit/Debit Card, or NetBanking with instant server verification.
              </p>
            </div>
          </label>

          {/* Cash on Delivery (COD) */}
          <label
            className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
              formData.paymentMethod === "cod"
                ? "border-olive-green bg-olive-green/5 shadow-xs"
                : "border-natural-beige/80 bg-white hover:border-natural-beige"
            }`}
          >
            <input
              type="radio"
              name="paymentMethod"
              checked={formData.paymentMethod === "cod"}
              onChange={() => handleChange("paymentMethod", "cod")}
              className="mt-1 h-4 w-4 text-olive-green focus:ring-olive-green"
            />
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Banknote className="h-4 w-4 text-olive-green" />
                <span className="font-bold text-xs sm:text-sm text-coffee-brown">
                  Cash on Delivery (COD)
                </span>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-natural-beige text-coffee-brown">
                  Pay at Doorstep
                </span>
              </div>
              <p className="mt-1 text-xs text-coffee-brown/70">
                Pay with cash or UPI upon delivery after doorstep physical inspection.
              </p>
            </div>
          </label>
        </div>

        <div className="mt-6 pt-4 border-t border-natural-beige/70 flex items-center gap-2 text-xs text-coffee-brown/70">
          <ShieldCheck className="h-4 w-4 text-olive-green shrink-0" />
          <span>
            All prices, coupons, and totals are verified securely on the server before payment.
          </span>
        </div>
      </div>

      {/* Place Order Button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark disabled:opacity-50 text-pure-white py-4 px-6 font-bold text-base shadow-sm transition-all hover:shadow-md active:scale-98 cursor-pointer disabled:cursor-not-allowed"
      >
        <span>
          {isSubmitting
            ? submitLabel || "Processing Order..."
            : formData.paymentMethod === "razorpay"
            ? "Pay Securely with Razorpay"
            : "Place Cash on Delivery Order"}
        </span>
        <ArrowRight className="h-5 w-5" />
      </button>
    </form>
  );
}
