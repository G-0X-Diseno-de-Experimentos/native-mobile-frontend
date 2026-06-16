import type {
  Batch,
  BusinessSupplierRequest,
  RegistrationInput,
  SupplierProfile,
  UserRole,
} from '@/types/models';

export type AuthStackParamList = {
  Welcome: undefined;
  SignIn: undefined;
  SignUpOne: {role: Exclude<UserRole, 'PENDING'>};
  SignUpTwo: {
    draft: Pick<
      RegistrationInput,
      'role' | 'name' | 'companyName' | 'email' | 'password'
    >;
  };
  RecoverPassword: undefined;
};

export type AppStackParamList = {
  Tabs: undefined;
  BatchDetail: {batchId: number};
  BatchForm: {batch?: Batch};
  RequestList: undefined;
  RequestDetail: {requestId: number};
  RequestForm: {
    supplierId?: number;
    request?: BusinessSupplierRequest;
  };
  ObservationList: undefined;
  ObservationDetail: {observationId: number};
  ObservationForm: {batch: Batch};
  SupplierDetail: {supplierId: number; supplier?: SupplierProfile};
  EditProfile: undefined;
  Settings: undefined;
  Plans: undefined;
};

export type SupplierTabsParamList = {
  SupplierHome: undefined;
  SupplierBatches: undefined;
  SupplierRequests: undefined;
  SupplierObservations: undefined;
  SupplierProfile: undefined;
};

export type BusinessmanTabsParamList = {
  BusinessmanHome: undefined;
  BusinessmanBatches: undefined;
  BusinessmanSuppliers: undefined;
  BusinessmanStats: undefined;
  BusinessmanProfile: undefined;
};
