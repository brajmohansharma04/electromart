"use client";

import React, { useSyncExternalStore } from "react";
import { PhoneInput } from "react-international-phone";
import "react-international-phone/style.css";

const emptySubscribe = () => () => {};

export interface InternationalPhoneInputProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (phone: string) => void;
  onBlur?: () => void;
  error?: boolean;
  disabled?: boolean;
  placeholder?: string;
  defaultCountry?: string;
  className?: string;
  rounded?: "xl" | "2xl" | "3xl";
  sizeVariant?: "sm" | "md" | "lg";
  required?: boolean;
}

export default function InternationalPhoneInput({
  id,
  name,
  value,
  onChange,
  onBlur,
  error = false,
  disabled = false,
  placeholder = "Enter phone number",
  defaultCountry = "in",
  className = "",
  rounded = "xl",
  sizeVariant = "md",
  required = false,
}: InternationalPhoneInputProps) {
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const heightPx = sizeVariant === "sm" ? "38px" : sizeVariant === "lg" ? "48px" : "42px";
  const fontSizePx = sizeVariant === "sm" ? "12px" : sizeVariant === "lg" ? "14px" : "13px";
  const borderRadius = rounded === "2xl" ? "16px" : rounded === "3xl" ? "20px" : "12px";

  // During SSR/prerender, render a static placeholder input to prevent Date.now() prerender blocks
  if (!isMounted) {
    return (
      <div
        className={`intl-phone-wrapper w-full relative ${className}`}
        style={{ borderRadius }}
      >
        <div
          className={`w-full flex items-center rounded-xl border bg-warm-ivory/30 px-3.5 text-xs text-coffee-brown/40 ${
            error ? "border-terracotta" : "border-natural-beige"
          }`}
          style={{ height: heightPx, borderRadius }}
        >
          <span>{value || placeholder}</span>
        </div>
      </div>
    );
  }

  // Dynamic CSS variable overrides matching ElectroMart's palette
  const customVariables: React.CSSProperties = {
    // Sizing & Radii
    ["--react-international-phone-height" as string]: heightPx,
    ["--react-international-phone-font-size" as string]: fontSizePx,
    ["--react-international-phone-border-radius" as string]: borderRadius,

    // Colors & Borders
    ["--react-international-phone-border-color" as string]: error ? "#A26745" : "#E7DDCC",
    ["--react-international-phone-country-selector-border-color" as string]: error ? "#A26745" : "#E7DDCC",
    ["--react-international-phone-background-color" as string]: "rgba(245, 241, 232, 0.35)",
    ["--react-international-phone-country-selector-background-color" as string]: "rgba(245, 241, 232, 0.5)",
    ["--react-international-phone-country-selector-background-color-hover" as string]: "#EDE4D3",
    ["--react-international-phone-text-color" as string]: "#3D342C",
    ["--react-international-phone-country-selector-arrow-color" as string]: "#6B705C",

    // Dropdown Styling
    ["--react-international-phone-dropdown-item-background-color" as string]: "#FFFFFF",
    ["--react-international-phone-dropdown-item-text-color" as string]: "#3D342C",
    ["--react-international-phone-dropdown-item-height" as string]: "36px",
    ["--react-international-phone-dropdown-item-font-size" as string]: "13px",
    ["--react-international-phone-dropdown-item-dial-code-color" as string]: "#6B705C",
    ["--react-international-phone-selected-dropdown-item-background-color" as string]: "#F5F1E8",
    ["--react-international-phone-selected-dropdown-item-text-color" as string]: "#2B241E",
    ["--react-international-phone-selected-dropdown-item-dial-code-color" as string]: "#555A49",
    ["--react-international-phone-dropdown-shadow" as string]: "0 10px 25px -5px rgba(61, 52, 44, 0.15)",
  };

  return (
    <div
      style={customVariables}
      className={`intl-phone-wrapper w-full relative transition-all duration-150 ${className} ${
        disabled ? "opacity-60 pointer-events-none" : ""
      }`}
    >
      <PhoneInput
        defaultCountry={defaultCountry}
        value={value}
        onChange={(val) => onChange(val)}
        onBlur={onBlur}
        disabled={disabled}
        placeholder={placeholder}
        required={required}
        inputProps={{
          id,
          name,
          autoComplete: "tel",
        }}
        className="w-full flex items-center"
        inputClassName="w-full !bg-warm-ivory/30 focus:!bg-white !text-coffee-brown font-medium placeholder:!text-coffee-brown/40 focus:!outline-none transition-colors"
        countrySelectorStyleProps={{
          buttonClassName: "!px-2.5 transition-colors",
          dropdownStyleProps: {
            className: "!z-50 !rounded-xl !border !border-natural-beige !shadow-lg max-h-60 overflow-y-auto",
          },
        }}
      />
    </div>
  );
}
