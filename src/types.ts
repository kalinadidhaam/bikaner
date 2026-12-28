export type Lang = 'hi' | 'en';

export type GalleryCategory = 'vivah' | 'dharmik' | 'darshan' | 'seva' | 'social';

export type RegistrationRole = 'groom' | 'bride';

export type Gender = 'male' | 'female';

export type ApplicationStatus =
  | 'payment_verification_pending'
  | 'payment_verified'
  | 'confirmed'
  | 'rejected';

export type PaymentStatus = 'pending' | 'verified' | 'rejected';

export interface SiteSettings {
  siteNameHi: string;
  siteNameEn: string;
  subtitleHi: string;
  subtitleEn: string;
  logoUrl?: string;
  bannerImageUrl?: string;
  contactPhone: string;
  whatsappNumber: string;
  email: string;
  addressHi: string;
  addressEn: string;
  aboutHi: string;
  aboutEn: string;
  annualGoalCount: number;
  totalMarriedCount: number;
  statsVerified: boolean;
  statsNoteHi?: string;
  statsNoteEn?: string;
  registrationFee: number;
  upiId: string;
  qrCodeUrl?: string;
  updatedAt?: unknown;
}

export interface GalleryItem {
  id: string;
  titleHi: string;
  titleEn: string;
  captionHi?: string;
  captionEn?: string;
  category: GalleryCategory;
  imageUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RegistrationRecord {
  registrationId: string;
  statusLookupKey: string;
  role: RegistrationRole;
  fullName: string;
  fatherName: string;
  dob: string;
  age: number;
  gender: Gender;
  address: string;
  state: string;
  district: string;
  tehsil: string;
  villageCity: string;
  mobile: string;
  whatsapp: string;
  email: string;
  aadhaarRef?: string;
  photoUrl: string;
  amount: number;
  utrNumber: string;
  paymentDate: string;
  paymentScreenshotUrl?: string;
  status: ApplicationStatus;
  paymentStatus: PaymentStatus;
  adminRemarks?: string;
  consentAccepted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtIso?: string;
}

export interface PublicStatusRecord {
  registrationId: string;
  applicantDisplayName: string;
  role: RegistrationRole;
  amount: number;
  utrMasked: string;
  status: ApplicationStatus;
  paymentStatus: PaymentStatus;
  adminRemarks?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id?: string;
  name: string;
  mobile: string;
  email?: string;
  subject: string;
  message: string;
  createdAt?: unknown;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  name?: string;
  createdAt?: unknown;
}

export type ChatStatus = 'open' | 'resolved' | 'closed';

export type ChatSenderType = 'visitor' | 'admin';

export interface ChatRecord {
  docId: string;
  chatId: string;
  visitorName: string;
  visitorMobile: string;
  subject?: string;
  status: ChatStatus;
  lastMessageText: string;
  lastSenderType: ChatSenderType | 'none';
  lastMessageAt?: unknown;
  adminUnreadCount: number;
  visitorUnreadCount: number;
  visitorTyping: boolean;
  adminTyping: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessageRecord {
  id: string;
  chatId: string;
  text: string;
  senderType: ChatSenderType;
  readByVisitor: boolean;
  readByAdmin: boolean;
  createdAt?: unknown;
}

export interface ChatSettings {
  enabled: boolean;
  isOnline: boolean;
  welcomeMessageHi: string;
  welcomeMessageEn: string;
  offlineMessageHi: string;
  offlineMessageEn: string;
  soundEnabled: boolean;
  updatedAt?: unknown;
}

