import React, {useMemo} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {
  ClipboardCheck,
  MessageSquareWarning,
  Package,
  Send,
  Users,
} from 'lucide-react-native';
import {useAuth} from '@/auth/AuthProvider';
import {BatchCard, MetricCard, SectionTitle} from '@/components/data';
import {
  AppText,
  Card,
  ErrorState,
  LoadingState,
  Screen,
} from '@/components/ui';
import {
  useRoleBatches,
  useRoleObservations,
  useRoleRequests,
} from '@/hooks/useRoleData';
import {calculateBatchMetrics, formatMoney} from '@/lib/metrics';
import type {AppStackParamList} from '@/navigation/types';
import {useAppTheme} from '@/theme/ThemeProvider';

export function SupplierHomeScreen() {
  return <RoleHome supplier />;
}

export function BusinessmanHomeScreen() {
  return <RoleHome supplier={false} />;
}

function RoleHome({supplier}: {supplier: boolean}) {
  const navigation =
    useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const {profile} = useAuth();
  const {colors} = useAppTheme();
  const batches = useRoleBatches();
  const observations = useRoleObservations();
  const requests = useRoleRequests();
  const metrics = useMemo(
    () => calculateBatchMetrics(batches.data || [], observations.data || []),
    [batches.data, observations.data],
  );
  const roleProfile = supplier ? profile?.supplier : profile?.businessman;
  const loading =
    batches.isLoading || observations.isLoading || requests.isLoading;
  const error = batches.error || observations.error || requests.error;

  return (
    <Screen>
      <View>
        <AppText variant="caption" color={colors.textMuted}>
          Bienvenido
        </AppText>
        <AppText variant="title">{profile?.name || 'TextilFlow'}</AppText>
        <AppText color={colors.textMuted}>
          {roleProfile?.companyName || ''}
        </AppText>
      </View>
      <SectionTitle title="Resumen de actividad" />
      {loading ? <LoadingState /> : null}
      {error ? (
        <ErrorState
          message="No se pudo obtener todo el resumen."
          onRetry={() => {
            void batches.refetch();
            void observations.refetch();
            void requests.refetch();
          }}
        />
      ) : null}
      {!loading ? (
        <View style={styles.metricGrid}>
          <MetricCard
            label={supplier ? 'Lotes creados' : 'Lotes recibidos'}
            value={metrics.total}
            caption="Total"
            emphasized
          />
          <MetricCard
            label="Pendientes"
            value={metrics.pending}
            caption="Por revisar"
          />
          <MetricCard
            label="Observaciones"
            value={metrics.openObservations}
            caption="Abiertas"
          />
          <MetricCard
            label="Solicitudes"
            value={requests.data?.filter(item => item.status === 'PENDING').length || 0}
            caption="Pendientes"
          />
        </View>
      ) : null}
      <SectionTitle title="Acciones rápidas" />
      <View style={styles.quickGrid}>
        {supplier ? (
          <>
            <QuickAction
              icon={<Package color={colors.text} size={22} />}
              label="Crear lote"
              onPress={() => navigation.navigate('BatchForm', {})}
            />
            <QuickAction
              icon={<ClipboardCheck color={colors.text} size={22} />}
              label="Solicitudes"
              onPress={() => navigation.navigate('RequestList')}
            />
            <QuickAction
              icon={<MessageSquareWarning color={colors.text} size={22} />}
              label="Observaciones"
              onPress={() => navigation.navigate('ObservationList')}
            />
          </>
        ) : (
          <>
            <QuickAction
              icon={<Package color={colors.text} size={22} />}
              label="Lotes"
              onPress={() => navigation.navigate('Tabs')}
            />
            <QuickAction
              icon={<Users color={colors.text} size={22} />}
              label="Distribuidores"
              onPress={() => navigation.navigate('Tabs')}
            />
            <QuickAction
              icon={<Send color={colors.text} size={22} />}
              label="Solicitudes"
              onPress={() => navigation.navigate('RequestList')}
            />
          </>
        )}
      </View>
      <SectionTitle
        title="Actividad reciente"
        subtitle={
          metrics.totalAmount ? formatMoney(metrics.totalAmount) : undefined
        }
      />
      {(batches.data || []).slice(0, 3).map(batch => (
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

function QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.quick}>
      <Card style={styles.quickCard}>
        {icon}
        <AppText variant="label">{label}</AppText>
      </Card>
    </Pressable>
  );
}

export function BusinessmanStatsScreen() {
  const {colors} = useAppTheme();
  const batches = useRoleBatches();
  const observations = useRoleObservations();
  const metrics = useMemo(
    () => calculateBatchMetrics(batches.data || [], observations.data || []),
    [batches.data, observations.data],
  );
  const supplierTotals = useMemo(() => {
    const result = new Map<number, {count: number; amount: number}>();
    for (const batch of batches.data || []) {
      const current = result.get(batch.supplierId) || {count: 0, amount: 0};
      result.set(batch.supplierId, {
        count: current.count + 1,
        amount: current.amount + batch.price,
      });
    }
    return [...result.entries()]
      .sort((a, b) => b[1].amount - a[1].amount)
      .slice(0, 5);
  }, [batches.data]);

  return (
    <Screen>
      <View>
        <AppText variant="title">Estadísticas</AppText>
        <AppText color={colors.textMuted}>
          Calculadas con los datos registrados en TextilFlow.
        </AppText>
      </View>
      {batches.isLoading || observations.isLoading ? <LoadingState /> : null}
      <Card style={styles.totalCard}>
        <AppText variant="caption" color={colors.textMuted}>
          GASTO TOTAL
        </AppText>
        <AppText variant="title">{formatMoney(metrics.totalAmount)}</AppText>
      </Card>
      <View style={styles.metricGrid}>
        <MetricCard label="Lotes recibidos" value={metrics.total} />
        <MetricCard label="Lotes rechazados" value={metrics.rejected} />
        <MetricCard label="Observaciones" value={metrics.observations} />
        <MetricCard
          label="Tasa completada"
          value={
            metrics.total
              ? `${Math.round((metrics.completed / metrics.total) * 100)}%`
              : '0%'
          }
        />
      </View>
      <SectionTitle title="Distribuidores por compras" />
      {supplierTotals.map(([supplierId, total], index) => (
        <Card key={supplierId} style={styles.rankingRow}>
          <View style={[styles.rank, {backgroundColor: colors.accentSoft}]}>
            <AppText variant="label">{index + 1}</AppText>
          </View>
          <View style={styles.flex}>
            <AppText variant="label">Distribuidor #{supplierId}</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {total.count} lotes
            </AppText>
          </View>
          <AppText variant="label">{formatMoney(total.amount)}</AppText>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  quickGrid: {flexDirection: 'row', gap: 10},
  quick: {flex: 1},
  quickCard: {alignItems: 'center', minHeight: 92, justifyContent: 'center'},
  totalCard: {minHeight: 150, justifyContent: 'center'},
  rankingRow: {flexDirection: 'row', alignItems: 'center'},
  rank: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
