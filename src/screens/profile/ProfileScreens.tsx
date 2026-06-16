import React, {useState} from 'react';
import {Alert, Pressable, StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp, NativeStackScreenProps} from '@react-navigation/native-stack';
import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import {launchImageLibrary} from 'react-native-image-picker';
import {useTranslation} from 'react-i18next';
import {ChevronRight, Settings} from 'lucide-react-native';
import {configurationsApi, profilesApi} from '@/api';
import {normalizeApiError} from '@/api/client';
import {useAuth} from '@/auth/AuthProvider';
import {DataPoint, SectionTitle} from '@/components/data';
import {
  AppText,
  Avatar,
  Button,
  Card,
  ErrorState,
  Field,
  Header,
  LoadingState,
  Screen,
  ToggleRow,
} from '@/components/ui';
import type {AppStackParamList} from '@/navigation/types';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {
  BusinessmanProfile,
  Language,
  SupplierProfile,
  ViewMode,
} from '@/types/models';

export function ProfileScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const {session, profile, signOut} = useAuth();
  const {colors} = useAppTheme();
  const roleProfile =
    session?.role === 'SUPPLIER' ? profile?.supplier : profile?.businessman;
  if (!profile || !roleProfile) {
    return <Screen><LoadingState /></Screen>;
  }
  return (
    <Screen>
      <Header
        title="Mi perfil"
        right={
          <Pressable onPress={() => navigation.navigate('Settings')}>
            <Settings color={colors.text} size={24} />
          </Pressable>
        }
      />
      <Card style={styles.profileHero}>
        <Avatar
          uri={roleProfile.logoUrl}
          label={profile.name}
          size={68}
        />
        <View style={styles.flex}>
          <AppText variant="heading">{profile.name}</AppText>
          <AppText color={colors.textMuted}>
            {roleProfile.companyName}
          </AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {session?.role === 'SUPPLIER' ? 'Distribuidor' : 'Empresario'}
          </AppText>
        </View>
      </Card>
      <SectionTitle title="Datos" />
      <Card>
        <View style={styles.grid}>
          <DataPoint label="Correo" value={profile.email} />
          <DataPoint label="Teléfono" value={profile.phone} />
          <DataPoint label="RUC" value={roleProfile.ruc || 'No registrado'} />
          <DataPoint label="Ciudad" value={profile.city} />
          <DataPoint label="País" value={profile.country} />
          <DataPoint label="Dirección" value={profile.address} />
        </View>
      </Card>
      <Button
        title="Editar perfil"
        onPress={() => navigation.navigate('EditProfile')}
      />
      <Button
        title="Planes y suscripción"
        variant="secondary"
        onPress={() => navigation.navigate('Plans')}
      />
      <Button title="Cerrar sesión" variant="danger" onPress={signOut} />
    </Screen>
  );
}

type ProfileForm = {
  name: string;
  companyName: string;
  email: string;
  phone: string;
  country: string;
  city: string;
  address: string;
  ruc: string;
  roleDetail: string;
  description: string;
  extra: string;
};

