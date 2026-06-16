export type UserRole = 'BUSINESSMAN' | 'SUPPLIER' | 'PENDING';
export type BatchStatus =
  | 'PENDIENTE'
  | 'ACEPTADO'
  | 'RECHAZADO'
  | 'COMPLETADO'
  | 'POR_ENVIAR'
  | 'ENVIADO';
export type RequestStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'CANCELLED';
export type ObservationStatus =
  | 'PENDIENTE'
  | 'EN_REVISION'
  | 'RESUELTA'
  | 'RECHAZADA';
export type ViewMode = 'light' | 'dark' | 'auto';
export type Language = 'es' | 'en';
export type SubscriptionPlan = 'basic' | 'corporate';
export type SubscriptionStatus = 'pending' | 'active' | 'expired';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  country?: string;
  city?: string;
  address?: string;
  phone?: string;
}

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  token: string;
}

export interface BusinessmanProfile {
  userId: number;
  companyName: string | null;
  ruc: string | null;
  businessType: string | null;
  description: string | null;
  website: string | null;
  logoUrl: string | null;
  name: string;
  email: string;
  country: string;
  city: string;
  address: string;
  phone: string;
}

export interface SupplierProfile {
  userId: number;
  companyName: string | null;
  ruc: string | null;
  specialization: string | null;
  description: string | null;
  certifications: string | null;
  logoUrl: string | null;
  name: string;
  email: string;
  country: string;
  city: string;
  address: string;
  phone: string;
}

export interface Profile {
  userId: number;
  userRole: UserRole;
  name: string;
  email: string;
  country: string;
  city: string;
  address: string;
  phone: string;
  businessman: BusinessmanProfile | null;
  supplier: SupplierProfile | null;
}

export interface Configuration {
  id: number;
  userId: number;
  language: Language;
  viewMode: ViewMode;
  subscriptionPlan: SubscriptionPlan;
  subscriptionStatus: SubscriptionStatus;
  subscriptionStartDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Batch {
  id: number;
  code: string;
  client: string;
  businessmanId: number;
  supplierId: number;
  fabricType: string;
  color: string;
  quantity: number;
  price: number;
  observations: string;
  address: string;
  date: string;
  status: BatchStatus;
  imageUrl: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type BatchInput = Omit<Batch, 'id' | 'createdAt' | 'updatedAt'>;

export interface BusinessSupplierRequest {
  id: number;
  businessmanId: number;
  supplierId: number;
  status: RequestStatus;
  message: string;
  batchType: string;
  color: string;
  quantity: number;
  address: string;
  createdAt: string;
  updatedAt: string;
}

export interface RequestInput {
  businessmanId: number;
  supplierId: number;
  message: string;
  batchType: string;
  color: string;
  quantity: number;
  address: string;
}

export interface Observation {
  id: number;
  batchId: number;
  batchCode: string;
  businessmanId: number;
  supplierId: number;
  reason: string;
  imageUrl: string | null;
  status: ObservationStatus;
  createdAt: string;
}

export interface ObservationInput {
  batchId: number;
  batchCode: string;
  businessmanId: number;
  supplierId: number;
  reason: string;
  imageUrl: string | null;
  status: ObservationStatus;
}

export interface SupplierReview {
  id: number;
  supplierId: number;
  businessmanId: number;
  rating: number;
  reviewContent: string;
  createdAt: string;
  updatedAt: string;
}

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
  country: string;
  city: string;
  address: string;
  phone: string;
  role: UserRole;
}

export interface ProfileSetupInput {
  name: string;
  email: string;
  country: string;
  city: string;
  address: string;
  phone: string;
  role: UserRole;
  companyName: string;
  ruc: string;
  businessType?: string;
  specialization?: string;
  description?: string;
  website?: string;
  certifications?: string;
}

export interface RegistrationInput extends ProfileSetupInput {
  password: string;
}
