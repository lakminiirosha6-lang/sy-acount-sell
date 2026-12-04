export interface FFAccount {
  id: string;
  title: string;
  level: number;
  likes: number;
  price: number;
  region: string;
  rank: 'Gold' | 'Platinum' | 'Diamond' | 'Heroic' | 'Grandmaster';
  characters: string[];
  evoGuns: string[];
  rareBundles: string[];
  description: string;
  descriptionSi?: string;  // Optional Sinhala description
  contactNo: string;
  sellerName: string;
  paymentMethods: string[];
  images: string[];
  verified: boolean;
  featured: boolean;
  postedDate: string;
  ezCashNo?: string;
  gameEmail?: string;
  gamePassword?: string;
  buyerUsername?: string;
  buyerEmail?: string;
  buyerWhatsApp?: string;
  receiptImage?: string;
  ezCashRefCode?: string;
  paymentStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  voucherApplied?: string;
  voucherDiscount?: number;
  isPartialPayment?: boolean;
  partialPaidAmount?: number;
}

export interface Voucher {
  code: string;
  discountAmount: number; // in LKR
  isUsed: boolean;
  usedBy?: string; // Username of member who used it
  usedDate?: string;
  createdAt: string;
}

export interface SellRequest {
  id: string;
  title: string;
  level: number;
  likes: number;
  price: number;
  region: string;
  rank: string;
  characters: string;
  evoGuns: string;
  rareBundles: string;
  description: string;
  contactNo: string;
  sellerName: string;
  status: 'pending' | 'approved' | 'rejected';
  date: string;
}

export interface WebConfig {
  siteName: string;
  logoText: string;
  adminWhatsApp: string;
  bannerTitleEn: string;
  bannerTitleSi: string;
  bannerDescEn: string;
  bannerDescSi: string;
  footerTextEn: string;
}

export interface Member {
  id: string;
  username: string;
  whatsapp: string;
  role: 'admin' | 'user';
  banned: boolean;
  registeredDate: string;
}

export interface EzCashRefRecord {
  id: string;
  refCode: string;
  amount: number;
  isClaimed: boolean;
  claimedBy?: string;
  claimedDate?: string;
  associatedAccountId?: string;
  createdAt: string;
}

export interface WalletDeposit {
  id: string;
  userUid: string;
  userEmail: string;
  userName: string;
  userWhatsApp: string;
  amount: number;
  paymentMethod: 'ref_code' | 'screenshot';
  ezCashRefCode?: string;
  receiptImage?: string;
  status: 'pending' | 'approved' | 'rejected';
  autoApproved?: boolean;
  createdAt: string;
  processedAt?: string;
}
