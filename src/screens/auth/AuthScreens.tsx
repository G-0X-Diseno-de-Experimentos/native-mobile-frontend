import React, {useState} from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {Controller, useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {Building2, Check, Truck} from 'lucide-react-native';
import {z} from 'zod';
import {authApi} from '@/api';
import {normalizeApiError} from '@/api/client';
import {useAuth} from '@/auth/AuthProvider';
import {
  AppText,
  Button,
  Card,
  Field,
  Header,
  Screen,
} from '@/components/ui';
import {
  passwordSchema,
  signInSchema,
  signUpStepOneSchema,
  signUpStepTwoSchema,
} from '@/lib/validation';
import type {AuthStackParamList} from '@/navigation/types';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {ProfileSetupInput, RegistrationInput} from '@/types/models';

export function WelcomeScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'Welcome'>) {
  const {colors} = useAppTheme();
  return (
    <Screen contentStyle={authStyles.welcome}>
      <View style={authStyles.brand}>
        <View style={[authStyles.logo, {backgroundColor: colors.accentSoft}]}>
          <AppText variant="heading">TF</AppText>
        </View>
        <AppText variant="heading">TextilFlow</AppText>
      </View>
      <View style={authStyles.heroCopy}>
        <AppText variant="caption" color={colors.textMuted}>
          BIENVENIDO
        </AppText>
        <AppText variant="title">
          Gestiona telas, lotes y distribuidores desde un solo lugar.
        </AppText>
        <AppText color={colors.textMuted}>
          Empieza eligiendo cómo vas a usar la plataforma.
        </AppText>
      </View>
      <View style={authStyles.roleList}>
        <RoleCard
          icon={<Building2 color={colors.text} size={24} />}
          title="Soy Empresario"
          subtitle="Recibo lotes, gestiono distribuidores y observaciones."
          onPress={() => navigation.navigate('SignUpOne', {role: 'BUSINESSMAN'})}
        />
        <RoleCard
          icon={<Truck color={colors.text} size={24} />}
          title="Soy Distribuidor"
          subtitle="Envío lotes y respondo solicitudes y observaciones."
          onPress={() => navigation.navigate('SignUpOne', {role: 'SUPPLIER'})}
        />
      </View>
      <Pressable onPress={() => navigation.navigate('SignIn')}>
        <AppText style={authStyles.center}>
          ¿Ya tienes cuenta? <AppText variant="label">Inicia sesión</AppText>
        </AppText>
      </Pressable>
    </Screen>
  );
}

