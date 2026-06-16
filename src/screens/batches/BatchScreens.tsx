import React, {useMemo, useState} from 'react';
import {
  Alert,
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {
  launchImageLibrary,
  type ImagePickerResponse,
} from 'react-native-image-picker';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useNavigation} from '@react-navigation/native';
import {Plus, Search} from 'lucide-react-native';
import {batchesApi} from '@/api';
import {normalizeApiError} from '@/api/client';
import {useAuth} from '@/auth/AuthProvider';
import {BatchCard, DataPoint, SectionTitle} from '@/components/data';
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
import {useRoleBatches} from '@/hooks/useRoleData';
import {formatDate, formatMoney} from '@/lib/metrics';
import type {AppStackParamList} from '@/navigation/types';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {BatchInput, BatchStatus} from '@/types/models';

const statuses: BatchStatus[] = [
  'PENDIENTE',
  'ACEPTADO',
  'RECHAZADO',
  'COMPLETADO',
  'POR_ENVIAR',
  'ENVIADO',
];

export function BatchListScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const {session} = useAuth();
  const {colors} = useAppTheme();
  const batches = useRoleBatches();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<BatchStatus | 'TODOS'>('TODOS');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (batches.data || []).filter(batch => {
      const matchesTerm =
        !term ||
        [batch.code, batch.client, batch.fabricType, batch.color].some(value =>
          value.toLowerCase().includes(term),
        );
      return (
        matchesTerm && (status === 'TODOS' || batch.status === status)
      );
    });
  }, [batches.data, search, status]);

  return (
    <Screen>
      <Header
        title={session?.role === 'SUPPLIER' ? 'Mis lotes' : 'Lotes recibidos'}
        subtitle={`${batches.data?.length || 0} lotes`}
        right={
          session?.role === 'SUPPLIER' ? (
            <Pressable
              accessibilityLabel="Crear lote"
              onPress={() => navigation.navigate('BatchForm', {})}>
              <Plus color={colors.text} size={26} />
            </Pressable>
          ) : undefined
        }
      />
      <View style={styles.searchWrap}>
        <Search color={colors.textMuted} size={18} />
        <Field
          label=""
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por código, cliente o tela"
          style={styles.searchField}
        />
      </View>
      <View style={styles.chips}>
        {(['TODOS', ...statuses] as const).map(item => (
          <Pressable
            key={item}
            onPress={() => setStatus(item)}
            style={[
              styles.chip,
              {
                borderColor: colors.border,
                backgroundColor:
                  status === item ? colors.text : colors.background,
              },
            ]}>
            <AppText
              variant="caption"
              color={status === item ? colors.background : colors.text}>
              {item.replaceAll('_', ' ')}
            </AppText>
          </Pressable>
        ))}
      </View>
      {batches.isLoading ? <LoadingState /> : null}
      {batches.isError ? (
        <ErrorState
          message={normalizeApiError(batches.error).message}
          onRetry={batches.refetch}
        />
      ) : null}
      {!batches.isLoading && !batches.isError && filtered.length === 0 ? (
        <EmptyState
          title="No encontramos lotes"
          message="Cambia los filtros o registra un nuevo lote."
          action={
            session?.role === 'SUPPLIER' ? (
              <Button
                title="Registrar lote"
                onPress={() => navigation.navigate('BatchForm', {})}
              />
            ) : undefined
          }
        />
      ) : null}
      {filtered.map(batch => (
        <BatchCard
          key={batch.id}
          batch={batch}
          onPress={() =>
            navigation.navigate('BatchDetail', {batchId: batch.id})
          }
        />
      ))}
    </Screen>
  );
}

