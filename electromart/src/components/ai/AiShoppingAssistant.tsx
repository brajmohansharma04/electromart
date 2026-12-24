"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { 
  Sparkles, 
  X, 
  Send, 
  Bot, 
  User, 
  ShoppingCart, 
  Check, 
  ChevronRight, 
  Trash2, 
  Loader2,
  ExternalLink,
  MessageSquare
} from "lucide-react";
import { useStore } from "@/providers/StoreProvider";
import { formatCurrency } from "@/utils/formatCurrency";
import { Product } from "@/types/product.types";
import { API_BASE_URL } from "@/config/api";

interface RecommendedProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviewCount: number;
  stock: number;
  brand: string;
  category: string;
  image: string;
  productType: "new" | "used";
  condition: string;
}

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  recommendedProducts?: RecommendedProduct[];
  quickChips?: string[];
  timestamp?: string;
}

export default function AiShoppingAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "initial",
      sender: "assistant",
      text: "Hello! 👋 I'm your **ElectroMart AI Shopping Assistant**.\n\nTell me your budget, preferred device, or requirements (e.g. *\"smartphones under ₹25,000\"* or *\"best wireless earbuds for gym\"*), and I will find the best recommendations from our catalog!",
      quickChips: [
        "Phones under ₹25,000",
        "Best laptops for work",
        "Noise cancelling earbuds",
        "Active discount coupons",
      ],
      timestamp: "10:00 AM",
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [addedIds, setAddedIds] = useState<{ [key: string]: boolean }>({});

  const { addToCart } = useStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageSeqRef = useRef(0);

  const nextMessageId = (prefix: string) => {
    messageSeqRef.current += 1;
    return `${prefix}-${messageSeqRef.current}`;
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessage = {
      id: nextMessageId("user"),
      sender: "user",
      text,
      timestamp: "Just now",
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          conversationHistory: messages.map((m) => ({
            role: m.sender,
            content: m.text,
          })),
        }),
      });

      const data = await res.json();

      const assistantMessage: ChatMessage = {
        id: nextMessageId("assistant"),
        sender: "assistant",
        text: data.reply || "I found these options for you:",
        recommendedProducts: data.recommendedProducts || [],
        quickChips: data.quickChips || [],
        timestamp: "Just now",
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      console.error("AI Assistant error:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId("assistant-err"),
          sender: "assistant",
          text: "I encountered a brief connection error checking our inventory. Please try asking again!",
          timestamp: "Just now",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddToCart = (product: RecommendedProduct) => {
    const storeProduct: Product = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      originalPrice: product.originalPrice,
      stock: product.stock,
      category: product.category,
      brand: product.brand,
      rating: product.rating,
      reviewCount: product.reviewCount,
      isFeatured: false,
      productType: product.productType,
      condition: product.condition as Product["condition"],
      images: product.image ? [product.image] : [],
      description: product.name,
      specifications: {},
    };

    addToCart(storeProduct, 1);
    setAddedIds((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1800);
  };

  const clearChat = () => {
    setMessages([
      {
        id: "initial-reset",
        sender: "assistant",
        text: "Chat cleared! How can I help you discover electronics today?",
        quickChips: [
          "Phones under ₹25,000",
          "Best laptops for work",
          "Active discount coupons",
        ],
        timestamp: "Just now",
      },
    ]);
  };

  return (
    <>
      {/* Floating Launcher Button (Stacked neatly above WhatsApp button) */}
      <div className="fixed bottom-22 right-5 sm:bottom-24 sm:right-6 z-40 flex items-center gap-2">
        {!isOpen && (
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/90 text-white text-[11px] font-bold shadow-lg border border-slate-700 animate-in fade-in slide-in-from-right-3 duration-300">
            <Sparkles className="h-3 w-3 text-sky-400" />
            <span>ElectroMart AI</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? "Close AI Assistant" : "Open AI Assistant"}
          className={`h-14 w-14 rounded-full flex items-center justify-center text-white shadow-2xl transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer ${
            isOpen
              ? "bg-slate-800 hover:bg-slate-700 rotate-90"
              : "bg-gradient-to-tr from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 shadow-blue-500/40 ring-4 ring-blue-400/20"
          }`}
        >
          {isOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Sparkles className="h-7 w-7 text-white animate-pulse" />
          )}
        </button>
      </div>

      {/* Modern Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 w-[92vw] sm:w-[420px] max-w-[450px] h-[580px] max-h-[80vh] bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white font-bold">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm flex items-center gap-1.5">
                  <span>ElectroMart AI Assistant</span>
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                </h3>
                <p className="text-[11px] text-blue-100 font-medium">
                  Smart Catalog Search & Advice
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearChat}
                className="p-1.5 rounded-xl hover:bg-white/20 text-blue-100 hover:text-white transition-colors cursor-pointer"
                title="Clear conversation"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/20 text-blue-100 hover:text-white transition-colors cursor-pointer"
                title="Close chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-slate-50/60 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                {msg.sender === "assistant" && (
                  <div className="h-7 w-7 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div className={`max-w-[85%] space-y-2`}>
                  <div
                    className={`p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                      msg.sender === "user"
                        ? "bg-blue-600 text-white font-medium rounded-tr-xs shadow-sm"
                        : "bg-white text-slate-800 border border-slate-200/80 rounded-tl-xs shadow-xs"
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* Recommended Products Carousel Cards */}
                  {msg.recommendedProducts && msg.recommendedProducts.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {msg.recommendedProducts.map((p) => (
                        <div
                          key={p.id}
                          className="bg-white rounded-2xl p-2.5 border border-slate-200/80 shadow-xs flex items-center gap-3 hover:border-blue-400 transition-colors"
                        >
                          <div className="relative w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-100">
                            {p.image ? (
                              <Image src={p.image} alt={p.name} fill className="object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-400">
                                IMG
                              </div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0">
                            <Link
                              href={`/products/${p.slug}`}
                              className="font-bold text-slate-900 hover:text-blue-600 transition-colors line-clamp-1 text-[11px]"
                            >
                              {p.name}
                            </Link>
                            <div className="flex items-baseline gap-1.5 mt-0.5">
                              <span className="font-extrabold text-blue-600 text-xs">
                                {formatCurrency(p.price)}
                              </span>
                              {p.originalPrice > p.price && (
                                <span className="text-[10px] text-slate-400 line-through">
                                  {formatCurrency(p.originalPrice)}
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] text-slate-500 font-medium">
                              {p.productType === "used" ? "Certified Refurbished" : "Brand New"} • {p.rating} ⭐
                            </span>
                          </div>

                          {/* 1-Click Add to Cart button */}
                          <button
                            type="button"
                            onClick={() => handleAddToCart(p)}
                            className={`p-2 rounded-xl transition-all cursor-pointer shrink-0 ${
                              addedIds[p.id]
                                ? "bg-emerald-600 text-white"
                                : "bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white"
                            }`}
                            title="Add to Cart"
                          >
                            {addedIds[p.id] ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              <ShoppingCart className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Quick Chips */}
                  {msg.quickChips && msg.quickChips.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {msg.quickChips.map((chip, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSendMessage(chip)}
                          className="px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold border border-blue-200 transition-colors cursor-pointer"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-2.5 items-center text-slate-400">
                <div className="h-7 w-7 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="bg-white p-3 rounded-2xl border border-slate-200 rounded-tl-xs flex items-center gap-1.5 shadow-xs">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                  <span className="text-[11px] font-medium text-slate-600">
                    AI is scanning catalog & specs...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask anything (e.g. phones under ₹20,000)..."
              disabled={isLoading}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isLoading || !inputValue.trim()}
              className="h-9 w-9 rounded-xl bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center shadow-sm disabled:opacity-40 transition-all cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
