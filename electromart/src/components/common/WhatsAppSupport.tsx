"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { API_BASE_URL } from "@/config/api";

interface ChatMessage {
  _id?: string;
  sender: "customer" | "support" | "system";
  text: string;
  deliveryStatus?: "pending" | "sent" | "delivered" | "read" | "failed";
  createdAt?: string | Date;
  whatsAppUrl?: string;
}

export default function WhatsAppSupport() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sessionId, setSessionId] = useState<string>("");

  // Customer verification states
  const [isVerified, setIsVerified] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [conversationCode, setConversationCode] = useState("");

  // OTP form states
  const [phoneInput, setPhoneInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpStep, setOtpStep] = useState<"phone" | "otp">("phone");
  const [isOtpLoading, setIsOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [otpSuccess, setOtpSuccess] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const ownerHelpline = "+91 9351227105";

  // 1. Initialize stable customer support session ID
  useEffect(() => {
    if (typeof window === "undefined") return;

    const timerId = setTimeout(() => {
      let existingId = localStorage.getItem("electromart_support_session_id");
      if (!existingId) {
        existingId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        localStorage.setItem("electromart_support_session_id", existingId);
      }
      setSessionId(existingId);
    }, 0);

    return () => clearTimeout(timerId);
  }, []);

  // 2. Cooldown timer for OTP resend
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // 3. Sync authentication state (reuse verified mobile number if logged in)
  useEffect(() => {
    const timerId = setTimeout(() => {
      if (user?.isPhoneVerified && user.phone) {
        setIsVerified(true);
        setVerifiedPhone(user.phone);
        setCustomerName(user.name || "Customer");
      } else if (user?.name) {
        setNameInput(user.name);
      }
    }, 0);
    return () => clearTimeout(timerId);
  }, [user]);

  // 4. Fetch session history and verification state from backend
  useEffect(() => {
    if (!sessionId) return;

    const fetchHistory = async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/support/history?sessionId=${encodeURIComponent(sessionId)}`,
          { credentials: "include" }
        );

        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            if (data.isVerified && data.verifiedPhone) {
              setIsVerified(true);
              setVerifiedPhone(data.verifiedPhone);
              setCustomerName(data.customerName || "Customer");
              if (data.conversationCode) setConversationCode(data.conversationCode);
            }

            if (Array.isArray(data.messages) && data.messages.length > 0) {
              setMessages(data.messages);
            } else {
              setMessages([
                {
                  sender: "support",
                  text: `Hello! I am the owner of ElectroMart. I personally handle all customer inquiries. Please verify your mobile number and send your message below. It will open directly in WhatsApp with my personal number (${ownerHelpline}) where I will personally reply to you.`,
                  deliveryStatus: "delivered",
                  createdAt: new Date(),
                },
              ]);
            }
          }
        }
      } catch (err) {
        console.error("Failed to load support history:", err);
      }
    };

    fetchHistory();
  }, [sessionId, user]);

  // 5. Auto-scroll on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, isVerified, otpStep]);

  // 6. Request OTP
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim() || isOtpLoading || !sessionId) return;

    // Validate phone number format
    const digitsOnly = phoneInput.replace(/\D/g, "");
    if (digitsOnly.length < 10) {
      setOtpError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setOtpError("");
    setOtpSuccess("");
    setIsOtpLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/support/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          sessionId,
          phone: phoneInput.trim(),
          name: nameInput.trim() || (user?.name || "Customer"),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setOtpStep("otp");
        setCooldown(data.cooldownSeconds || 60);
        setOtpSuccess("OTP successfully submitted to SMS provider.");
      } else {
        setOtpError(data.message || "Unable to send OTP. Please try again.");
      }
    } catch {
      setOtpError("Unable to send OTP. Please try again.");
    } finally {
      setIsOtpLoading(false);
    }
  };

  // 7. Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpInput.trim() || isOtpLoading || !sessionId) return;

    setOtpError("");
    setOtpSuccess("");
    setIsOtpLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/support/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          sessionId,
          phone: phoneInput.trim(),
          otp: otpInput.trim(),
          name: nameInput.trim() || (user?.name || "Customer"),
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsVerified(true);
        setVerifiedPhone(data.verifiedPhone || phoneInput.trim());
        setCustomerName(data.customerName || nameInput.trim() || "Customer");
        if (data.conversationCode) setConversationCode(data.conversationCode);
        setOtpSuccess("Mobile number verified successfully!");
      } else {
        setOtpError(data.message || "Invalid verification code.");
      }
    } catch {
      setOtpError("Network error. Please check your connection.");
    } finally {
      setIsOtpLoading(false);
    }
  };

  // 8. Send Support Message & Open Owner WhatsApp
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isSending || !sessionId || !isVerified) return;

    const messageContent = inputText.trim();
    setInputText("");
    setIsSending(true);

    const tempMsg: ChatMessage = {
      sender: "customer",
      text: messageContent,
      deliveryStatus: "pending",
      createdAt: new Date(),
    };

    setMessages((prev) => [...prev, tempMsg]);

    try {
      const res = await fetch(`${API_BASE_URL}/api/support/message`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          sessionId,
          text: messageContent,
          customerName: customerName || user?.name || "Customer",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success && data.whatsAppUrl) {
        // Update temporary message with WhatsApp Action URL
        setMessages((prev) =>
          prev.map((m) =>
            m === tempMsg
              ? {
                  ...m,
                  _id: data.message._id,
                  deliveryStatus: "sent",
                  whatsAppUrl: data.whatsAppUrl,
                }
              : m
          )
        );

        if (data.conversation?.conversationCode) {
          setConversationCode(data.conversation.conversationCode);
        }

        // Open WhatsApp directly with pre-filled message
        if (typeof window !== "undefined") {
          window.open(data.whatsAppUrl, "_blank", "noopener,noreferrer");
        }
      } else {
        setMessages((prev) =>
          prev.map((m) => (m === tempMsg ? { ...m, deliveryStatus: "failed" } : m))
        );
      }
    } catch (err) {
      console.error("Error dispatching support message:", err);
      setMessages((prev) =>
        prev.map((m) => (m === tempMsg ? { ...m, deliveryStatus: "failed" } : m))
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {/* ============================================================== */}
      {/* EXCLUSIVE DEDICATED ON-SITE SUPPORT CHAT WINDOW               */}
      {/* ============================================================== */}
      {isOpen && (
        <aside
          aria-label="ElectroMart Customer Support Chat Window"
          className="fixed bottom-20 right-4 sm:bottom-24 sm:right-6 z-50 w-[92vw] sm:w-[400px] max-w-[430px] h-[550px] max-h-[85vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-700/80 bg-slate-950 text-slate-100 font-sans backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200"
        >
          {/* Header: WhatsApp Luxury Emerald Design */}
          <header className="bg-gradient-to-r from-[#075E54] via-[#128C7E] to-[#0f766e] text-white px-4 py-3 flex items-center justify-between shadow-md">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-white/20 border border-white/30 flex items-center justify-center font-bold text-white text-base shadow-sm">
                  ⚡
                </div>
                <span
                  className="absolute bottom-0 right-0 w-3 h-3 bg-[#25D366] border-2 border-[#075E54] rounded-full"
                  title="Helpline Active"
                />
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm tracking-wide text-white">
                    ElectroMart Support
                  </h3>
                  <span
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#25D366] text-white text-[10px]"
                    title="Verified Official Support"
                  >
                    ✓
                  </span>
                </div>
                <div className="text-[11px] text-emerald-100/90 flex items-center gap-1">
                  <span>Owner: {ownerHelpline}</span>
                  <span>•</span>
                  <span className="text-[#99f6e4] font-medium">Personal Reply</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white hover:bg-white/10 p-1.5 rounded-full transition-colors cursor-pointer"
              aria-label="Close Support Chat"
              title="Close Chat"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </header>

          {/* Customer Status Banner */}
          <div className="bg-slate-900/95 border-b border-slate-800 px-3 py-1.5 text-[11px] flex items-center justify-between">
            {isVerified ? (
              <div className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-semibold">{customerName}</span>
                <span className="text-slate-400">({verifiedPhone})</span>
                {conversationCode && (
                  <span className="text-[10px] text-slate-500 font-mono">[{conversationCode}]</span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-amber-400">
                <span>⚠️</span>
                <span>Mobile verification required to contact support</span>
              </div>
            )}
            <span className="text-slate-500 text-[10px]">Direct 1:1</span>
          </div>

          {/* Body Content Area */}
          <div
            className="flex-1 p-3.5 overflow-y-auto space-y-3 bg-[#0b141a] bg-opacity-95"
            style={{
              backgroundImage:
                "radial-gradient(#1e293b 0.75px, transparent 0.75px), radial-gradient(#1e293b 0.75px, #0b141a 0.75px)",
              backgroundSize: "20px 20px",
              backgroundPosition: "0 0, 10px 10px",
            }}
          >
            {/* -------------------------------------------------------- */}
            {/* MANDATORY MOBILE VERIFICATION CARD (IF NOT YET VERIFIED) */}
            {/* -------------------------------------------------------- */}
            {!isVerified && (
              <div className="bg-slate-900/95 border border-emerald-500/30 rounded-xl p-4 shadow-xl text-xs space-y-3 backdrop-blur-md">
                <div className="flex items-center gap-2 text-white font-semibold">
                  <span className="w-6 h-6 rounded-full bg-[#25D366]/20 text-[#25D366] flex items-center justify-center font-bold">
                    📱
                  </span>
                  <span>Verify Mobile Number to Start Chat</span>
                </div>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  To ensure personalized assistance and prevent spam, please verify your mobile number. The owner will personally answer you on WhatsApp.
                </p>

                {otpError && (
                  <div className="p-2 bg-red-950/80 border border-red-700/60 text-red-200 rounded-lg text-[11px]">
                    {otpError}
                  </div>
                )}

                {otpSuccess && (
                  <div className="p-2 bg-emerald-950/80 border border-emerald-700/60 text-emerald-200 rounded-lg text-[11px]">
                    {otpSuccess}
                  </div>
                )}

                {otpStep === "phone" ? (
                  <form onSubmit={handleRequestOtp} className="space-y-2.5">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Your Full Name</label>
                      <input
                        type="text"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="Enter your name"
                        className="w-full bg-[#111b21] text-white px-3 py-2 rounded-lg border border-slate-700 focus:border-[#25D366] outline-none text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Mobile Number (with country code)</label>
                      <input
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+91 9876543210"
                        required
                        className="w-full bg-[#111b21] text-white px-3 py-2 rounded-lg border border-slate-700 focus:border-[#25D366] outline-none text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isOtpLoading || !phoneInput.trim()}
                      className="w-full bg-[#25D366] hover:bg-[#20bd5a] disabled:bg-slate-700 text-white font-semibold py-2 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shadow-md flex items-center justify-center gap-1.5"
                    >
                      {isOtpLoading ? "Sending OTP..." : "Send 6-Digit OTP"}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-2.5">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">
                        Enter 6-Digit OTP sent to {phoneInput}
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))}
                        placeholder="123456"
                        required
                        autoFocus
                        className="w-full bg-[#111b21] text-white text-center tracking-widest font-mono text-base px-3 py-2 rounded-lg border border-slate-700 focus:border-[#25D366] outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isOtpLoading || otpInput.length !== 6}
                      className="w-full bg-[#25D366] hover:bg-[#20bd5a] disabled:bg-slate-700 text-white font-semibold py-2 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shadow-md"
                    >
                      {isOtpLoading ? "Verifying..." : "Verify & Start Chat"}
                    </button>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <button
                        type="button"
                        onClick={() => setOtpStep("phone")}
                        className="text-slate-400 hover:text-white underline cursor-pointer"
                      >
                        Change Number
                      </button>
                      <button
                        type="button"
                        onClick={handleRequestOtp}
                        disabled={cooldown > 0 || isOtpLoading}
                        className="text-[#25D366] hover:underline disabled:text-slate-600 disabled:no-underline cursor-pointer"
                      >
                        {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* -------------------------------------------------------- */}
            {/* MESSAGES LIST                                            */}
            {/* -------------------------------------------------------- */}
            {messages.map((msg, index) => {
              const isCustomer = msg.sender === "customer";
              return (
                <div
                  key={msg._id || index}
                  className={`flex flex-col ${isCustomer ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs shadow-md leading-relaxed whitespace-pre-wrap ${
                      isCustomer
                        ? "bg-[#005c4b] text-white rounded-tr-none border border-[#005c4b]/50"
                        : "bg-[#202c33] text-slate-100 rounded-tl-none border border-slate-700/60"
                    }`}
                  >
                    {!isCustomer && (
                      <div className="text-[10px] font-semibold text-[#25D366] mb-0.5">
                        ElectroMart Owner Support
                      </div>
                    )}

                    <p>{msg.text}</p>

                    {/* WhatsApp manual send link if attached */}
                    {isCustomer && msg.whatsAppUrl && (
                      <div className="mt-2 pt-2 border-t border-emerald-600/40">
                        <a
                          href={msg.whatsAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#25D366] hover:bg-[#20bd5a] text-white text-[10px] font-bold shadow-sm transition-colors cursor-pointer"
                        >
                          <span>💬 Tap to Send in WhatsApp</span>
                        </a>
                        <p className="text-[9px] text-emerald-200/80 mt-1">
                          Please press &apos;Send&apos; in WhatsApp to deliver directly to the owner.
                        </p>
                      </div>
                    )}

                    <div
                      className={`text-[9px] mt-1 flex items-center gap-1 justify-end ${
                        isCustomer ? "text-emerald-200/70" : "text-slate-400"
                      }`}
                    >
                      <span>
                        {msg.createdAt
                          ? new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </span>
                      {isCustomer && (
                        <span>
                          {msg.deliveryStatus === "pending"
                            ? "🕒"
                            : msg.deliveryStatus === "failed"
                            ? "⚠️"
                            : "✓✓"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* ---------------------------------------------------------- */}
          {/* INPUT FOOTER                                               */}
          {/* ---------------------------------------------------------- */}
          <form
            onSubmit={handleSendMessage}
            className="p-2.5 bg-[#202c33] border-t border-slate-700/70 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                isVerified
                  ? "Write message to owner (+91 9351227105)..."
                  : "Verify mobile above to enable chat..."
              }
              disabled={!isVerified || isSending}
              className="flex-1 bg-[#111b21] text-white text-xs rounded-full px-4 py-2.5 outline-none border border-slate-700/80 focus:border-[#25D366] transition-colors placeholder:text-slate-500 disabled:bg-slate-900 disabled:cursor-not-allowed"
            />

            <button
              type="submit"
              disabled={!isVerified || !inputText.trim() || isSending}
              aria-label="Send Message to Owner WhatsApp"
              className="w-9 h-9 rounded-full bg-[#25D366] hover:bg-[#20bd5a] disabled:bg-slate-700 text-white flex items-center justify-center transition-all duration-200 cursor-pointer disabled:cursor-not-allowed shadow-md shrink-0"
              title={isVerified ? "Send message to Owner WhatsApp" : "Verify mobile number first"}
            >
              {isSending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <svg
                  className="w-4 h-4 text-white transform rotate-45 -mr-0.5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                </svg>
              )}
            </button>
          </form>
        </aside>
      )}

      {/* ============================================================== */}
      {/* FLOATING ACTION LAUNCHER BUTTON                                */}
      {/* ============================================================== */}
      <aside
        aria-label="Customer Support Launcher"
        className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-40 flex items-center gap-2.5 select-none"
      >
        <button
          onClick={() => setIsOpen((prev) => !prev)}
          className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-900/95 hover:bg-slate-900 text-white text-xs font-semibold shadow-xl border border-slate-700/70 backdrop-blur-md transition-all duration-300 hover:border-[#25D366]/60 hover:shadow-[#25D366]/20 cursor-pointer group"
          aria-expanded={isOpen}
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#25D366]" />
          </span>
          <span className="text-slate-200 group-hover:text-white transition-colors">
            {isOpen ? "Close Support" : "Need Help?"}{" "}
            <span className="text-[#25D366] font-bold">
              {isOpen ? "Chat" : "Chat with us"}
            </span>
          </span>
        </button>

        <button
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={
            isOpen
              ? "Close ElectroMart Customer Support"
              : "Open ElectroMart Customer Support Chat (Owner Helpline: +91 9351227105)"
          }
          className="relative group flex items-center justify-center h-13 w-13 sm:h-14 sm:w-14 rounded-full bg-gradient-to-tr from-[#128C7E] via-[#25D366] to-[#25D366] text-white shadow-xl shadow-[#25D366]/35 hover:shadow-2xl hover:shadow-[#25D366]/50 ring-4 ring-[#25D366]/20 transition-all duration-300 transform hover:scale-110 active:scale-95 cursor-pointer"
        >
          {!isOpen && (
            <span
              className="absolute -inset-1 rounded-full bg-[#25D366] opacity-35 animate-ping pointer-events-none"
              aria-hidden="true"
            />
          )}

          <span
            className="absolute top-0 right-0 h-3.5 w-3.5 rounded-full bg-white border-2 border-[#128C7E] flex items-center justify-center shadow-xs"
            title="Owner Support Active"
            aria-hidden="true"
          >
            <span className="h-2 w-2 rounded-full bg-[#25D366] animate-pulse" />
          </span>

          {isOpen ? (
            <svg
              className="w-6 h-6 text-white transition-transform duration-200"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg
              viewBox="0 0 24 24"
              width="28"
              height="28"
              stroke="currentColor"
              strokeWidth="0"
              fill="currentColor"
              className="h-7 w-7 text-white drop-shadow-sm transition-transform duration-300 group-hover:rotate-6"
              aria-hidden="true"
            >
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.03 14.69 2 12.04 2ZM12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.15 12.04 20.15C10.56 20.15 9.11 19.76 7.85 19.01L7.55 18.83L4.43 19.65L5.26 16.61L5.06 16.29C4.24 14.99 3.8 13.47 3.8 11.91C3.81 7.37 7.5 3.67 12.05 3.67ZM8.53 7.33C8.37 7.33 8.1 7.39 7.87 7.64C7.65 7.89 7.02 8.48 7.02 9.68C7.02 10.88 7.9 12.04 8.02 12.2C8.14 12.37 9.73 14.83 12.18 15.89C12.77 16.14 13.22 16.29 13.58 16.41C14.17 16.6 14.71 16.57 15.13 16.51C15.61 16.44 16.6 15.91 16.81 15.32C17.02 14.73 17.02 14.23 16.96 14.12C16.9 14.01 16.74 13.95 16.5 13.83C16.26 13.71 15.08 13.13 14.86 13.05C14.64 12.97 14.48 12.93 14.32 13.17C14.16 13.41 13.7 13.95 13.56 14.11C13.42 14.28 13.28 14.3 13.04 14.18C12.8 14.06 11.78 13.72 10.57 12.64C9.63 11.8 8.99 10.76 8.87 10.56C8.75 10.36 8.86 10.25 8.98 10.13C9.09 10.02 9.23 9.84 9.35 9.7C9.47 9.56 9.51 9.46 9.59 9.3C9.67 9.14 9.63 9 9.57 8.88C9.51 8.76 9.05 7.63 8.86 7.17C8.68 6.72 8.49 6.78 8.35 6.77C8.22 6.77 8.06 6.77 7.9 6.77L8.53 7.33Z" />
            </svg>
          )}

          <span className="sr-only">ElectroMart Customer Support (+91 9351227105)</span>
        </button>
      </aside>
    </>
  );
}