function RoleCard({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  const {colors} = useAppTheme();
  return (
    <Pressable onPress={onPress}>
      <Card style={authStyles.roleCard}>
        <View
          style={[authStyles.roleIcon, {backgroundColor: colors.accentSoft}]}>
          {icon}
        </View>
        <View style={authStyles.flex}>
          <AppText variant="heading">{title}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {subtitle}
          </AppText>
        </View>
        <AppText variant="heading" color={colors.textMuted}>
          ›
        </AppText>
      </Card>
    </Pressable>
  );
}

type SignInValues = z.infer<typeof signInSchema>;

export function SignInScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'SignIn'>) {
  const {signIn} = useAuth();
  const {colors} = useAppTheme();
  const [submitting, setSubmitting] = useState(false);
  const {
    control,
    handleSubmit,
    formState: {errors},
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {email: '', password: '', remember: true},
  });

  const submit = handleSubmit(async values => {
    setSubmitting(true);
    try {
      await signIn(values.email.trim(), values.password, values.remember);
    } catch (error) {
      Alert.alert('No se pudo iniciar sesión', normalizeApiError(error).message);
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Screen>
      <Header title="Inicia sesión" onBack={navigation.goBack} />
      <View style={[authStyles.authHero, {backgroundColor: colors.text}]}>
        <AppText variant="caption" color={colors.background}>
          TEXTILFLOW
        </AppText>
        <AppText variant="title" color={colors.background}>
          Bienvenido de nuevo
        </AppText>
        <AppText color={colors.background}>Continúa donde lo dejaste.</AppText>
      </View>
      <Controller
        control={control}
        name="email"
        render={({field}) => (
          <Field
            label="Correo electrónico"
            placeholder="tu@empresa.com"
            keyboardType="email-address"
            autoCapitalize="none"
            value={field.value}
            onChangeText={field.onChange}
            error={errors.email?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({field}) => (
          <Field
            label="Contraseña"
            placeholder="••••••••"
            secureTextEntry
            value={field.value}
            onChangeText={field.onChange}
            error={errors.password?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="remember"
        render={({field}) => (
          <Pressable
            style={authStyles.checkRow}
            onPress={() => field.onChange(!field.value)}>
            <View
              style={[
                authStyles.checkbox,
                {
                  borderColor: colors.border,
                  backgroundColor: field.value ? colors.accent : 'transparent',
                },
              ]}>
              {field.value ? (
                <Check color={colors.background} size={14} />
              ) : null}
            </View>
            <AppText>Recordar mi sesión en este dispositivo</AppText>
          </Pressable>
        )}
      />
      <Button title="Iniciar sesión" onPress={submit} loading={submitting} />
      <Pressable onPress={() => navigation.navigate('RecoverPassword')}>
        <AppText variant="label" style={authStyles.center}>
          ¿Olvidaste tu contraseña?
        </AppText>
      </Pressable>
      <Pressable
        onPress={() => navigation.navigate('Welcome')}
        style={authStyles.footerLink}>
        <AppText style={authStyles.center}>
          ¿Aún no tienes cuenta?{' '}
          <AppText variant="label">Crear cuenta</AppText>
        </AppText>
      </Pressable>
    </Screen>
  );
}

type StepOneValues = z.infer<typeof signUpStepOneSchema>;

export function SignUpOneScreen({
  navigation,
  route,
}: NativeStackScreenProps<AuthStackParamList, 'SignUpOne'>) {
  const {colors} = useAppTheme();
  const {
    control,
    handleSubmit,
    formState: {errors},
  } = useForm<StepOneValues>({
    resolver: zodResolver(signUpStepOneSchema),
    defaultValues: {name: '', companyName: '', email: '', password: ''},
  });

  const roleName =
    route.params.role === 'BUSINESSMAN' ? 'EMPRESARIO' : 'DISTRIBUIDOR';

  return (
    <Screen>
      <Header title="Crea tu cuenta" onBack={navigation.goBack} />
      <View style={[authStyles.authHero, {backgroundColor: colors.text}]}>
        <AppText variant="caption" color={colors.background}>
          {roleName}
        </AppText>
        <AppText variant="title" color={colors.background}>
          Bienvenido
        </AppText>
        <AppText color={colors.background}>
          Paso 1 de 2 · Datos de acceso
        </AppText>
      </View>
      <ControlledField
        control={control}
        name="name"
        label="Nombre completo"
        placeholder="Jorge Díaz"
        error={errors.name?.message}
      />
      <ControlledField
        control={control}
        name="companyName"
        label="Empresa"
        placeholder="Textil Sur"
        error={errors.companyName?.message}
      />
      <ControlledField
        control={control}
        name="email"
        label="Correo electrónico"
        placeholder="tu@empresa.com"
        error={errors.email?.message}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <ControlledField
        control={control}
        name="password"
        label="Contraseña"
        placeholder="Mínimo 8 caracteres"
        error={errors.password?.message}
        secureTextEntry
      />
      <AppText variant="caption" color={colors.textMuted}>
        Usa al menos una mayúscula y un número.
      </AppText>
      <Button
        title="Continuar"
        onPress={handleSubmit(values =>
          navigation.navigate('SignUpTwo', {
            draft: {...values, role: route.params.role},
          }),
        )}
      />
    </Screen>
  );
}

type StepTwoValues = z.infer<typeof signUpStepTwoSchema>;

export function SignUpTwoScreen({
  navigation,
  route,
}: NativeStackScreenProps<AuthStackParamList, 'SignUpTwo'>) {
  const {register} = useAuth();
  const {colors} = useAppTheme();
  const [submitting, setSubmitting] = useState(false);
  const isBusinessman = route.params.draft.role === 'BUSINESSMAN';
  const {
    control,
    handleSubmit,
    formState: {errors},
  } = useForm<StepTwoValues>({
    resolver: zodResolver(signUpStepTwoSchema),
    defaultValues: {
      country: 'Perú',
      city: '',
      address: '',
      phone: '',
      ruc: '',
      roleDetail: '',
      description: '',
      extra: '',
    },
  });

  const submit = handleSubmit(async values => {
    const input: RegistrationInput = {
      ...route.params.draft,
      country: values.country,
      city: values.city,
      address: values.address,
      phone: values.phone,
      ruc: values.ruc,
      description: values.description,
      ...(isBusinessman
        ? {businessType: values.roleDetail, website: values.extra}
        : {specialization: values.roleDetail, certifications: values.extra}),
    };
    setSubmitting(true);
    try {
      await register(input);
    } catch (error) {
      Alert.alert('No se pudo crear la cuenta', normalizeApiError(error).message);
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Screen>
      <Header
        title="Completa tu perfil"
        subtitle="Paso 2 de 2 · Datos de contacto"
        onBack={navigation.goBack}
      />
      <ControlledField
        control={control}
        name="country"
        label="País"
        error={errors.country?.message}
      />
      <ControlledField
        control={control}
        name="city"
        label="Ciudad"
        placeholder="Lima"
        error={errors.city?.message}
      />
      <ControlledField
        control={control}
        name="address"
        label="Dirección"
        placeholder="Av. Industrial 120"
        error={errors.address?.message}
      />
      <ControlledField
        control={control}
        name="phone"
        label="Teléfono"
        placeholder="+51 987 654 321"
        keyboardType="phone-pad"
        error={errors.phone?.message}
      />
      <ControlledField
        control={control}
        name="ruc"
        label="RUC"
        placeholder="20123456789"
        keyboardType="number-pad"
        error={errors.ruc?.message}
      />
      <ControlledField
        control={control}
        name="roleDetail"
        label={isBusinessman ? 'Tipo de negocio' : 'Especialización'}
        placeholder={isBusinessman ? 'Industria textil' : 'Algodón y poliéster'}
        error={errors.roleDetail?.message}
      />
      <ControlledField
        control={control}
        name="description"
        label="Descripción"
        placeholder="Describe brevemente tu empresa"
        multiline
        error={errors.description?.message}
      />
      <ControlledField
        control={control}
        name="extra"
        label={isBusinessman ? 'Sitio web (opcional)' : 'Certificaciones (opcional)'}
        placeholder={isBusinessman ? 'https://tuempresa.com' : 'ISO 9001'}
        error={errors.extra?.message}
      />
      <AppText variant="caption" color={colors.textMuted}>
        Solo se solicitan campos respaldados por el perfil del backend.
      </AppText>
      <Button
        title="Crear cuenta"
        onPress={submit}
        loading={submitting}
      />
    </Screen>
  );
}

export function RecoverPasswordScreen({
  navigation,
}: NativeStackScreenProps<AuthStackParamList, 'RecoverPassword'>) {
  const [mode, setMode] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setSubmitting(true);
    try {
      if (mode === 'request') {
        await authApi.forgotPassword(email.trim());
        Alert.alert(
          'Correo enviado',
          'Revisa tu correo y usa el token recibido para definir una contraseña nueva.',
        );
        setMode('reset');
      } else {
        passwordSchema.parse(password);
        await authApi.resetPassword(token.trim(), password);
        Alert.alert('Contraseña actualizada', 'Ya puedes iniciar sesión.');
        navigation.navigate('SignIn');
      }
    } catch (error) {
      const message =
        error instanceof z.ZodError
          ? error.issues[0]?.message
          : normalizeApiError(error).message;
      Alert.alert('No se pudo completar la operación', message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <Header title="Recuperar contraseña" onBack={navigation.goBack} />
      {mode === 'request' ? (
        <Field
          label="Correo electrónico"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="tu@empresa.com"
        />
      ) : (
        <>
          <Field
            label="Token de recuperación"
            value={token}
            onChangeText={setToken}
            autoCapitalize="none"
          />
          <Field
            label="Nueva contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </>
      )}
      <Button
        title={mode === 'request' ? 'Enviar correo' : 'Cambiar contraseña'}
        onPress={submit}
        loading={submitting}
      />
    </Screen>
  );
}

export function ProfileCompletionScreen() {
  const {
    session,
    profile,
    pendingDraft,
    completeProfile,
    signOut,
  } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const role = session?.role || pendingDraft?.role || 'PENDING';
  const isBusinessman = role === 'BUSINESSMAN';
  const current = isBusinessman ? profile?.businessman : profile?.supplier;
  const {
    control,
    handleSubmit,
    formState: {errors},
  } = useForm<StepTwoValues>({
    resolver: zodResolver(signUpStepTwoSchema),
    defaultValues: {
      country: pendingDraft?.country || profile?.country || 'Perú',
      city: pendingDraft?.city || profile?.city || '',
      address: pendingDraft?.address || profile?.address || '',
      phone: pendingDraft?.phone || profile?.phone || '',
      ruc: pendingDraft?.ruc || current?.ruc || '',
      roleDetail:
        pendingDraft?.businessType ||
        pendingDraft?.specialization ||
        (isBusinessman
          ? profile?.businessman?.businessType
          : profile?.supplier?.specialization) ||
        '',
      description: pendingDraft?.description || current?.description || '',
      extra:
        pendingDraft?.website ||
        pendingDraft?.certifications ||
        (isBusinessman
          ? profile?.businessman?.website
          : profile?.supplier?.certifications) ||
        '',
    },
  });

  const submit = handleSubmit(async values => {
    if (!session || role === 'PENDING') {
      return;
    }
    const setup: ProfileSetupInput = {
      name: pendingDraft?.name || profile?.name || session.name,
      email: pendingDraft?.email || profile?.email || session.email,
      companyName:
        pendingDraft?.companyName || current?.companyName || 'Mi empresa',
      role,
      country: values.country,
      city: values.city,
      address: values.address,
      phone: values.phone,
      ruc: values.ruc,
      description: values.description,
      ...(isBusinessman
        ? {businessType: values.roleDetail, website: values.extra}
        : {specialization: values.roleDetail, certifications: values.extra}),
    };
    setSubmitting(true);
    try {
      await completeProfile(setup);
    } catch (error) {
      Alert.alert('No se pudo guardar el perfil', normalizeApiError(error).message);
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Screen>
      <Header title="Completa tu perfil" />
      <AppText>
        Tu cuenta existe. Completa estos datos para habilitar las funciones de tu rol.
      </AppText>
      {(['country', 'city', 'address', 'phone', 'ruc'] as const).map(name => (
        <ControlledField
          key={name}
          control={control}
          name={name}
          label={{
            country: 'País',
            city: 'Ciudad',
            address: 'Dirección',
            phone: 'Teléfono',
            ruc: 'RUC',
          }[name]}
          error={errors[name]?.message}
        />
      ))}
      <ControlledField
        control={control}
        name="roleDetail"
        label={isBusinessman ? 'Tipo de negocio' : 'Especialización'}
        error={errors.roleDetail?.message}
      />
      <ControlledField
        control={control}
        name="description"
        label="Descripción"
        multiline
        error={errors.description?.message}
      />
      <ControlledField
        control={control}
        name="extra"
        label={isBusinessman ? 'Sitio web' : 'Certificaciones'}
        error={errors.extra?.message}
      />
      <Button title="Guardar perfil" onPress={submit} loading={submitting} />
      <Button title="Cerrar sesión" onPress={signOut} variant="secondary" />
    </Screen>
  );
}

function ControlledField({
  control,
  name,
  error,
  ...props
}: {
  control: any;
  name: string;
  error?: string;
} & React.ComponentProps<typeof Field>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({field}) => (
        <Field
          {...props}
          value={field.value ?? ''}
          onBlur={field.onBlur}
          onChangeText={field.onChange}
          error={error}
        />
      )}
    />
  );
}

const authStyles = StyleSheet.create({
  flex: {flex: 1},
  welcome: {justifyContent: 'space-between', paddingVertical: 28},
  brand: {flexDirection: 'row', alignItems: 'center', gap: 10},
  logo: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: {gap: 14},
  roleList: {gap: 12},
  roleCard: {flexDirection: 'row', alignItems: 'center'},
  roleIcon: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authHero: {marginHorizontal: -16, padding: 24, gap: 8},
  checkRow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 1,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {textAlign: 'center'},
  footerLink: {marginTop: 8},
});
