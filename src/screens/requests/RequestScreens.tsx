import React, {useState} from 'react';
import {Alert, Pressable, StyleSheet, View} from 'react-native';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useNavigation} from '@react-navigation/native';
import {Plus} from 'lucide-react-native';
import {requestsApi} from '@/api';
import {normalizeApiError} from '@/api/client';
import {useAuth} from '@/auth/AuthProvider';
import {DataPoint, RequestCard, SectionTitle} from '@/components/data';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Header,
  LoadingState,
  Screen,
  StatusBadge,
} from '@/components/ui';
import {useRoleRequests} from '@/hooks/useRoleData';
import {formatDate} from '@/lib/metrics';
import type {AppStackParamList} from '@/navigation/types';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {RequestInput, RequestStatus} from '@/types/models';

export function RequestListScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const {session} = useAuth();
  const {colors} = useAppTheme();
  const query = useRoleRequests();
  const [filter, setFilter] = useState<RequestStatus | 'ALL'>('ALL');
  const items = (query.data || []).filter(
    item => filter === 'ALL' || item.status === filter,
  );

  return (
    <Screen>
      <Header
        title="Solicitudes"
        subtitle={
          session?.role === 'SUPPLIER'
            ? 'Solicitudes recibidas'
            : 'Seguimiento de solicitudes'
        }
        onBack={navigation.canGoBack() ? navigation.goBack : undefined}
        right={
          session?.role === 'BUSINESSMAN' ? (
            <Pressable onPress={() => navigation.navigate('RequestForm', {})}>
              <Plus color={colors.text} size={26} />
            </Pressable>
          ) : undefined
        }
      />
      <View style={styles.chips}>
        {(
          ['ALL', 'PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'] as const
        ).map(item => (
          <Pressable
            key={item}
            onPress={() => setFilter(item)}
            style={[
              styles.chip,
              {
                borderColor: colors.border,
                backgroundColor:
                  filter === item ? colors.text : colors.background,
              },
            ]}>
            <AppText
              variant="caption"
              color={filter === item ? colors.background : colors.text}>
              {item === 'ALL' ? 'Todas' : item}
            </AppText>
          </Pressable>
        ))}
      </View>
      {query.isLoading ? <LoadingState /> : null}
      {query.isError ? (
        <ErrorState
          message={normalizeApiError(query.error).message}
          onRetry={query.refetch}
        />
      ) : null}
      {!query.isLoading && !query.isError && items.length === 0 ? (
        <EmptyState
          title="Sin solicitudes"
          message={
            session?.role === 'SUPPLIER'
              ? 'Aún no recibiste solicitudes.'
              : 'Crea una solicitud desde el directorio de distribuidores.'
          }
        />
      ) : null}
      {items.map(item => (
        <RequestCard
          key={item.id}
          request={item}
          onPress={() =>
            navigation.navigate('RequestDetail', {requestId: item.id})
          }
        />
      ))}
    </Screen>
  );
}

export function RequestDetailScreen({
  navigation,
  route,
}: NativeStackScreenProps<AppStackParamList, 'RequestDetail'>) {
  const {session} = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['request', route.params.requestId],
    queryFn: () => requestsApi.byId(route.params.requestId),
  });
  const update = useMutation({
    mutationFn: ({
      status,
      message,
    }: {
      status: RequestStatus;
      message: string;
    }) => requestsApi.updateStatus(route.params.requestId, status, message),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['request', route.params.requestId],
      });
      await queryClient.invalidateQueries({queryKey: ['requests']});
    },
    onError: error =>
      Alert.alert('No se pudo actualizar', normalizeApiError(error).message),
  });
  const remove = useMutation({
    mutationFn: () => requestsApi.remove(route.params.requestId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({queryKey: ['requests']});
      navigation.goBack();
    },
  });

  if (query.isLoading) {
    return <Screen><LoadingState /></Screen>;
  }
  if (query.isError || !query.data) {
    return (
      <Screen>
        <ErrorState
          message={normalizeApiError(query.error).message}
          onRetry={query.refetch}
        />
      </Screen>
    );
  }

  const item = query.data;
  return (
    <Screen>
      <Header
        title="Detalle de solicitud"
        subtitle={`Solicitud #${item.id}`}
        onBack={navigation.goBack}
        right={<StatusBadge status={item.status} />}
      />
      <Card>
        <SectionTitle title={item.batchType} subtitle={item.message} />
        <View style={styles.grid}>
          <DataPoint label="Color" value={item.color} />
          <DataPoint label="Cantidad" value={`${item.quantity} m`} />
          <DataPoint label="Dirección" value={item.address} />
          <DataPoint label="Fecha" value={formatDate(item.createdAt)} />
        </View>
      </Card>
      {session?.role === 'SUPPLIER' && item.status === 'PENDING' ? (
        <>
          <Button
            title="Aceptar solicitud"
            loading={update.isPending}
            onPress={() =>
              update.mutate({status: 'ACCEPTED', message: item.message})
            }
          />
          <Button
            title="Rechazar solicitud"
            variant="danger"
            loading={update.isPending}
            onPress={() =>
              update.mutate({status: 'REJECTED', message: item.message})
            }
          />
        </>
      ) : null}
      {session?.role === 'BUSINESSMAN' && item.status === 'PENDING' ? (
        <>
          <Button
            title="Editar solicitud"
            onPress={() =>
              navigation.navigate('RequestForm', {request: item})
            }
          />
          <Button
            title="Cancelar solicitud"
            variant="secondary"
            onPress={() =>
              update.mutate({status: 'CANCELLED', message: item.message})
            }
          />
          <Button
            title="Eliminar solicitud"
            variant="danger"
            loading={remove.isPending}
            onPress={() =>
              Alert.alert(
                'Eliminar solicitud',
                'Esta acción no se puede deshacer.',
                [
                  {text: 'Volver', style: 'cancel'},
                  {
                    text: 'Eliminar',
                    style: 'destructive',
                    onPress: () => remove.mutate(),
                  },
                ],
              )
            }
          />
        </>
      ) : null}
    </Screen>
  );
}

