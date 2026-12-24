"use client";

import React, { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import { 
  Search, 
  UserPlus, 
  Mail, 
  Phone, 
  MapPin, 
  X, 
  Calendar
} from "lucide-react";
import { AdminCustomer } from "@/types/admin.types";
import { formatCurrency } from "@/utils/formatCurrency";
import { useToast } from "@/components/common/Toast";
import { getAdminCustomers } from "@/services/adminService";
import InternationalPhoneInput from "@/components/common/InternationalPhoneInput";

interface AdminCustomersViewProps {
  initialCustomers: AdminCustomer[];
}

export default function AdminCustomersView({ initialCustomers }: AdminCustomersViewProps) {
  const [customers, setCustomers] = useState<AdminCustomer[]>(initialCustomers);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [viewingCustomer, setViewingCustomer] = useState<AdminCustomer | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    getAdminCustomers()
      .then((res) => {
        if (!isMounted) return;
        if (res.success && Array.isArray(res.customers) && res.customers.length > 0) {
          setCustomers(res.customers);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // New customer form
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    state: "Karnataka",
  });

  const { showToast } = useToast();

  const filteredCustomers = useMemo(() => {
    return customers.filter((cust) => {
      const matchSearch =
        cust.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cust.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        cust.city.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus =
        selectedStatus === "all" || cust.status === selectedStatus;

      return matchSearch && matchStatus;
    });
  }, [customers, searchQuery, selectedStatus]);

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerForm.name || !newCustomerForm.email || !newCustomerForm.phone) {
      showToast("Validation Error", "Please fill required fields (Name, Email, Phone).", "warning");
      return;
    }

    const newCust: AdminCustomer = {
      id: `cust-${Date.now()}`,
      name: newCustomerForm.name,
      email: newCustomerForm.email,
      phone: newCustomerForm.phone,
      city: newCustomerForm.city || "Bengaluru",
      state: newCustomerForm.state,
      totalOrders: 0,
      totalSpent: 0,
      status: "Active",
      joinedDate: new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80",
    };

    setCustomers([newCust, ...customers]);
    setIsAddModalOpen(false);
    setNewCustomerForm({
      name: "",
      email: "",
      phone: "",
      city: "",
      state: "Karnataka",
    });
    showToast("Customer Added", `${newCust.name} added to customer directory.`, "success");
  };

  return (
    <div className="space-y-6">
      {/* Top Filter Bar */}
      <div className="rounded-3xl bg-white border border-natural-beige p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] sm:min-w-[300px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, email or city..."
              className="w-full rounded-2xl border border-natural-beige pl-10 pr-4 py-2 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
            />
          </div>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-2xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active Customers</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white px-5 py-2.5 font-bold text-xs shadow-sm transition-all cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Customers Table */}
      <div className="rounded-3xl bg-white border border-natural-beige overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-coffee-brown">
            <thead>
              <tr className="border-b border-natural-beige bg-warm-ivory/30 text-coffee-brown/60 uppercase font-bold text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Total Orders</th>
                <th className="py-3.5 px-4">Total Spent</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-natural-beige/40">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-coffee-brown/60">
                    No customer records matched your query.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-warm-ivory/30 transition-colors">
                    {/* Avatar & Name */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-10 w-10 shrink-0 rounded-full overflow-hidden bg-natural-beige border border-natural-beige">
                          <Image
                            src={cust.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"}
                            alt={cust.name}
                            fill
                            sizes="40px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-bold text-coffee-brown">
                            {cust.name}
                          </p>
                          <span className="text-[10px] text-coffee-brown/60">
                            Joined {cust.joinedDate}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-coffee-brown">{cust.email}</p>
                      <span className="text-[10px] text-coffee-brown/60">{cust.phone}</span>
                    </td>

                    {/* Location */}
                    <td className="py-3.5 px-4 text-coffee-brown/80">
                      {cust.city}, {cust.state}
                    </td>

                    {/* Orders */}
                    <td className="py-3.5 px-4 font-semibold">
                      {cust.totalOrders} {cust.totalOrders === 1 ? "order" : "orders"}
                    </td>

                    {/* Spent */}
                    <td className="py-3.5 px-4 font-bold text-coffee-brown">
                      {formatCurrency(cust.totalSpent)}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border uppercase tracking-wider ${
                          cust.status === "Active"
                            ? "bg-olive-green/15 text-olive-green border-olive-green/30"
                            : "bg-gray-200 text-gray-700 border-gray-300"
                        }`}
                      >
                        {cust.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setViewingCustomer(cust)}
                        className="px-3 py-1.5 rounded-xl border border-natural-beige text-xs font-semibold text-coffee-brown hover:bg-olive-green hover:text-white transition-colors cursor-pointer"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CUSTOMER DETAILS MODAL */}
      {viewingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-brown/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-natural-beige p-6 sm:p-8 max-w-md w-full shadow-2xl relative">
            <button
              type="button"
              onClick={() => setViewingCustomer(null)}
              className="absolute top-5 right-5 p-1.5 rounded-xl text-coffee-brown/60 hover:text-coffee-brown hover:bg-warm-ivory"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-4 pb-4 border-b border-natural-beige">
              <div className="relative h-14 w-14 shrink-0 rounded-2xl overflow-hidden bg-natural-beige border border-natural-beige">
                <Image
                  src={viewingCustomer.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80"}
                  alt={viewingCustomer.name}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
              <div>
                <h3 className="text-base font-bold text-coffee-brown">
                  {viewingCustomer.name}
                </h3>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-olive-green/15 text-olive-green">
                  {viewingCustomer.status} Customer
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center gap-2.5 text-coffee-brown/80">
                <Mail className="h-4 w-4 text-olive-green shrink-0" />
                <span>{viewingCustomer.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-coffee-brown/80">
                <Phone className="h-4 w-4 text-olive-green shrink-0" />
                <span>{viewingCustomer.phone}</span>
              </div>
              <div className="flex items-center gap-2.5 text-coffee-brown/80">
                <MapPin className="h-4 w-4 text-olive-green shrink-0" />
                <span>
                  {viewingCustomer.city}, {viewingCustomer.state}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-coffee-brown/80">
                <Calendar className="h-4 w-4 text-olive-green shrink-0" />
                <span>Member since {viewingCustomer.joinedDate}</span>
              </div>
            </div>

            <div className="mt-5 p-4 rounded-2xl bg-warm-ivory/60 border border-natural-beige/80 grid grid-cols-2 gap-3 text-center">
              <div>
                <span className="text-[10px] font-bold uppercase text-coffee-brown/60 block">
                  Orders Placed
                </span>
                <span className="text-lg font-extrabold text-coffee-brown">
                  {viewingCustomer.totalOrders}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-coffee-brown/60 block">
                  Lifetime Value
                </span>
                <span className="text-lg font-extrabold text-olive-green">
                  {formatCurrency(viewingCustomer.totalSpent)}
                </span>
              </div>
            </div>

            <div className="pt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                className="w-full py-2.5 rounded-xl bg-olive-green text-pure-white font-bold text-xs hover:bg-olive-dark shadow-xs"
              >
                Close Customer Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-brown/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-natural-beige p-6 sm:p-8 max-w-md w-full shadow-2xl relative">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-5 right-5 p-1.5 rounded-xl text-coffee-brown/60 hover:text-coffee-brown hover:bg-warm-ivory"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-bold text-coffee-brown pb-2 border-b border-natural-beige">
              Register Demo Customer
            </h3>

            <form onSubmit={handleAddCustomer} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-coffee-brown mb-1">
                  Customer Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newCustomerForm.name}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, name: e.target.value })}
                  placeholder="e.g. Rahul Sen"
                  className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee-brown mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={newCustomerForm.email}
                  onChange={(e) => setNewCustomerForm({ ...newCustomerForm, email: e.target.value })}
                  placeholder="rahul.sen@example.com"
                  className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-coffee-brown mb-1">
                  Phone Number *
                </label>
                <InternationalPhoneInput
                  value={newCustomerForm.phone}
                  onChange={(val) => setNewCustomerForm({ ...newCustomerForm, phone: val })}
                  placeholder="Enter customer phone"
                  rounded="xl"
                  sizeVariant="md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={newCustomerForm.city}
                    onChange={(e) => setNewCustomerForm({ ...newCustomerForm, city: e.target.value })}
                    placeholder="Kolkata"
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={newCustomerForm.state}
                    onChange={(e) => setNewCustomerForm({ ...newCustomerForm, state: e.target.value })}
                    placeholder="West Bengal"
                    className="w-full rounded-xl border border-natural-beige px-3 py-2 text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-natural-beige text-coffee-brown font-semibold hover:bg-warm-ivory"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-olive-green text-pure-white font-bold hover:bg-olive-dark shadow-xs"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