export function EditProfileScreen({
  navigation,
}: NativeStackScreenProps<AppStackParamList, 'EditProfile'>) {
  const {session, profile, refreshProfile} = useAuth();
  const queryClient = useQueryClient();
  const roleProfile =
    session?.role === 'SUPPLIER' ? profile?.supplier : profile?.businessman;
  const [form, setForm] = useState<ProfileForm>({
    name: profile?.name || '',
    companyName: roleProfile?.companyName || '',
    email: profile?.email || '',
    phone: profile?.phone || '',
    country: profile?.country || '',
    city: profile?.city || '',
    address: profile?.address || '',
    ruc: roleProfile?.ruc || '',
    roleDetail:
      session?.role === 'SUPPLIER'
        ? profile?.supplier?.specialization || ''
        : profile?.businessman?.businessType || '',
    description: roleProfile?.description || '',
    extra:
      session?.role === 'SUPPLIER'
        ? profile?.supplier?.certifications || ''
        : profile?.businessman?.website || '',
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!session || !roleProfile) {
        throw new Error('No existe un perfil activo.');
      }
      if (!form.name || !form.companyName || !form.ruc || !form.roleDetail) {
        throw new Error('Completa los campos obligatorios.');
      }
      const base = {
        userId: session.id,
        companyName: form.companyName,
        ruc: form.ruc,
        description: form.description || null,
        logoUrl: roleProfile.logoUrl,
        name: form.name,
        email: form.email,
        phone: form.phone,
        country: form.country,
        city: form.city,
        address: form.address,
      };
      if (session.role === 'SUPPLIER') {
        return profilesApi.updateSupplier(session.id, {
          ...base,
          specialization: form.roleDetail,
          certifications: form.extra || null,
        } as SupplierProfile);
      }
      return profilesApi.updateBusinessman(session.id, {
        ...base,
        businessType: form.roleDetail,
        website: form.extra || null,
      } as BusinessmanProfile);
    },
    onSuccess: async () => {
      await refreshProfile();
      await queryClient.invalidateQueries({queryKey: ['suppliers']});
      navigation.goBack();
    },
    onError: error =>
      Alert.alert('No se pudo guardar', normalizeApiError(error).message),
  });
  const uploadLogo = useMutation({
    mutationFn: async () => {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      const asset = result.assets?.[0];
      if (!asset?.uri || !session) {
        throw new Error('No se seleccionó una imagen.');
      }
      return profilesApi.uploadLogo(session.id, {
        uri: asset.uri,
        name: asset.fileName || `perfil-${session.id}.jpg`,
        type: asset.type || 'image/jpeg',
      });
    },
    onSuccess: () => refreshProfile(),
    onError: error =>
      Alert.alert('No se pudo actualizar el logo', normalizeApiError(error).message),
  });
  const update = (key: keyof ProfileForm, value: string) =>
    setForm(current => ({...current, [key]: value}));
  return (
    <Screen>
      <Header title="Editar perfil" onBack={navigation.goBack} />
      <Card style={styles.profileHero}>
        <Avatar uri={roleProfile?.logoUrl} label={form.name} size={64} />
        <View style={styles.flex}>
          <AppText variant="heading">{form.name || 'Perfil'}</AppText>
          <Button
            title="Editar foto"
            variant="ghost"
            loading={uploadLogo.isPending}
            onPress={() => uploadLogo.mutate()}
          />
        </View>
      </Card>
      <Field label="Nombre" value={form.name} onChangeText={v => update('name', v)} />
      <Field label="Empresa" value={form.companyName} onChangeText={v => update('companyName', v)} />
      <Field label="Correo" value={form.email} onChangeText={v => update('email', v)} keyboardType="email-address" autoCapitalize="none" />
      <Field label="Teléfono" value={form.phone} onChangeText={v => update('phone', v)} keyboardType="phone-pad" />
      <Field label="País" value={form.country} onChangeText={v => update('country', v)} />
      <Field label="Ciudad" value={form.city} onChangeText={v => update('city', v)} />
      <Field label="Dirección" value={form.address} onChangeText={v => update('address', v)} />
      <Field label="RUC" value={form.ruc} onChangeText={v => update('ruc', v)} keyboardType="number-pad" />
      <Field
        label={session?.role === 'SUPPLIER' ? 'Especialización' : 'Tipo de negocio'}
        value={form.roleDetail}
        onChangeText={v => update('roleDetail', v)}
      />
      <Field label="Descripción" value={form.description} onChangeText={v => update('description', v)} multiline />
      <Field
        label={session?.role === 'SUPPLIER' ? 'Certificaciones' : 'Sitio web'}
        value={form.extra}
        onChangeText={v => update('extra', v)}
      />
      <Button title="Guardar cambios" loading={save.isPending} onPress={() => save.mutate()} />
      <Button title="Cancelar" variant="secondary" onPress={navigation.goBack} />
    </Screen>
  );
}

