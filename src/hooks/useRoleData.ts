import {useQuery} from '@tanstack/react-query';
import {batchesApi, observationsApi, requestsApi} from '@/api';
import {useAuth} from '@/auth/AuthProvider';

export function useRoleBatches() {
  const {session} = useAuth();
  return useQuery({
    queryKey: ['batches', session?.role, session?.id],
    queryFn: () =>
      session?.role === 'SUPPLIER'
        ? batchesApi.bySupplier(session.id)
        : batchesApi.byBusinessman(session!.id),
    enabled: Boolean(session?.id),
  });
}

export function useRoleObservations() {
  const {session} = useAuth();
  return useQuery({
    queryKey: ['observations', session?.role, session?.id],
    queryFn: () =>
      session?.role === 'SUPPLIER'
        ? observationsApi.bySupplier(session.id)
        : observationsApi.byBusinessman(session!.id),
    enabled: Boolean(session?.id),
  });
}

export function useRoleRequests() {
  const {session} = useAuth();
  return useQuery({
    queryKey: ['requests', session?.role, session?.id],
    queryFn: () =>
      session?.role === 'SUPPLIER'
        ? requestsApi.bySupplier(session.id)
        : requestsApi.byBusinessman(session!.id),
    enabled: Boolean(session?.id),
  });
}
