"use client";

import React, { useState } from "react";
import { 
  Mail, 
  Phone, 
  MapPin, 
  Clock, 
  Send, 
  CheckCircle2, 
  MessageSquare,
  HelpCircle,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Loader2
} from "lucide-react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import { useToast } from "@/components/common/Toast";
import InternationalPhoneInput from "@/components/common/InternationalPhoneInput";
import { API_BASE_URL } from "@/config/api";

interface ContactFormData {
  name: string;
  email: string;
  phone: string;
  subject: string;
  department: string;
  message: string;
}

export default function ContactPage() {
  const [formData, setFormData] = useState<ContactFormData>({
    name: "",
    email: "",
    phone: "",
    subject: "",
    department: "General Inquiry",
    message: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const { showToast } = useToast();

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!formData.name.trim()) {
      errs.name = "Full name is required";
    } else if (formData.name.trim().length < 2) {
      errs.name = "Name must be at least 2 characters";
    }

    if (!formData.email.trim()) {
      errs.email = "Email address is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = "Enter a valid email address";
    }

    if (formData.phone.trim()) {
      const digits = formData.phone.replace(/\D/g, "");
      if (digits.length > 0 && digits.length < 10) {
        errs.phone = "Phone number must contain at least 10 digits";
      }
    }

    if (!formData.subject.trim()) {
      errs.subject = "Subject is required";
    } else if (formData.subject.trim().length < 2) {
      errs.subject = "Subject must be at least 2 characters";
    }

    if (!formData.message.trim()) {
      errs.message = "Message cannot be empty";
    } else if (formData.message.trim().length < 10) {
      errs.message = "Please provide more details (minimum 10 characters)";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleChange = (field: keyof ContactFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (apiError) setApiError(null);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Prevent duplicate submission on rapid multiple clicks
    if (isSubmitting) return;

    setApiError(null);
    setTouched({
      name: true,
      email: true,
      phone: true,
      subject: true,
      message: true,
    });

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json().catch(() => ({}));

      if (response.ok && result.success) {
        setSubmittedMessage(
          `Thank you, ${formData.name}! Your message has been saved successfully in our system. Our support team will reply within 24 hours.`
        );
        showToast(
          "Saved to Database!",
          "Your contact form message was saved to MongoDB.",
          "success"
        );
        setFormData({
          name: "",
          email: "",
          phone: "",
          subject: "",
          department: "General Inquiry",
          message: "",
        });
        setTouched({});
        setApiError(null);
      } else {
        const message = result.message || "Failed to save message. Please verify your details.";
        setApiError(message);
        showToast(
          "Submission Error",
          message,
          "warning"
        );
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unable to reach server";
      const notice = `Unable to connect to the server (${message}). Please try again shortly.`;
      setApiError(notice);
      showToast(
        "Connection Error",
        notice,
        "warning"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const faqs = [
    {
      q: "How does the 6-Month pre-owned warranty work?",
      a: "Every certified pre-owned device includes our direct store-backed warranty covering motherboard defects, battery performance issues, and unexpected hardware failures. Claims are serviced within 7 business days.",
    },
    {
      q: "Can I inspect the product before accepting delivery?",
      a: "Yes! With our Cash on Delivery and Open-Box delivery options across major metro areas, you can inspect device cosmetics and packaging before making the final payment.",
    },
    {
      q: "What is your return and replacement policy?",
      a: "We offer a 7-day risk-free return or replacement window from delivery date for any technical discrepancies or transit damage.",
    },
  ];

  return (
    <div className="py-6 sm:py-10 space-y-10 sm:space-y-12 animate-fadeIn">
      <Container>
        {/* Breadcrumbs */}
        <div className="mb-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Contact Us" },
            ]}
          />
        </div>

        {/* Hero Banner */}
        <div className="rounded-3xl bg-coffee-brown text-warm-ivory p-8 sm:p-12 relative overflow-hidden shadow-md mb-10">
          <div className="max-w-2xl relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-olive-green text-pure-white text-xs font-bold uppercase tracking-wider mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              <span>We Are Here For You</span>
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-warm-ivory">
              Get in Touch with ElectroMart
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-warm-ivory/80 leading-relaxed">
              Have questions about order tracking, warranty claims, certified diagnostics, or bulk institution orders? Our customer assistance desk is available 6 days a week.
            </p>
          </div>
        </div>

        {/* Contact Info Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <div className="rounded-3xl bg-white border border-natural-beige p-6 shadow-xs flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-olive-green/15 text-olive-green shrink-0">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-coffee-brown/60 block">
                Phone Support
              </span>
              <p className="text-sm font-bold text-coffee-brown mt-0.5">
                +91 800 234 5678
              </p>
              <p className="text-[11px] text-coffee-brown/60 mt-0.5">
                Toll-free Pan-India
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-natural-beige p-6 shadow-xs flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-sage-green/20 text-coffee-brown shrink-0">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-coffee-brown/60 block">
                Email Desk
              </span>
              <p className="text-sm font-bold text-coffee-brown mt-0.5">
                care@electromart.in
              </p>
              <p className="text-[11px] text-coffee-brown/60 mt-0.5">
                Response within 24h
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-natural-beige p-6 shadow-xs flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-terracotta/15 text-terracotta shrink-0">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-coffee-brown/60 block">
                Main Experience Center
              </span>
              <p className="text-xs font-bold text-coffee-brown mt-0.5">
                4th Block, Koramangala
              </p>
              <p className="text-[11px] text-coffee-brown/60 mt-0.5">
                Bengaluru, KA 560034
              </p>
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-natural-beige p-6 shadow-xs flex items-start gap-4">
            <div className="p-3 rounded-2xl bg-coffee-brown/10 text-coffee-brown shrink-0">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-coffee-brown/60 block">
                Support Hours
              </span>
              <p className="text-xs font-bold text-coffee-brown mt-0.5">
                Mon – Sat: 9am – 8pm
              </p>
              <p className="text-[11px] text-coffee-brown/60 mt-0.5">
                Sunday: Closed for maintenance
              </p>
            </div>
          </div>
        </div>

        {/* Main Grid: Form & FAQs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Form: 7 cols */}
          <div className="lg:col-span-7 rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs">
            <div className="flex items-center gap-2 pb-4 mb-6 border-b border-natural-beige">
              <MessageSquare className="h-5 w-5 text-olive-green" />
              <div>
                <h2 className="text-lg font-bold text-coffee-brown">
                  Send Us a Direct Message
                </h2>
                <p className="text-xs text-coffee-brown/60">
                  Fill out the form below and an ElectroMart specialist will respond promptly.
                </p>
              </div>
            </div>

            {submittedMessage ? (
              <div className="p-6 rounded-2xl bg-olive-green/10 border border-olive-green/30 text-center space-y-3">
                <div className="h-12 w-12 rounded-full bg-olive-green text-pure-white flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-coffee-brown">
                  Query Submitted Successfully!
                </h3>
                <p className="text-xs text-coffee-brown/80 max-w-md mx-auto leading-relaxed">
                  {submittedMessage}
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedMessage(null)}
                  className="mt-2 px-5 py-2 rounded-xl bg-olive-green text-pure-white text-xs font-bold hover:bg-olive-dark transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs" noValidate>
                {/* Server Error Alert */}
                {apiError && (
                  <div className="p-4 rounded-2xl bg-terracotta/10 border border-terracotta/30 flex items-start gap-3 text-terracotta">
                    <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-bold text-xs">Submission Could Not Be Completed</p>
                      <p className="text-[11px] text-coffee-brown/80 mt-0.5 leading-relaxed">{apiError}</p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name */}
                  <div>
                    <label htmlFor="contactName" className="block font-bold text-coffee-brown mb-1.5">
                      Your Name <span className="text-terracotta">*</span>
                    </label>
                    <input
                      id="contactName"
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleChange("name", e.target.value)}
                      onBlur={() => handleBlur("name")}
                      placeholder="e.g. Aarav Mehta"
                      className={`w-full rounded-2xl border px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:bg-white focus:outline-none transition-colors ${
                        touched.name && errors.name
                          ? "border-terracotta focus:border-terracotta"
                          : "border-natural-beige focus:border-olive-green"
                      }`}
                    />
                    {touched.name && errors.name && (
                      <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.name}</p>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label htmlFor="contactEmail" className="block font-bold text-coffee-brown mb-1.5">
                      Email Address <span className="text-terracotta">*</span>
                    </label>
                    <input
                      id="contactEmail"
                      type="email"
                      value={formData.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      onBlur={() => handleBlur("email")}
                      placeholder="aarav@example.com"
                      className={`w-full rounded-2xl border px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:bg-white focus:outline-none transition-colors ${
                        touched.email && errors.email
                          ? "border-terracotta focus:border-terracotta"
                          : "border-natural-beige focus:border-olive-green"
                      }`}
                    />
                    {touched.email && errors.email && (
                      <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.email}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Phone */}
                  <div>
                    <label htmlFor="contactPhone" className="block font-bold text-coffee-brown mb-1.5">
                      Phone Number (Optional)
                    </label>
                    <InternationalPhoneInput
                      id="contactPhone"
                      value={formData.phone}
                      onChange={(val) => handleChange("phone", val)}
                      onBlur={() => handleBlur("phone")}
                      error={!!(touched.phone && errors.phone)}
                      placeholder="Enter contact number"
                      rounded="2xl"
                      sizeVariant="md"
                    />
                    {touched.phone && errors.phone && (
                      <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.phone}</p>
                    )}
                  </div>

                  {/* Department */}
                  <div>
                    <label htmlFor="department" className="block font-bold text-coffee-brown mb-1.5">
                      Category
                    </label>
                    <select
                      id="department"
                      value={formData.department}
                      onChange={(e) => handleChange("department", e.target.value)}
                      className="w-full rounded-2xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
                    >
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Order Tracking">Order & Delivery Tracking</option>
                      <option value="Warranty Claim">6-Month Warranty Claim</option>
                      <option value="Bulk Purchase">Bulk & Institutional Orders</option>
                      <option value="Sell Device">Device Trade-in Program</option>
                    </select>
                  </div>
                </div>

                {/* Subject */}
                <div>
                  <label htmlFor="contactSubject" className="block font-bold text-coffee-brown mb-1.5">
                    Subject <span className="text-terracotta">*</span>
                  </label>
                  <input
                    id="contactSubject"
                    type="text"
                    value={formData.subject}
                    onChange={(e) => handleChange("subject", e.target.value)}
                    onBlur={() => handleBlur("subject")}
                    placeholder="e.g. Inquiring about warranty on Titan Phone 15"
                    className={`w-full rounded-2xl border px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:bg-white focus:outline-none transition-colors ${
                      touched.subject && errors.subject
                        ? "border-terracotta focus:border-terracotta"
                        : "border-natural-beige focus:border-olive-green"
                    }`}
                  />
                  {touched.subject && errors.subject && (
                    <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.subject}</p>
                  )}
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="contactMessage" className="block font-bold text-coffee-brown mb-1.5">
                    Your Message <span className="text-terracotta">*</span>
                  </label>
                  <textarea
                    id="contactMessage"
                    rows={4}
                    value={formData.message}
                    onChange={(e) => handleChange("message", e.target.value)}
                    onBlur={() => handleBlur("message")}
                    placeholder="Write your detailed query or requirement here..."
                    className={`w-full rounded-2xl border px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:bg-white focus:outline-none transition-colors ${
                      touched.message && errors.message
                        ? "border-terracotta focus:border-terracotta"
                        : "border-natural-beige focus:border-olive-green"
                    }`}
                  />
                  {touched.message && errors.message && (
                    <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.message}</p>
                  )}
                </div>

                {/* Submit button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark disabled:opacity-50 text-pure-white py-3.5 px-6 font-bold text-xs sm:text-sm shadow-sm transition-all cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Transmitting Query...</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        <span>Send Message</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Right FAQs & Guarantees: 5 cols */}
          <div className="lg:col-span-5 space-y-6">
            {/* Quick FAQs */}
            <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-7 shadow-xs">
              <div className="flex items-center gap-2 pb-3 mb-4 border-b border-natural-beige">
                <HelpCircle className="h-5 w-5 text-olive-green" />
                <h3 className="text-base font-bold text-coffee-brown">
                  Frequently Asked Questions
                </h3>
              </div>

              <div className="space-y-4">
                {faqs.map((f, i) => (
                  <div key={i} className="pb-3 border-b border-natural-beige/40 last:border-0 last:pb-0">
                    <h4 className="text-xs font-bold text-coffee-brown">
                      {f.q}
                    </h4>
                    <p className="mt-1 text-xs text-coffee-brown/70 leading-relaxed">
                      {f.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Support Assurance */}
            <div className="rounded-3xl bg-coffee-brown text-warm-ivory p-6 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-sage-green" />
                <h4 className="font-bold text-sm text-warm-ivory">
                  Official Consumer Protection Guarantee
                </h4>
              </div>
              <p className="text-xs text-warm-ivory/80 leading-relaxed">
                All inquiries are logged with unique tracking ticket references. If you are experiencing a hardware defect within your 6-month warranty window, replacement diagnostics are initiated within 24 hours.
              </p>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
