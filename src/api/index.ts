import {apiClient} from './client';
import type {
  AuthenticatedUser,
  Batch,
  BatchInput,
  BusinessmanProfile,
  BusinessSupplierRequest,
  Configuration,
  Observation,
  ObservationInput,
  Profile,
  ProfileSetupInput,
  RequestInput,
  RequestStatus,
  SignUpInput,
  SupplierProfile,
  SupplierReview,
  User,
  UserRole,
} from '@/types/models';

const data = <T>(response: {data: T}) => response.data;

export const authApi = {
  signIn: (email: string, password: string) =>
    apiClient
      .post<AuthenticatedUser>('/api/v1/authentication/sign-in', {
        email,
        password,
      })
      .then(data),
  signUp: (input: SignUpInput) =>
    apiClient
      .post<User>('/api/v1/authentication/sign-up', input)
      .then(data),
  forgotPassword: (email: string) =>
    apiClient
      .post<string>('/api/v1/authentication/forgot-password', {email})
      .then(data),
  resetPassword: (token: string, newPassword: string) =>
    apiClient
      .post<string>('/api/v1/authentication/reset-password', {
        token,
        newPassword,
      })
      .then(data),
};

export const usersApi = {
  get: (userId: number) =>
    apiClient.get<User>(`/api/v1/users/${userId}`).then(data),
  updateRole: (userId: number, role: UserRole) =>
    apiClient
      .put<User>(`/api/v1/users/${userId}/role`, {role})
      .then(data),
};

const businessmanBody = (input: ProfileSetupInput | BusinessmanProfile) => ({
  companyName: input.companyName,
  ruc: input.ruc,
  businessType: input.businessType,
  description: input.description,
  website: input.website,
  ...('name' in input
    ? {
        name: input.name,
        email: input.email,
        country: input.country,
        city: input.city,
        address: input.address,
        phone: input.phone,
      }
    : {}),
});

const supplierBody = (input: ProfileSetupInput | SupplierProfile) => ({
  companyName: input.companyName,
  ruc: input.ruc,
  specialization: input.specialization,
  description: input.description,
  certifications: input.certifications,
  ...('name' in input
    ? {
        name: input.name,
        email: input.email,
        country: input.country,
        city: input.city,
        address: input.address,
        phone: input.phone,
      }
    : {}),
});

export const profilesApi = {
  get: (userId: number) =>
    apiClient.get<Profile>(`/api/v1/profiles/${userId}`).then(data),
  getBusinessman: (userId: number) =>
    apiClient
      .get<BusinessmanProfile>(`/api/v1/businessmen/${userId}`)
      .then(data),
  getSupplier: (userId: number) =>
    apiClient
      .get<SupplierProfile>(`/api/v1/suppliers/${userId}`)
      .then(data),
  getBusinessmen: () =>
    apiClient.get<BusinessmanProfile[]>('/api/v1/businessmen').then(data),
  getSuppliers: () =>
    apiClient.get<SupplierProfile[]>('/api/v1/suppliers').then(data),
  createBusinessman: (userId: number, input: ProfileSetupInput) =>
    apiClient
      .post<BusinessmanProfile>(
        `/api/v1/businessmen/${userId}`,
        businessmanBody(input),
      )
      .then(data),
  createSupplier: (userId: number, input: ProfileSetupInput) =>
    apiClient
      .post<SupplierProfile>(
        `/api/v1/suppliers/${userId}`,
        supplierBody(input),
      )
      .then(data),
  updateBusinessman: (userId: number, input: BusinessmanProfile) =>
    apiClient
      .put<BusinessmanProfile>(
        `/api/v1/businessmen/${userId}`,
        businessmanBody(input),
      )
      .then(data),
  updateSupplier: (userId: number, input: SupplierProfile) =>
    apiClient
      .put<SupplierProfile>(
        `/api/v1/suppliers/${userId}`,
        supplierBody(input),
      )
      .then(data),
  uploadLogo: (userId: number, file: UploadFile) =>
    uploadFile<{logoUrl: string}>(
      `/api/v1/profiles/${userId}/images/logo`,
      file,
    ),
  deleteLogo: (userId: number) =>
    apiClient
      .delete(`/api/v1/profiles/${userId}/images/logo`)
      .then(data),
};

export const configurationsApi = {
  get: (userId: number) =>
    apiClient
      .get<Configuration>('/api/v1/configurations', {params: {userId}})
      .then(data),
  update: (
    id: number,
    input: Pick<
      Configuration,
      'language' | 'viewMode' | 'subscriptionPlan' | 'subscriptionStatus'
    >,
  ) =>
    apiClient
      .put<Configuration>(`/api/v1/configurations/${id}`, input)
      .then(data),
};

