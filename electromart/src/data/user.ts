import { UserProfile } from "@/types/order.types";

export const sampleUser: UserProfile = {
  id: "usr-101",
  fullName: "Aarav Mehta",
  email: "aarav.mehta@example.com",
  phone: "+91 98765 43210",
  memberSince: "March 2024",
  addresses: [
    {
      id: "addr-1",
      type: "Home",
      fullName: "Aarav Mehta",
      street: "Flat 402, Green Glen Palms, Bellandur",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560103",
      phone: "+91 98765 43210",
      isDefault: true,
    },
    {
      id: "addr-2",
      type: "Work",
      fullName: "Aarav Mehta",
      street: "Tower B, 7th Floor, DLF Cyber City",
      city: "Gurugram",
      state: "Haryana",
      pinCode: "122002",
      phone: "+91 98765 43210",
      isDefault: false,
    },
  ],
};
