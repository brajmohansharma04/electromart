"use client";

import React, { useState } from "react";
import { 
  MapPin, 
  Plus, 
  Edit3, 
  Trash2, 
  Check, 
  CheckCircle2, 
  Home, 
  Briefcase, 
  Building2, 
  Loader2, 
  X,
  Phone,
  User as UserIcon
} from "lucide-react";
import { UserAddress } from "@/types/user.types";
import { 
  addAddress, 
  updateAddress, 
  deleteAddress, 
  setDefaultAddress 
} from "@/services/accountService";
import { useToast } from "@/components/common/Toast";

interface AddressesViewProps {
  addresses: UserAddress[];
  onAddressesUpdated: (addresses: UserAddress[]) => void;
}

export default function AddressesView({
  addresses,
  onAddressesUpdated,
}: AddressesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Form State
  const [type, setType] = useState<"Home" | "Work" | "Other">("Home");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [country, setCountry] = useState("India");
  const [isDefault, setIsDefault] = useState(false);

  const { showToast } = useToast();

  const openAddModal = () => {
    setEditingAddress(null);
    setType("Home");
    setFullName("");
    setPhone("");
    setStreet("");
    setCity("");
    setState("");
    setPinCode("");
    setCountry("India");
    setIsDefault(addresses.length === 0);
    setModalOpen(true);
  };

  const openEditModal = (addr: UserAddress) => {
    setEditingAddress(addr);
    setType(addr.type || "Home");
    setFullName(addr.fullName || "");
    setPhone(addr.phone || "");
    setStreet(addr.street || "");
    setCity(addr.city || "");
    setState(addr.state || "");
    setPinCode(addr.pinCode || "");
    setCountry(addr.country || "India");
    setIsDefault(!!addr.isDefault);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || !phone.trim() || !street.trim() || !city.trim() || !state.trim() || !pinCode.trim()) {
      showToast("Missing Fields", "Please complete all required address fields.", "warning");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        type,
        fullName: fullName.trim(),
        phone: phone.trim(),
        street: street.trim(),
        city: city.trim(),
        state: state.trim(),
        pinCode: pinCode.trim(),
        country: country.trim() || "India",
        isDefault,
      };

      if (editingAddress && editingAddress._id) {
        const res = await updateAddress(editingAddress._id, payload);
        if (res.success && res.addresses) {
          onAddressesUpdated(res.addresses);
          showToast("Address Updated", "Delivery address updated successfully.", "success");
          setModalOpen(false);
        } else {
          showToast("Error", res.message || "Failed to update address.", "warning");
        }
      } else {
        const res = await addAddress(payload);
        if (res.success && res.addresses) {
          onAddressesUpdated(res.addresses);
          showToast("Address Added", "New delivery address added.", "success");
          setModalOpen(false);
        } else {
          showToast("Error", res.message || "Failed to add address.", "warning");
        }
      }
    } catch {
      showToast("Network Error", "Unable to save address. Please try again.", "warning");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!confirm("Are you sure you want to delete this delivery address?")) return;

    setDeletingId(id);
    try {
      const res = await deleteAddress(id);
      if (res.success && res.addresses) {
        onAddressesUpdated(res.addresses);
        showToast("Address Deleted", "Delivery address removed.", "info");
      }
    } catch {
      showToast("Error", "Could not delete address.", "warning");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSetDefault = async (id?: string) => {
    if (!id) return;
    try {
      const res = await setDefaultAddress(id);
      if (res.success && res.addresses) {
        onAddressesUpdated(res.addresses);
        showToast("Default Updated", "Primary shipping address updated.", "success");
      }
    } catch {
      showToast("Error", "Could not update default address.", "warning");
    }
  };

  const getIcon = (addrType: string) => {
    if (addrType === "Work") return Briefcase;
    if (addrType === "Other") return Building2;
    return Home;
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-coffee-brown">
            Delivery Addresses
          </h2>
          <p className="text-xs text-coffee-brown/60 mt-0.5">
            Manage your saved delivery locations for quick, one-click checkout.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-white px-5 py-2.5 text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Address</span>
        </button>
      </div>

      {/* Address Cards Grid */}
      {addresses.length === 0 ? (
        <div className="rounded-3xl bg-white border border-natural-beige p-12 text-center shadow-xs">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-natural-beige/50 text-coffee-brown/60 mx-auto mb-3">
            <MapPin className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-coffee-brown">No delivery addresses yet</h3>
          <p className="text-xs text-coffee-brown/60 mt-1 max-w-sm mx-auto mb-5">
            Add your shipping details once to enjoy instant, hassle-free checkout.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="rounded-2xl bg-olive-green text-white px-5 py-2.5 text-xs font-bold shadow-xs hover:bg-olive-dark transition-colors cursor-pointer"
          >
            Add Address Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {addresses.map((addr) => {
            const Icon = getIcon(addr.type);
            const isDeleting = deletingId === addr._id;

            return (
              <div
                key={addr._id}
                className={`relative rounded-3xl bg-white border p-6 flex flex-col justify-between transition-all duration-200 hover:shadow-md ${
                  addr.isDefault
                    ? "border-olive-green shadow-xs"
                    : "border-natural-beige"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-warm-ivory text-olive-green">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-xs font-bold text-coffee-brown">
                        {addr.type}
                      </span>
                    </div>

                    {addr.isDefault ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-olive-green/15 text-olive-dark text-[10px] font-extrabold px-2.5 py-0.5 border border-olive-green/30">
                        <Check className="h-3 w-3 text-olive-dark" />
                        <span>Default</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr._id)}
                        className="text-[11px] font-bold text-coffee-brown/60 hover:text-olive-green transition-colors cursor-pointer"
                      >
                        Set as Default
                      </button>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-coffee-brown">
                    {addr.fullName}
                  </h3>
                  <p className="text-xs text-coffee-brown/80 mt-1 leading-relaxed">
                    {addr.street}
                  </p>
                  <p className="text-xs text-coffee-brown/80">
                    {addr.city}, {addr.state} – {addr.pinCode}
                  </p>
                  <p className="text-xs text-coffee-brown/60 mt-1">
                    {addr.country || "India"}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-coffee-brown/80">
                    <Phone className="h-3.5 w-3.5 text-olive-green" />
                    <span>{addr.phone}</span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-natural-beige/70 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => openEditModal(addr)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-olive-green hover:underline cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(addr._id)}
                    disabled={isDeleting}
                    className="inline-flex items-center gap-1 text-xs font-bold text-terracotta hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Address Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-fadeIn">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-natural-beige mb-5">
              <div>
                <h3 className="text-lg font-bold text-coffee-brown">
                  {editingAddress ? "Edit Delivery Address" : "Add Delivery Address"}
                </h3>
                <p className="text-xs text-coffee-brown/60 mt-0.5">
                  Enter complete shipping coordinates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-coffee-brown/40 hover:text-coffee-brown cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Address Type */}
              <div>
                <label className="block font-bold text-coffee-brown mb-1.5">
                  Address Type
                </label>
                <div className="flex items-center gap-2">
                  {(["Home", "Work", "Other"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        type === t
                          ? "bg-olive-green text-white shadow-xs"
                          : "bg-warm-ivory text-coffee-brown hover:bg-natural-beige/60"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Full Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Recipient Full Name <span className="text-terracotta">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    required
                    className="w-full rounded-xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    Contact Phone Number <span className="text-terracotta">*</span>
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    required
                    className="w-full rounded-xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Street Address */}
              <div>
                <label className="block font-bold text-coffee-brown mb-1">
                  House / Flat / Street / Landmark <span className="text-terracotta">*</span>
                </label>
                <textarea
                  rows={2}
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="e.g. Flat 402, Green Valley Apartments, MG Road"
                  required
                  className="w-full rounded-xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
                />
              </div>

              {/* City, State, PIN */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    City <span className="text-terracotta">*</span>
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Bengaluru"
                    required
                    className="w-full rounded-xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    State <span className="text-terracotta">*</span>
                  </label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="Karnataka"
                    required
                    className="w-full rounded-xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-coffee-brown mb-1">
                    PIN Code <span className="text-terracotta">*</span>
                  </label>
                  <input
                    type="text"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="560001"
                    required
                    className="w-full rounded-xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Country */}
              <div>
                <label className="block font-bold text-coffee-brown mb-1">
                  Country
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="India"
                  className="w-full rounded-xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
                />
              </div>

              {/* Set as Default Checkbox */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="defaultAddressCheckbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="h-4 w-4 rounded-md border-natural-beige text-olive-green focus:ring-olive-green cursor-pointer"
                />
                <label htmlFor="defaultAddressCheckbox" className="font-semibold text-coffee-brown cursor-pointer">
                  Use this address as my primary delivery location
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-natural-beige mt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-xs font-bold text-coffee-brown/70 hover:bg-warm-ivory transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-olive-green hover:bg-olive-dark text-white px-5 py-2.5 text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : editingAddress ? "Save Changes" : "Add Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
