import React, {useState} from 'react';
import {Alert, Image, Pressable, StyleSheet, View} from 'react-native';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useNavigation} from '@react-navigation/native';
import {launchImageLibrary} from 'react-native-image-picker';
import {observationsApi} from '@/api';
import {normalizeApiError} from '@/api/client';
import {useAuth} from '@/auth/AuthProvider';
import {DataPoint, ObservationCard} from '@/components/data';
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
import {useRoleObservations} from '@/hooks/useRoleData';
import {formatDate} from '@/lib/metrics';
import type {AppStackParamList} from '@/navigation/types';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {ObservationStatus} from '@/types/models';

const observationStatuses: ObservationStatus[] = [
  'PENDIENTE',
  'EN_REVISION',
  'RESUELTA',
  'RECHAZADA',
];

export function ObservationListScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const {colors} = useAppTheme();
  const query = useRoleObservations();
  const [filter, setFilter] = useState<ObservationStatus | 'TODAS'>('TODAS');
  const items = (query.data || []).filter(
    item => filter === 'TODAS' || item.status === filter,
  );
  return (
    <Screen>
      <Header
        title="Observaciones"
        subtitle={`${query.data?.length || 0} registradas`}
        onBack={navigation.canGoBack() ? navigation.goBack : undefined}
      />
      <View style={styles.chips}>
        {(['TODAS', ...observationStatuses] as const).map(item => (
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
              {item.replaceAll('_', ' ')}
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
          title="Sin observaciones"
          message="Las observaciones creadas sobre tus lotes aparecerán aquí."
        />
      ) : null}
      {items.map(item => (
        <ObservationCard
          key={item.id}
          observation={item}
          onPress={() =>
            navigation.navigate('ObservationDetail', {
              observationId: item.id,
            })
          }
        />
      ))}
    </Screen>
  );
}