export const batchesApi = {
  all: () => apiClient.get<Batch[]>('/api/v1/batches').then(data),
  byId: (id: number) =>
    apiClient.get<Batch>(`/api/v1/batches/${id}`).then(data),
  bySupplier: (id: number) =>
    apiClient.get<Batch[]>(`/api/v1/batches/supplier/${id}`).then(data),
  byBusinessman: (id: number) =>
    apiClient.get<Batch[]>(`/api/v1/batches/businessman/${id}`).then(data),
  create: (input: BatchInput) =>
    apiClient.post<number>('/api/v1/batches', input).then(data),
  update: (id: number, input: BatchInput) =>
    apiClient.put<Batch>(`/api/v1/batches/${id}`, input).then(data),
  remove: (id: number) =>
    apiClient.delete(`/api/v1/batches/${id}`).then(data),
  uploadImage: (id: number, file: UploadFile) =>
    uploadFile<Batch>(`/api/v1/batches/${id}/image`, file),
  deleteImage: (id: number) =>
    apiClient.delete<Batch>(`/api/v1/batches/${id}/image`).then(data),
};

export const requestsApi = {
  byId: (id: number) =>
    apiClient
      .get<BusinessSupplierRequest>(
        `/api/v1/business-supplier-requests/${id}`,
      )
      .then(data),
  bySupplier: (id: number) =>
    apiClient
      .get<BusinessSupplierRequest[]>(
        `/api/v1/business-supplier-requests/supplier/${id}`,
      )
      .then(data),
  byBusinessman: (id: number) =>
    apiClient
      .get<BusinessSupplierRequest[]>(
        `/api/v1/business-supplier-requests/businessman/${id}`,
      )
      .then(data),
  create: (input: RequestInput) =>
    apiClient
      .post<BusinessSupplierRequest>(
        '/api/v1/business-supplier-requests',
        input,
      )
      .then(data),
  updateStatus: (id: number, status: RequestStatus, message: string) =>
    apiClient
      .put<BusinessSupplierRequest>(
        `/api/v1/business-supplier-requests/${id}/status`,
        {status, message},
      )
      .then(data),
  updateDetails: (id: number, input: Omit<RequestInput, 'businessmanId' | 'supplierId'>) =>
    apiClient
      .put<BusinessSupplierRequest>(
        `/api/v1/business-supplier-requests/${id}/details`,
        input,
      )
      .then(data),
  remove: (id: number) =>
    apiClient
      .delete(`/api/v1/business-supplier-requests/${id}`)
      .then(data),
};

export const observationsApi = {
  byId: (id: number) =>
    apiClient.get<Observation>(`/api/v1/observations/${id}`).then(data),
  byBatch: (id: number) =>
    apiClient
      .get<Observation[]>(`/api/v1/observations/batch/${id}`)
      .then(data),
  bySupplier: (id: number) =>
    apiClient
      .get<Observation[]>(`/api/v1/observations/supplier/${id}`)
      .then(data),
  byBusinessman: (id: number) =>
    apiClient
      .get<Observation[]>(`/api/v1/observations/businessman/${id}`)
      .then(data),
  create: (input: ObservationInput) =>
    apiClient.post<Observation>('/api/v1/observations', input).then(data),
  update: (
    id: number,
    input: Pick<Observation, 'reason' | 'imageUrl' | 'status'>,
  ) =>
    apiClient
      .put<Observation>(`/api/v1/observations/${id}`, input)
      .then(data),
  remove: (id: number) =>
    apiClient.delete(`/api/v1/observations/${id}`).then(data),
  uploadImage: (id: number, file: UploadFile) =>
    uploadFile<{imageUrl: string}>(
      `/api/v1/observations/${id}/images`,
      file,
    ),
  deleteImage: (id: number) =>
    apiClient.delete(`/api/v1/observations/${id}/images`).then(data),
};

export const reviewsApi = {
  bySupplier: (supplierId: number) =>
    apiClient
      .get<SupplierReview[]>(
        `/api/v1/supplier-reviews/supplier/${supplierId}`,
      )
      .then(data),
  hasReviewed: (supplierId: number, businessmanId: number) =>
    apiClient
      .get<boolean>(
        `/api/v1/supplier-reviews/check/${supplierId}/${businessmanId}`,
      )
      .then(data),
  create: (
    supplierId: number,
    businessmanId: number,
    rating: number,
    reviewContent: string,
  ) =>
    apiClient
      .post<SupplierReview>('/api/v1/supplier-reviews', {
        supplierId,
        businessmanId,
        rating,
        reviewContent,
      })
      .then(data),
  update: (id: number, rating: number, reviewContent: string) =>
    apiClient
      .put<SupplierReview>(`/api/v1/supplier-reviews/${id}`, {
        rating,
        reviewContent,
      })
      .then(data),
};

export interface UploadFile {
  uri: string;
  type: string;
  name: string;
}

function uploadFile<T>(url: string, file: UploadFile) {
  const form = new FormData();
  form.append('file', file as never);
  return apiClient
    .post<T>(url, form, {headers: {'Content-Type': 'multipart/form-data'}})
    .then(data);
}
