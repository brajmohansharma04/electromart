export interface UserAddress {
  _id?: string;
  type: 'Home' | 'Work' | 'Other';
  fullName?: string;
  street?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  country?: string;
  phone?: string;
  isDefault?: boolean;
}

export interface UserPreferences {
  promotionalEmails?: boolean;
  orderUpdates?: boolean;
  deliveryNotifications?: boolean;
  newsletter?: boolean;
}

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  isActive?: boolean;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  addresses: UserAddress[];
  preferences?: UserPreferences;
  avatarUrl?: string;
  passwordChangedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}
