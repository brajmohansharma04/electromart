"use client";

import React, { useState, useEffect } from "react";
import { 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  Search, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  FileText, 
  ArrowUpDown, 
  Clock, 
  Info,
  ChevronDown,
  ChevronUp,
  Loader2,
  X
} from "lucide-react";
import { formatCurrency } from "@/utils/formatCurrency";
import { API_BASE_URL } from "@/config/api";

interface FraudLogItem {
  _id: string;
  orderNumber: string;
  userEmail: string;
  customerName: string;
  customerPhone: string;
  orderAmount: number;
  paymentMethod: string;
  riskScore: number;
  riskLevel: "Low" | "Medium" | "High";
  flags: string[];
  status: "pending_review" | "cleared" | "flagged_fraud";
  adminNotes?: string;
  reviewedBy?: { name: string; email: string };
  reviewedAt?: string;
  createdAt: string;
}

interface FraudStats {
  totalScreened: number;
  highRisk: number;
  mediumRisk: number;
  pendingReview: number;
  cleared: number;
}

export default function AdminFraudPage() {
  const [logs, setLogs] = useState<FraudLogItem[]>([]);
  const [stats, setStats] = useState<FraudStats>({
    totalScreened: 0,
    highRisk: 0,
    mediumRisk: 0,
    pendingReview: 0,
    cleared: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Expanded triggers row
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  // Notes Modal
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<FraudLogItem | null>(null);
  const [adminNoteText, setAdminNoteText] = useState("");
  const [isSavingNote, setIsSavingNote] = useState(false);

  const fetchFraudData = React.useCallback(async () => {
    try {
      const statsRes = await fetch(`${API_BASE_URL}/api/admin/fraud/stats`, {
        credentials: "include",
      });
      const statsData = await statsRes.json();
      if (statsData.success && statsData.stats) {
        setStats(statsData.stats);
      }

      let url = `${API_BASE_URL}/api/admin/fraud?status=${statusFilter}&riskLevel=${riskFilter}`;
      if (searchQuery.trim()) {
        url += `&q=${encodeURIComponent(searchQuery.trim())}`;
      }

      const logsRes = await fetch(url, { credentials: "include" });
      const logsData = await logsRes.json();
      if (logsData.success && logsData.logs) {
        setLogs(logsData.logs);
      }
    } catch (err) {
      console.error("Error loading fraud intelligence data:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, riskFilter, searchQuery]);

  useEffect(() => {
    const timerId = setTimeout(() => {
      void fetchFraudData();
    }, 0);
    return () => clearTimeout(timerId);
  }, [fetchFraudData]);

  const handleUpdateStatus = async (id: string, newStatus: FraudLogItem["status"]) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/fraud/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setLogs((prev) =>
          prev.map((l) => (l._id === id ? { ...l, status: newStatus } : l))
        );
        // Refresh stats
        fetch(`${API_BASE_URL}/api/admin/fraud/stats`, { credentials: "include" })
          .then((r) => r.json())
          .then((d) => d.success && setStats(d.stats));
      }
    } catch (err) {
      console.error("Error updating fraud status:", err);
    }
  };

  const handleSaveNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLog) return;
    setIsSavingNote(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/fraud/${selectedLog._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ adminNotes: adminNoteText }),
      });
      const data = await res.json();
      if (data.success) {
        setLogs((prev) =>
          prev.map((l) => (l._id === selectedLog._id ? { ...l, adminNotes: adminNoteText } : l))
        );
        setIsNoteModalOpen(false);
      }
    } catch (err) {
      console.error("Error saving note:", err);
    } finally {
      setIsSavingNote(false);
    }
  };

  const openNoteModal = (log: FraudLogItem) => {
    setSelectedLog(log);
    setAdminNoteText(log.adminNotes || "");
    setIsNoteModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-red-100 text-red-600">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Fraud Detection & Risk Intelligence
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Real-time behavioral risk scoring, rapid velocity analysis, and order fraud screening.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchFraudData}
          className="p-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 self-start sm:self-auto cursor-pointer"
          title="Refresh"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
          <p className="text-[11px] font-bold text-slate-400 uppercase">Screened</p>
          <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1">{stats.totalScreened}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-red-200 shadow-sm bg-red-50/30">
          <p className="text-[11px] font-bold text-red-600 uppercase flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
            <span>High Risk</span>
          </p>
          <p className="text-xl sm:text-2xl font-black text-red-700 mt-1">{stats.highRisk}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-amber-200 shadow-sm bg-amber-50/30">
          <p className="text-[11px] font-bold text-amber-600 uppercase">Medium Risk</p>
          <p className="text-xl sm:text-2xl font-black text-amber-700 mt-1">{stats.mediumRisk}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-blue-200 shadow-sm bg-blue-50/30">
          <p className="text-[11px] font-bold text-blue-600 uppercase">Pending Review</p>
          <p className="text-xl sm:text-2xl font-black text-blue-700 mt-1">{stats.pendingReview}</p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-sm bg-emerald-50/30">
          <p className="text-[11px] font-bold text-emerald-600 uppercase">Cleared Safe</p>
          <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">{stats.cleared}</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchFraudData();
          }}
          className="relative w-full sm:w-80"
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Order #, Email, Name..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </form>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-semibold">Risk:</span>
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-bold text-slate-700"
            >
              <option value="all">All Risk Levels</option>
              <option value="High">High Risk (71–100)</option>
              <option value="Medium">Medium Risk (35–70)</option>
              <option value="Low">Low Risk (0–34)</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-semibold">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-bold text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="pending_review">Pending Review</option>
              <option value="flagged_fraud">Flagged Fraud</option>
              <option value="cleared">Cleared</option>
            </select>
          </div>
        </div>
      </div>

      {/* Fraud Screening Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                <th className="p-4">Order Details</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Amount & Payment</th>
                <th className="p-4">Risk Score</th>
                <th className="p-4">Triggers & Signals</th>
                <th className="p-4">Review Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-blue-600" />
                    <span>Analyzing fraud logs...</span>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    No flagged transactions matching your criteria.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const isExpanded = expandedRow === log._id;
                  return (
                    <React.Fragment key={log._id}>
                      <tr className="hover:bg-slate-50/60 transition-colors">
                        <td className="p-4 font-mono">
                          <p className="font-bold text-slate-900">{log.orderNumber}</p>
                          <span className="text-[10px] text-slate-400">
                            {new Date(log.createdAt).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-slate-900">{log.customerName || "Customer"}</p>
                          <p className="text-[11px] text-slate-500">{log.userEmail}</p>
                          {log.customerPhone && (
                            <p className="text-[10px] text-slate-400 font-mono">Ph: {log.customerPhone}</p>
                          )}
                        </td>
                        <td className="p-4">
                          <p className="font-bold text-slate-900">{formatCurrency(log.orderAmount)}</p>
                          <p className="text-[11px] text-slate-500">{log.paymentMethod}</p>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col gap-1 w-28">
                            <div className="flex items-center justify-between">
                              <span
                                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                                  log.riskLevel === "High"
                                    ? "bg-red-100 text-red-700"
                                    : log.riskLevel === "Medium"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-emerald-100 text-emerald-700"
                                }`}
                              >
                                {log.riskLevel} ({log.riskScore})
                              </span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  log.riskLevel === "High"
                                    ? "bg-red-600"
                                    : log.riskLevel === "Medium"
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                                }`}
                                style={{ width: `${log.riskScore}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="p-4 max-w-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] text-slate-700 font-medium line-clamp-1">
                              {log.flags[0] || "No flags detected."}
                            </span>
                            {log.flags.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setExpandedRow(isExpanded ? null : log._id)}
                                className="text-[10px] text-blue-600 font-bold hover:underline shrink-0 flex items-center"
                              >
                                <span>+{log.flags.length - 1} more</span>
                                {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <span
                            className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                              log.status === "cleared"
                                ? "bg-emerald-100 text-emerald-800"
                                : log.status === "flagged_fraud"
                                ? "bg-red-100 text-red-800 border border-red-200"
                                : "bg-blue-100 text-blue-800"
                            }`}
                          >
                            {log.status === "flagged_fraud"
                              ? "FRAUD HELD"
                              : log.status === "cleared"
                              ? "CLEARED"
                              : "PENDING REVIEW"}
                          </span>
                        </td>
                        <td className="p-4 text-right space-x-1.5">
                          <button
                            type="button"
                            onClick={() => openNoteModal(log)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                            title="Investigation notes"
                          >
                            <FileText className="h-4 w-4" />
                          </button>
                          {log.status !== "cleared" && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(log._id, "cleared")}
                              className="px-2.5 py-1 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold text-[10px] cursor-pointer"
                            >
                              Clear Safe
                            </button>
                          )}
                          {log.status !== "flagged_fraud" && (
                            <button
                              type="button"
                              onClick={() => handleUpdateStatus(log._id, "flagged_fraud")}
                              className="px-2.5 py-1 rounded-lg text-red-700 bg-red-50 hover:bg-red-100 font-bold text-[10px] cursor-pointer"
                            >
                              Hold as Fraud
                            </button>
                          )}
                        </td>
                      </tr>

                      {/* Expandable all triggers */}
                      {isExpanded && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={7} className="p-4 pl-8 border-b border-slate-200">
                            <p className="font-bold text-[11px] text-slate-700 mb-2 uppercase tracking-wider">
                              All Behavioral Flags Triggered:
                            </p>
                            <ul className="list-disc pl-5 space-y-1 text-slate-600 text-xs">
                              {log.flags.map((f, i) => (
                                <li key={i}>{f}</li>
                              ))}
                            </ul>
                            {log.adminNotes && (
                              <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                                <strong>Admin Note:</strong> {log.adminNotes}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Investigation Notes Modal */}
      {isNoteModalOpen && selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
                  <FileText className="h-4 w-4" />
                </div>
                <h3 className="font-extrabold text-slate-900 text-base">
                  Investigation Note
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNoteModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNotes} className="mt-4 space-y-3 text-xs">
              <p className="text-slate-600">
                Order: <strong className="font-mono text-slate-900">{selectedLog.orderNumber}</strong> ({selectedLog.customerName})
              </p>
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Security Audit Note / Findings
                </label>
                <textarea
                  rows={4}
                  value={adminNoteText}
                  onChange={(e) => setAdminNoteText(e.target.value)}
                  placeholder="Record customer verification call details, address validation, or card holder match..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNoteModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingNote}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-sm disabled:opacity-50"
                >
                  {isSavingNote ? "Saving..." : "Save Note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
