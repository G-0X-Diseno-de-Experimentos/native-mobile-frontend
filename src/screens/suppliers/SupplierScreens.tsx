import React, {useMemo, useState} from 'react';
import {Alert, Pressable, StyleSheet, View} from 'react-native';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useNavigation} from '@react-navigation/native';
import {Search, Star} from 'lucide-react-native';
import {profilesApi, reviewsApi} from '@/api';
import {normalizeApiError} from '@/api/client';
import {useAuth} from '@/auth/AuthProvider';
import {DataPoint, SectionTitle} from '@/components/data';
import {
  AppText,
  Avatar,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  Header,
  LoadingState,
  Screen,
} from '@/components/ui';
import type {AppStackParamList} from '@/navigation/types';
import {useAppTheme} from '@/theme/ThemeProvider';

export function SupplierDirectoryScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const {colors} = useAppTheme();
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['suppliers'],
    queryFn: profilesApi.getSuppliers,
  });
  const items = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (query.data || []).filter(supplier =>
      [supplier.companyName, supplier.name, supplier.email]
        .filter(Boolean)
        .some(value => value!.toLowerCase().includes(term)),
    );
  }, [query.data, search]);
  return (
    <Screen>
      <Header
        title="Distribuidores"
        subtitle={`${query.data?.length || 0} disponibles`}
      />
      <View style={styles.searchWrap}>
        <Search color={colors.textMuted} size={18} />
        <Field
          label=""
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por nombre o correo"
          style={styles.searchField}
        />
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
          title="No encontramos distribuidores"
          message="Prueba con otro término de búsqueda."
        />
      ) : null}
      {items.map(supplier => (
        <Pressable
          key={supplier.userId}
          onPress={() =>
            navigation.navigate('SupplierDetail', {
              supplierId: supplier.userId,
              supplier,
            })
          }>
          <Card style={styles.row}>
            <Avatar
              uri={supplier.logoUrl}
              label={supplier.companyName || supplier.name}
              size={48}
            />
            <View style={styles.flex}>
              <AppText variant="heading">
                {supplier.companyName || supplier.name}
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {supplier.specialization || 'Sin especialización'} ·{' '}
                {supplier.city}
              </AppText>
            </View>
            <AppText variant="heading">›</AppText>
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}

export function SupplierDetailScreen({
  navigation,
  route,
}: NativeStackScreenProps<AppStackParamList, 'SupplierDetail'>) {
  const {session} = useAuth();
  const {colors} = useAppTheme();
  const queryClient = useQueryClient();
  const supplier = useQuery({
    queryKey: ['supplier', route.params.supplierId],
    queryFn: () => profilesApi.getSupplier(route.params.supplierId),
    initialData: route.params.supplier,
  });
  const reviews = useQuery({
    queryKey: ['reviews', route.params.supplierId],
    queryFn: () => reviewsApi.bySupplier(route.params.supplierId),
  });
  const reviewed = useQuery({
    queryKey: ['reviewed', route.params.supplierId, session?.id],
    queryFn: () =>
      reviewsApi.hasReviewed(route.params.supplierId, session!.id),
    enabled: Boolean(session?.id),
  });
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const createReview = useMutation({
    mutationFn: () =>
      reviewsApi.create(
        route.params.supplierId,
        session!.id,
        rating,
        content.trim(),
      ),
    onSuccess: async () => {
      setContent('');
      await queryClient.invalidateQueries({
        queryKey: ['reviews', route.params.supplierId],
      });
      await queryClient.invalidateQueries({
        queryKey: ['reviewed', route.params.supplierId],
      });
    },
    onError: error =>
      Alert.alert('No se pudo guardar la reseña', normalizeApiError(error).message),
  });
  if (supplier.isLoading) {
    return <Screen><LoadingState /></Screen>;
  }
  if (supplier.isError || !supplier.data) {
    return (
      <Screen>
        <ErrorState
          message={normalizeApiError(supplier.error).message}
          onRetry={supplier.refetch}
        />
      </Screen>
    );
  }
  const item = supplier.data;
  const average = reviews.data?.length
    ? reviews.data.reduce((sum, review) => sum + review.rating, 0) /
      reviews.data.length
    : 0;
  return (
    <Screen>
      <Header title="Distribuidor" onBack={navigation.goBack} />
      <Card style={styles.profileCard}>
        <Avatar uri={item.logoUrl} label={item.companyName || item.name} />
        <View style={styles.flex}>
          <AppText variant="heading">{item.companyName || item.name}</AppText>
          <AppText color={colors.textMuted}>
            {item.specialization || 'Sin especialización'}
          </AppText>
        </View>
      </Card>
      <Card>
        <SectionTitle
          title="Información"
          subtitle={average ? `${average.toFixed(1)} / 5` : 'Sin reseñas'}
        />
        <DataPoint label="RUC" value={item.ruc || 'No registrado'} />
        <DataPoint label="Correo" value={item.email} />
        <DataPoint label="Teléfono" value={item.phone} />
        <DataPoint label="Ciudad" value={`${item.city}, ${item.country}`} />
        <DataPoint label="Dirección" value={item.address} />
        <DataPoint
          label="Certificaciones"
          value={item.certifications || 'No registradas'}
        />
        <DataPoint
          label="Descripción"
          value={item.description || 'Sin descripción'}
        />
      </Card>
      <Button
        title="Crear solicitud"
        onPress={() =>
          navigation.navigate('RequestForm', {supplierId: item.userId})
        }
      />
      <SectionTitle title="Reseñas" subtitle={`${reviews.data?.length || 0}`} />
      {(reviews.data || []).map(review => (
        <Card key={review.id}>
          <View style={styles.row}>
            <Star color={colors.warning} fill={colors.warning} size={18} />
            <AppText variant="label">{review.rating} / 5</AppText>
          </View>
          <AppText>{review.reviewContent}</AppText>
        </Card>
      ))}
      {reviewed.data === false ? (
        <Card>
          <AppText variant="heading">Calificar distribuidor</AppText>
          <View style={styles.rating}>
            {[1, 2, 3, 4, 5].map(value => (
              <Pressable key={value} onPress={() => setRating(value)}>
                <Star
                  color={colors.warning}
                  fill={value <= rating ? colors.warning : 'transparent'}
                  size={26}
                />
              </Pressable>
            ))}
          </View>
          <Field
            label="Reseña"
            value={content}
            onChangeText={setContent}
            multiline
          />
          <Button
            title="Publicar reseña"
            disabled={!content.trim()}
            loading={createReview.isPending}
            onPress={() => createReview.mutate()}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  row: {flexDirection: 'row', alignItems: 'center'},
  searchWrap: {position: 'relative', justifyContent: 'center'},
  searchField: {paddingLeft: 40},
  profileCard: {flexDirection: 'row', alignItems: 'center'},
  rating: {flexDirection: 'row', gap: 8},
});
