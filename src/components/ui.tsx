import React from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TextInputProps,
  View,
  StyleProp,
  ViewStyle,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {AlertCircle, ChevronLeft, Inbox} from 'lucide-react-native';
import {useAppTheme} from '@/theme/ThemeProvider';

export function Screen({
  children,
  scroll = true,
  contentStyle,
}: React.PropsWithChildren<{
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}>) {
  const {colors} = useAppTheme();
  const content = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.screenContent, contentStyle]}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.screenContent, styles.flex, contentStyle]}>
      {children}
    </View>
  );
  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function AppText({
  children,
  variant = 'body',
  color,
  style,
  ...props
}: React.ComponentProps<typeof Text> & {
  variant?: 'title' | 'heading' | 'body' | 'label' | 'caption';
  color?: string;
}) {
  const {colors, fontFamily} = useAppTheme();
  return (
    <Text
      {...props}
      style={[
        {color: color || colors.text, fontFamily},
        textVariants[variant],
        style,
      ]}>
      {children}
    </Text>
  );
}

export function Header({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  const {colors} = useAppTheme();
  return (
    <View style={[styles.header, {borderBottomColor: colors.border}]}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={onBack}
          hitSlop={12}
          style={styles.headerIcon}>
          <ChevronLeft color={colors.text} size={26} />
        </Pressable>
      ) : null}
      <View style={styles.flex}>
        <AppText variant="heading">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.textMuted}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

export function Card({
  children,
  style,
}: React.PropsWithChildren<{style?: StyleProp<ViewStyle>}>) {
  const {colors} = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {backgroundColor: colors.surface, borderColor: colors.border},
        style,
      ]}>
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const {colors} = useAppTheme();
  const background =
    variant === 'primary'
      ? colors.accent
      : variant === 'danger'
        ? colors.danger
        : 'transparent';
  const foreground =
    variant === 'primary' || variant === 'danger'
      ? colors.background
      : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{disabled: disabled || loading}}
      onPress={onPress}
      disabled={disabled || loading}
      style={({pressed}) => [
        styles.button,
        {
          backgroundColor: background,
          borderColor:
            variant === 'secondary' ? colors.border : background,
          opacity: disabled || loading ? 0.5 : pressed ? 0.82 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <AppText variant="label" color={foreground}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  error,
  multiline,
  ...props
}: TextInputProps & {label: string; error?: string}) {
  const {colors, fontFamily} = useAppTheme();
  return (
    <View style={styles.field}>
      <AppText variant="label">{label}</AppText>
      <TextInput
        {...props}
        multiline={multiline}
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          multiline && styles.textarea,
          {
            color: colors.text,
            borderColor: error ? colors.danger : colors.border,
            backgroundColor: colors.surface,
            fontFamily,
          },
        ]}
      />
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

export function ToggleRow({
  label,
  description,
  value,
  onValueChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const {colors} = useAppTheme();
  return (
    <View style={styles.toggleRow}>
      <View style={styles.flex}>
        <AppText variant="label">{label}</AppText>
        {description ? (
          <AppText variant="caption" color={colors.textMuted}>
            {description}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{false: colors.border, true: colors.accent}}
      />
    </View>
  );
}

export function LoadingState({label = 'Cargando…'}: {label?: string}) {
  const {colors} = useAppTheme();
  return (
    <View style={styles.state}>
      <ActivityIndicator color={colors.accent} />
      <AppText color={colors.textMuted}>{label}</AppText>
    </View>
  );
}

export function EmptyState({
  title = 'Sin resultados',
  message = 'No hay información disponible.',
  action,
}: {
  title?: string;
  message?: string;
  action?: React.ReactNode;
}) {
  const {colors} = useAppTheme();
  return (
    <View style={styles.state}>
      <Inbox color={colors.textMuted} size={40} />
      <AppText variant="heading">{title}</AppText>
      <AppText color={colors.textMuted} style={styles.center}>
        {message}
      </AppText>
      {action}
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const {colors} = useAppTheme();
  return (
    <View style={styles.state}>
      <AlertCircle color={colors.danger} size={40} />
      <AppText variant="heading">No se pudo cargar</AppText>
      <AppText color={colors.textMuted} style={styles.center}>
        {message}
      </AppText>
      {onRetry ? <Button title="Reintentar" onPress={onRetry} /> : null}
    </View>
  );
}

export function StatusBadge({status}: {status: string}) {
  const {colors} = useAppTheme();
  const normalized = status.toUpperCase();
  const tone = ['ACEPTADO', 'COMPLETADO', 'ACCEPTED', 'RESUELTA'].includes(
    normalized,
  )
    ? colors.success
    : ['RECHAZADO', 'REJECTED', 'CANCELLED', 'RECHAZADA'].includes(normalized)
      ? colors.danger
      : colors.warning;
  return (
    <View style={[styles.badge, {backgroundColor: `${tone}20`}]}>
      <AppText variant="caption" color={tone}>
        {status.replaceAll('_', ' ')}
      </AppText>
    </View>
  );
}

export function Avatar({
  uri,
  label,
  size = 64,
}: {
  uri?: string | null;
  label: string;
  size?: number;
}) {
  const {colors} = useAppTheme();
  if (uri) {
    return (
      <Image
        source={{uri}}
        style={{width: size, height: size, borderRadius: size / 2}}
      />
    );
  }
  return (
    <View
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.accentSoft,
        },
      ]}>
      <AppText variant="heading">{label.slice(0, 2).toUpperCase()}</AppText>
    </View>
  );
}

export const styles = StyleSheet.create({
  flex: {flex: 1},
  safe: {flex: 1},
  screenContent: {padding: 16, gap: 16, flexGrow: 1},
  header: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 12,
  },
  headerIcon: {
    width: 32,
    height: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {gap: 7},
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  textarea: {height: 96, paddingTop: 12, textAlignVertical: 'top'},
  toggleRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    paddingVertical: 8,
  },
  state: {
    flex: 1,
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  center: {textAlign: 'center'},
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  avatar: {alignItems: 'center', justifyContent: 'center'},
});

const textVariants = StyleSheet.create({
  title: {fontSize: 28, lineHeight: 34, fontWeight: '700'},
  heading: {fontSize: 18, lineHeight: 24, fontWeight: '600'},
  body: {fontSize: 14, lineHeight: 20, fontWeight: '400'},
  label: {fontSize: 14, lineHeight: 18, fontWeight: '600'},
  caption: {fontSize: 12, lineHeight: 16, fontWeight: '400'},
});