export function SettingsScreen({
  navigation,
}: NativeStackScreenProps<AppStackParamList, 'Settings'>) {
  const {session} = useAuth();
  const {mode, setMode, colors} = useAppTheme();
  const {i18n} = useTranslation();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['configuration', session?.id],
    queryFn: () => configurationsApi.get(session!.id),
    enabled: Boolean(session?.id),
  });
  const update = useMutation({
    mutationFn: ({
      viewMode,
      language,
    }: {
      viewMode: ViewMode;
      language: Language;
    }) => {
      if (!query.data) {
        throw new Error('No existe una configuración para actualizar.');
      }
      return configurationsApi.update(query.data.id, {
        viewMode,
        language,
        subscriptionPlan: query.data.subscriptionPlan,
        subscriptionStatus: query.data.subscriptionStatus,
      });
    },
    onSuccess: async next => {
      setMode(next.viewMode);
      await i18n.changeLanguage(next.language);
      queryClient.setQueryData(['configuration', session?.id], next);
    },
    onError: error =>
      Alert.alert('No se pudo actualizar', normalizeApiError(error).message),
  });
  if (query.isLoading) {
    return <Screen><LoadingState /></Screen>;
  }
  if (query.isError || !query.data) {
    return (
      <Screen>
        <Header title="Configuración" onBack={navigation.goBack} />
        <ErrorState
          message={normalizeApiError(query.error).message}
          onRetry={query.refetch}
        />
      </Screen>
    );
  }
  const config = query.data;
  const mutate = (viewMode: ViewMode, language: Language) =>
    update.mutate({viewMode, language});
  return (
    <Screen>
      <Header title="Configuración" onBack={navigation.goBack} />
      <SectionTitle title="Apariencia" />
      <Card>
        <ToggleRow
          label="Modo oscuro"
          description="Activa el tema oscuro"
          value={mode === 'dark'}
          onValueChange={value =>
            mutate(value ? 'dark' : 'light', config.language)
          }
        />
        <ToggleRow
          label="Automático"
          description="Sigue la configuración del sistema"
          value={mode === 'auto'}
          onValueChange={value =>
            mutate(value ? 'auto' : 'light', config.language)
          }
        />
      </Card>
      <SectionTitle title="Preferencias" />
      <Card>
        <SettingRow
          label="Idioma"
          value={config.language === 'es' ? 'Español' : 'English'}
          onPress={() =>
            mutate(config.viewMode, config.language === 'es' ? 'en' : 'es')
          }
        />
        <SettingRow label="Moneda" value="PEN · S/" />
        <SettingRow label="Formato de fecha" value="DD/MM/YYYY" />
      </Card>
      <Pressable onPress={() => navigation.navigate('Plans')}>
        <Card style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="label">Plan y suscripción</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              Consulta tu plan actual
            </AppText>
          </View>
          <ChevronRight color={colors.textMuted} size={20} />
        </Card>
      </Pressable>
    </Screen>
  );
}

function SettingRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress?: () => void;
}) {
  const {colors} = useAppTheme();
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={styles.settingRow}>
      <View style={styles.flex}>
        <AppText variant="label">{label}</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {value}
        </AppText>
      </View>
      {onPress ? <ChevronRight color={colors.textMuted} size={18} /> : null}
    </Pressable>
  );
}

export function PlansScreen({
  navigation,
}: NativeStackScreenProps<AppStackParamList, 'Plans'>) {
  const {session} = useAuth();
  const {colors} = useAppTheme();
  const query = useQuery({
    queryKey: ['configuration', session?.id],
    queryFn: () => configurationsApi.get(session!.id),
    enabled: Boolean(session?.id),
  });
  return (
    <Screen>
      <Header title="Planes y suscripción" onBack={navigation.goBack} />
      {query.isLoading ? <LoadingState /> : null}
      {query.isError ? (
        <ErrorState
          message={normalizeApiError(query.error).message}
          onRetry={query.refetch}
        />
      ) : null}
      {query.data ? (
        <>
          <Card style={[styles.currentPlan, {backgroundColor: colors.text}]}>
            <AppText variant="caption" color={colors.background}>
              TU PLAN ACTUAL
            </AppText>
            <AppText variant="title" color={colors.background}>
              {query.data.subscriptionPlan === 'corporate'
                ? 'Corporate'
                : 'Basic'}
            </AppText>
            <AppText color={colors.background}>
              Estado: {query.data.subscriptionStatus}
            </AppText>
          </Card>
          <PlanCard
            title="Basic"
            current={query.data.subscriptionPlan === 'basic'}
            features={[
              'Gestión de lotes',
              'Solicitudes y observaciones',
              'Perfil y configuración',
            ]}
          />
          <PlanCard
            title="Corporate"
            current={query.data.subscriptionPlan === 'corporate'}
            features={[
              'Todas las funciones del plan Basic',
              'Estadísticas calculadas',
              'Directorio y reseñas',
            ]}
          />
          <AppText color={colors.textMuted}>
            TextilFlow muestra el estado real del backend. La app no permite
            pagos ni cambios manuales de plan.
          </AppText>
        </>
      ) : null}
    </Screen>
  );
}

function PlanCard({
  title,
  current,
  features,
}: {
  title: string;
  current: boolean;
  features: string[];
}) {
  return (
    <Card>
      <SectionTitle title={title} subtitle={current ? 'Plan actual' : undefined} />
      {features.map(feature => (
        <AppText key={feature}>✓ {feature}</AppText>
      ))}
      <Button
        title={current ? 'Plan actual' : 'No disponible en la app'}
        variant="secondary"
        disabled
        onPress={() => undefined}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  row: {flexDirection: 'row', alignItems: 'center'},
  profileHero: {flexDirection: 'row', alignItems: 'center'},
  grid: {flexDirection: 'row', flexWrap: 'wrap', gap: 18},
  settingRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
  },
  currentPlan: {minHeight: 150, justifyContent: 'center'},
});