export function BatchDetailScreen({
  navigation,
  route,
}: NativeStackScreenProps<AppStackParamList, 'BatchDetail'>) {
  const {session} = useAuth();
  const queryClient = useQueryClient();
  const batch = useQuery({
    queryKey: ['batch', route.params.batchId],
    queryFn: () => batchesApi.byId(route.params.batchId),
  });
  const remove = useMutation({
    mutationFn: () => batchesApi.remove(route.params.batchId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({queryKey: ['batches']});
      navigation.goBack();
    },
    onError: error =>
      Alert.alert('No se pudo eliminar', normalizeApiError(error).message),
  });
  const upload = useMutation({
    mutationFn: (response: ImagePickerResponse) => {
      const asset = response.assets?.[0];
      if (!asset?.uri) {
        throw new Error('No se seleccionó una imagen.');
      }
      return batchesApi.uploadImage(route.params.batchId, {
        uri: asset.uri,
        name: asset.fileName || `lote-${route.params.batchId}.jpg`,
        type: asset.type || 'image/jpeg',
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['batch', route.params.batchId],
      });
      await queryClient.invalidateQueries({queryKey: ['batches']});
    },
    onError: error =>
      Alert.alert('No se pudo subir la imagen', normalizeApiError(error).message),
  });
  const deleteImage = useMutation({
    mutationFn: () => batchesApi.deleteImage(route.params.batchId),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['batch', route.params.batchId],
      }),
  });

  if (batch.isLoading) {
    return <Screen><LoadingState /></Screen>;
  }
  if (batch.isError || !batch.data) {
    return (
      <Screen>
        <ErrorState
          message={normalizeApiError(batch.error).message}
          onRetry={batch.refetch}
        />
      </Screen>
    );
  }

  const item = batch.data;
  const canEdit = session?.role === 'SUPPLIER';
  return (
    <Screen>
      <Header
        title={item.code}
        subtitle={`${item.fabricType} · ${item.quantity} m`}
        onBack={navigation.goBack}
        right={<StatusBadge status={item.status} />}
      />
      {item.imageUrl ? (
        <Image source={{uri: item.imageUrl}} style={styles.heroImage} />
      ) : null}
      <Card>
        <SectionTitle title="Resumen" />
        <View style={styles.grid}>
          <DataPoint label="Cliente" value={item.client} />
          <DataPoint label="Cantidad" value={`${item.quantity} m`} />
          <DataPoint label="Precio" value={formatMoney(item.price)} />
          <DataPoint label="Fecha" value={formatDate(item.date)} />
          <DataPoint label="Tela" value={item.fabricType} />
          <DataPoint label="Color" value={item.color} />
        </View>
      </Card>
      <Card>
        <SectionTitle title="Entrega" />
        <DataPoint label="Dirección" value={item.address} />
        <DataPoint
          label="Observaciones"
          value={item.observations || 'Sin observaciones'}
        />
      </Card>
      <Button
        title="Ver observaciones"
        variant="secondary"
        onPress={() => navigation.navigate('ObservationList')}
      />
      {session?.role === 'BUSINESSMAN' ? (
        <Button
          title="Crear observación"
          onPress={() => navigation.navigate('ObservationForm', {batch: item})}
        />
      ) : null}
      {canEdit ? (
        <>
          <Button
            title="Editar lote"
            onPress={() => navigation.navigate('BatchForm', {batch: item})}
          />
          <Button
            title={item.imageUrl ? 'Cambiar imagen' : 'Agregar imagen'}
            variant="secondary"
            loading={upload.isPending}
            onPress={() =>
              launchImageLibrary({mediaType: 'photo', selectionLimit: 1}).then(
                response => {
                  if (!response.didCancel) {
                    upload.mutate(response);
                  }
                },
              )
            }
          />
          {item.imageUrl ? (
            <Button
              title="Eliminar imagen"
              variant="secondary"
              loading={deleteImage.isPending}
              onPress={() => deleteImage.mutate()}
            />
          ) : null}
          <Button
            title="Eliminar lote"
            variant="danger"
            loading={remove.isPending}
            onPress={() =>
              Alert.alert(
                'Eliminar lote',
                'Esta acción no se puede deshacer.',
                [
                  {text: 'Cancelar', style: 'cancel'},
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

interface BatchFormState {
  code: string;
  client: string;
  businessmanId: string;
  fabricType: string;
  color: string;
  quantity: string;
  price: string;
  observations: string;
  address: string;
  date: string;
  status: BatchStatus;
}

export function BatchFormScreen({
  navigation,
  route,
}: NativeStackScreenProps<AppStackParamList, 'BatchForm'>) {
  const {session} = useAuth();
  const queryClient = useQueryClient();
  const existing = route.params?.batch;
  const [form, setForm] = useState<BatchFormState>({
    code: existing?.code || '',
    client: existing?.client || '',
    businessmanId: existing ? String(existing.businessmanId) : '',
    fabricType: existing?.fabricType || '',
    color: existing?.color || '',
    quantity: existing ? String(existing.quantity) : '',
    price: existing ? String(existing.price) : '',
    observations: existing?.observations || '',
    address: existing?.address || '',
    date: existing?.date?.slice(0, 10) || new Date().toISOString().slice(0, 10),
    status: existing?.status || 'PENDIENTE',
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const input: BatchInput = {
        code: form.code.trim(),
        client: form.client.trim(),
        businessmanId: Number(form.businessmanId),
        supplierId: session!.id,
        fabricType: form.fabricType.trim(),
        color: form.color.trim(),
        quantity: Number(form.quantity),
        price: Number(form.price),
        observations: form.observations.trim(),
        address: form.address.trim(),
        date: form.date,
        status: form.status,
        imageUrl: existing?.imageUrl || null,
      };
      validateBatch(input);
      return existing
        ? batchesApi.update(existing.id, input)
        : batchesApi.create(input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({queryKey: ['batches']});
      navigation.goBack();
    },
    onError: error =>
      Alert.alert('No se pudo guardar', normalizeApiError(error).message),
  });

  const update = (name: keyof BatchFormState, value: string) =>
    setForm(current => ({...current, [name]: value}));

  return (
    <Screen>
      <Header
        title={existing ? `Editar ${existing.code}` : 'Registrar lote'}
        onBack={navigation.goBack}
      />
      <Field label="Código de lote" value={form.code} onChangeText={v => update('code', v)} placeholder="LOT-0001" />
      <Field label="Cliente" value={form.client} onChangeText={v => update('client', v)} placeholder="Nombre del cliente" />
      <Field label="ID del empresario" value={form.businessmanId} onChangeText={v => update('businessmanId', v)} keyboardType="number-pad" placeholder="ID asignado por TextilFlow" />
      <Field label="Tipo de tela" value={form.fabricType} onChangeText={v => update('fabricType', v)} placeholder="Algodón, poliéster..." />
      <Field label="Color" value={form.color} onChangeText={v => update('color', v)} />
      <Field label="Cantidad (m)" value={form.quantity} onChangeText={v => update('quantity', v)} keyboardType="decimal-pad" />
      <Field label="Precio (PEN)" value={form.price} onChangeText={v => update('price', v)} keyboardType="decimal-pad" />
      <Field label="Dirección" value={form.address} onChangeText={v => update('address', v)} />
      <Field label="Fecha (YYYY-MM-DD)" value={form.date} onChangeText={v => update('date', v)} />
      <Field label="Observaciones" value={form.observations} onChangeText={v => update('observations', v)} multiline />
      <AppText variant="label">Estado</AppText>
      <View style={styles.chips}>
        {statuses.map(item => (
          <Pressable
            key={item}
            onPress={() => setForm(current => ({...current, status: item}))}>
            <StatusBadge status={item === form.status ? `✓ ${item}` : item} />
          </Pressable>
        ))}
      </View>
      <Button
        title={existing ? 'Guardar cambios' : 'Guardar lote'}
        onPress={() => mutation.mutate()}
        loading={mutation.isPending}
      />
    </Screen>
  );
}

function validateBatch(input: BatchInput) {
  if (
    !input.code ||
    !input.client ||
    !input.fabricType ||
    !input.color ||
    !input.address ||
    !input.date
  ) {
    throw new Error('Completa todos los campos obligatorios.');
  }
  if (
    !Number.isFinite(input.businessmanId) ||
    input.businessmanId <= 0 ||
    !Number.isFinite(input.quantity) ||
    input.quantity <= 0 ||
    !Number.isFinite(input.price) ||
    input.price < 0
  ) {
    throw new Error('Revisa el empresario, la cantidad y el precio.');
  }
}

const styles = StyleSheet.create({
  searchWrap: {position: 'relative', justifyContent: 'center'},
  searchField: {paddingLeft: 40},
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  heroImage: {width: '100%', height: 220, borderRadius: 12},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 16},
});