interface RequestFormState {
  supplierId: string;
  batchType: string;
  color: string;
  quantity: string;
  address: string;
  message: string;
}

export function RequestFormScreen({
  navigation,
  route,
}: NativeStackScreenProps<AppStackParamList, 'RequestForm'>) {
  const {session} = useAuth();
  const queryClient = useQueryClient();
  const existing = route.params?.request;
  const [form, setForm] = useState<RequestFormState>({
    supplierId: String(route.params?.supplierId || existing?.supplierId || ''),
    batchType: existing?.batchType || '',
    color: existing?.color || '',
    quantity: existing ? String(existing.quantity) : '',
    address: existing?.address || '',
    message: existing?.message || '',
  });

  const mutation = useMutation({
    mutationFn: () => {
      const input: RequestInput = {
        businessmanId: session!.id,
        supplierId: Number(form.supplierId),
        batchType: form.batchType.trim(),
        color: form.color.trim(),
        quantity: Number(form.quantity),
        address: form.address.trim(),
        message: form.message.trim(),
      };
      validateRequest(input);
      return existing
        ? requestsApi.updateDetails(existing.id, {
            batchType: input.batchType,
            color: input.color,
            quantity: input.quantity,
            address: input.address,
            message: input.message,
          })
        : requestsApi.create(input);
    },
    onSuccess: async result => {
      await queryClient.invalidateQueries({queryKey: ['requests']});
      navigation.replace('RequestDetail', {requestId: result.id});
    },
    onError: error =>
      Alert.alert('No se pudo guardar', normalizeApiError(error).message),
  });

  const update = (key: keyof RequestFormState, value: string) =>
    setForm(current => ({...current, [key]: value}));
  return (
    <Screen>
      <Header
        title={existing ? 'Editar solicitud' : 'Nueva solicitud'}
        onBack={navigation.goBack}
      />
      <Field label="ID del distribuidor" value={form.supplierId} onChangeText={v => update('supplierId', v)} keyboardType="number-pad" editable={!route.params?.supplierId && !existing} />
      <Field label="Tipo de tela" value={form.batchType} onChangeText={v => update('batchType', v)} />
      <Field label="Color del lote" value={form.color} onChangeText={v => update('color', v)} />
      <Field label="Cantidad (m)" value={form.quantity} onChangeText={v => update('quantity', v)} keyboardType="decimal-pad" />
      <Field label="Dirección" value={form.address} onChangeText={v => update('address', v)} />
      <Field label="Comentario" value={form.message} onChangeText={v => update('message', v)} multiline />
      <Button
        title={existing ? 'Guardar cambios' : 'Enviar solicitud'}
        onPress={() => mutation.mutate()}
        loading={mutation.isPending}
      />
    </Screen>
  );
}

function validateRequest(input: RequestInput) {
  if (
    !input.supplierId ||
    !input.batchType ||
    !input.color ||
    !input.address ||
    !input.message ||
    !Number.isFinite(input.quantity) ||
    input.quantity <= 0
  ) {
    throw new Error('Completa correctamente todos los campos.');
  }
}

const styles = StyleSheet.create({
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 18},
});