export function ObservationDetailScreen({
  navigation,
  route,
}: NativeStackScreenProps<AppStackParamList, 'ObservationDetail'>) {
  const {session} = useAuth();
  const {colors} = useAppTheme();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['observation', route.params.observationId],
    queryFn: () => observationsApi.byId(route.params.observationId),
  });
  const [reason, setReason] = useState('');
  const update = useMutation({
    mutationFn: ({
      status,
      nextReason,
    }: {
      status: ObservationStatus;
      nextReason: string;
    }) =>
      observationsApi.update(route.params.observationId, {
        reason: nextReason,
        imageUrl: query.data?.imageUrl || null,
        status,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['observation', route.params.observationId],
      });
      await queryClient.invalidateQueries({queryKey: ['observations']});
      setReason('');
    },
    onError: error =>
      Alert.alert('No se pudo actualizar', normalizeApiError(error).message),
  });
  const upload = useMutation({
    mutationFn: async () => {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      const asset = result.assets?.[0];
      if (!asset?.uri) {
        throw new Error('No se seleccionó una imagen.');
      }
      return observationsApi.uploadImage(route.params.observationId, {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.fileName || `observacion-${route.params.observationId}.jpg`,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['observation', route.params.observationId],
      });
      await queryClient.invalidateQueries({queryKey: ['observations']});
    },
    onError: error =>
      Alert.alert('No se pudo subir la evidencia', normalizeApiError(error).message),
  });
  const remove = useMutation({
    mutationFn: () => observationsApi.remove(route.params.observationId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({queryKey: ['observations']});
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
  const editableReason = session?.role === 'BUSINESSMAN';
  return (
    <Screen>
      <Header
        title={`OBS-${item.id}`}
        subtitle={`${item.batchCode} · ${formatDate(item.createdAt)}`}
        onBack={navigation.goBack}
        right={<StatusBadge status={item.status} />}
      />
      <Card>
        <AppText variant="heading">Detalle</AppText>
        <AppText>{item.reason}</AppText>
        <View style={styles.grid}>
          <DataPoint label="Lote" value={item.batchCode} />
          <DataPoint label="Estado" value={item.status.replaceAll('_', ' ')} />
        </View>
      </Card>
      {item.imageUrl ? (
        <Image source={{uri: item.imageUrl}} style={styles.evidence} />
      ) : (
        <Card style={styles.evidenceEmpty}>
          <AppText color={colors.textMuted}>Sin evidencia adjunta</AppText>
        </Card>
      )}
      {editableReason ? (
        <>
          <Field
            label="Editar observación"
            placeholder={item.reason}
            value={reason}
            onChangeText={setReason}
            multiline
          />
          <Button
            title="Guardar texto"
            loading={update.isPending}
            onPress={() =>
              update.mutate({
                status: item.status,
                nextReason: reason.trim() || item.reason,
              })
            }
          />
        </>
      ) : null}
      <Button
        title={item.imageUrl ? 'Cambiar evidencia' : 'Agregar evidencia'}
        variant="secondary"
        loading={upload.isPending}
        onPress={() => upload.mutate()}
      />
      {session?.role === 'SUPPLIER' ? (
        <>
          <AppText variant="label">Actualizar estado</AppText>
          <View style={styles.chips}>
            {observationStatuses.map(status => (
              <Pressable
                key={status}
                onPress={() =>
                  update.mutate({status, nextReason: item.reason})
                }>
                <StatusBadge status={status} />
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      {session?.role === 'BUSINESSMAN' ? (
        <Button
          title="Eliminar observación"
          variant="danger"
          loading={remove.isPending}
          onPress={() =>
            Alert.alert(
              'Eliminar observación',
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
      ) : null}
    </Screen>
  );
}

export function ObservationFormScreen({
  navigation,
  route,
}: NativeStackScreenProps<AppStackParamList, 'ObservationForm'>) {
  const {session} = useAuth();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [selectedImage, setSelectedImage] = useState<{
    uri: string;
    type: string;
    name: string;
  } | null>(null);
  const mutation = useMutation({
    mutationFn: async () => {
      if (!reason.trim()) {
        throw new Error('Describe la observación.');
      }
      const created = await observationsApi.create({
        batchId: route.params.batch.id,
        batchCode: route.params.batch.code,
        businessmanId: session!.id,
        supplierId: route.params.batch.supplierId,
        reason: reason.trim(),
        imageUrl: null,
        status: 'PENDIENTE',
      });
      if (selectedImage) {
        await observationsApi.uploadImage(created.id, selectedImage);
      }
      return created;
    },
    onSuccess: async created => {
      await queryClient.invalidateQueries({queryKey: ['observations']});
      navigation.replace('ObservationDetail', {
        observationId: created.id,
      });
    },
    onError: error =>
      Alert.alert('No se pudo crear', normalizeApiError(error).message),
  });

  const pick = async () => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
    });
    const asset = result.assets?.[0];
    if (asset?.uri) {
      setSelectedImage({
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.fileName || `evidencia-${route.params.batch.id}.jpg`,
      });
    }
  };

  return (
    <Screen>
      <Header
        title="Nueva observación"
        subtitle={route.params.batch.code}
        onBack={navigation.goBack}
      />
      <Card>
        <DataPoint label="Lote" value={route.params.batch.code} />
        <DataPoint label="Tela" value={route.params.batch.fabricType} />
        <DataPoint label="Color" value={route.params.batch.color} />
      </Card>
      <Field
        label="Observación"
        value={reason}
        onChangeText={setReason}
        placeholder="Describe el problema encontrado"
        multiline
      />
      {selectedImage ? (
        <Image source={{uri: selectedImage.uri}} style={styles.evidence} />
      ) : null}
      <Button
        title={selectedImage ? 'Cambiar evidencia' : 'Agregar evidencia'}
        variant="secondary"
        onPress={pick}
      />
      <Button
        title="Crear observación"
        onPress={() => mutation.mutate()}
        loading={mutation.isPending}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: {flexDirection: 'row', flexWrap: 'wrap', gap: 8},
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  grid: {flexDirection: 'row', gap: 18},
  evidence: {width: '100%', height: 220, borderRadius: 12},
  evidenceEmpty: {
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
