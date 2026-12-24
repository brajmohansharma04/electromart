import React from "react";
import Link from "next/link";

export type ButtonVariant = "primary" | "secondary" | "outline" | "terracotta" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

interface BaseButtonProps {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isLoading?: boolean;
}

export type ButtonAsButtonProps = BaseButtonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    href?: undefined;
  };

export type ButtonAsLinkProps = BaseButtonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "children"> & {
    href: string;
  };

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps;

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-olive-green text-pure-white hover:bg-olive-dark shadow-sm active:scale-[0.99]",
  secondary:
    "bg-natural-beige text-coffee-brown hover:bg-[#DDD0BC] shadow-sm active:scale-[0.99]",
  outline:
    "border border-olive-green text-olive-green hover:bg-olive-green hover:text-pure-white active:scale-[0.99]",
  terracotta:
    "bg-terracotta text-pure-white hover:bg-terracotta-dark shadow-sm active:scale-[0.99]",
  ghost:
    "bg-transparent text-coffee-brown hover:bg-natural-beige/50 active:scale-[0.99]",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-xs font-medium rounded-lg gap-1.5",
  md: "px-4 py-2 text-sm font-medium rounded-xl gap-2",
  lg: "px-6 py-3 text-base font-semibold rounded-xl gap-2.5",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  leftIcon,
  rightIcon,
  isLoading = false,
  ...props
}: ButtonProps) {
  const baseClasses = `inline-flex items-center justify-center transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-olive-green/40 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`;

  const content = (
    <>
      {isLoading ? (
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </>
  );

  if ("href" in props && typeof props.href === "string") {
    const { href, ...anchorProps } = props;
    return (
      <Link href={href} className={baseClasses} {...anchorProps}>
        {content}
      </Link>
    );
  }

  const { ...buttonProps } = props;
  return (
    <button className={baseClasses} disabled={isLoading || buttonProps.disabled} {...buttonProps}>
      {content}
    </button>
  );
}
