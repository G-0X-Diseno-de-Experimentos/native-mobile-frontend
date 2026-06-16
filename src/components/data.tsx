import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {ChevronRight, Package} from 'lucide-react-native';
import {AppText, Card, StatusBadge} from '@/components/ui';
import {formatDate, formatMoney} from '@/lib/metrics';
import {useAppTheme} from '@/theme/ThemeProvider';
import type {
  Batch,
  BusinessSupplierRequest,
  Observation,
} from '@/types/models';

export function SectionTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const {colors} = useAppTheme();
  return (
    <View style={styles.sectionTitle}>
      <View style={styles.flex}>
        <AppText variant="heading">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.textMuted}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function MetricCard({
  label,
  value,
  caption,
  emphasized,
}: {
  label: string;
  value: string | number;
  caption?: string;
  emphasized?: boolean;
}) {
  const {colors} = useAppTheme();
  return (
    <Card
      style={[
        styles.metric,
        emphasized ? {backgroundColor: colors.text} : undefined,
      ]}>
      <AppText
        variant="caption"
        color={emphasized ? colors.background : colors.textMuted}>
        {label.toUpperCase()}
      </AppText>
      <AppText
        variant="title"
        color={emphasized ? colors.background : colors.text}>
        {value}
      </AppText>
      {caption ? (
        <AppText
          variant="caption"
          color={emphasized ? colors.background : colors.textMuted}>
          {caption}
        </AppText>
      ) : null}
    </Card>
  );
}

export function BatchCard({
  batch,
  onPress,
}: {
  batch: Batch;
  onPress: () => void;
}) {
  const {colors} = useAppTheme();
  return (
    <Pressable onPress={onPress}>
      <Card>
        <View style={styles.row}>
          <View style={[styles.icon, {backgroundColor: colors.accentSoft}]}>
            <Package color={colors.text} size={20} />
          </View>
          <View style={styles.flex}>
            <AppText variant="heading">{batch.code}</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {batch.client} · {batch.fabricType}
            </AppText>
          </View>
          <StatusBadge status={batch.status} />
        </View>
        <View style={styles.threeColumns}>
          <DataPoint label="Cantidad" value={`${batch.quantity} m`} />
          <DataPoint label="Monto" value={formatMoney(batch.price)} />
          <DataPoint label="Fecha" value={formatDate(batch.date)} />
        </View>
      </Card>
    </Pressable>
  );
}

export function RequestCard({
  request,
  onPress,
}: {
  request: BusinessSupplierRequest;
  onPress: () => void;
}) {
  const {colors} = useAppTheme();
  return (
    <Pressable onPress={onPress}>
      <Card>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="heading">{request.batchType}</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {request.color} · {request.quantity} m
            </AppText>
          </View>
          <StatusBadge status={request.status} />
          <ChevronRight color={colors.textMuted} size={20} />
        </View>
        <AppText>{request.message}</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {formatDate(request.createdAt)}
        </AppText>
      </Card>
    </Pressable>
  );
}

export function ObservationCard({
  observation,
  onPress,
}: {
  observation: Observation;
  onPress: () => void;
}) {
  const {colors} = useAppTheme();
  return (
    <Pressable onPress={onPress}>
      <Card>
        <View style={styles.row}>
          <View style={styles.flex}>
            <AppText variant="heading">OBS-{observation.id}</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {observation.batchCode}
            </AppText>
          </View>
          <StatusBadge status={observation.status} />
        </View>
        <AppText numberOfLines={3}>{observation.reason}</AppText>
        <AppText variant="caption" color={colors.textMuted}>
          {formatDate(observation.createdAt)}
        </AppText>
      </Card>
    </Pressable>
  );
}

export function DataPoint({label, value}: {label: string; value: string}) {
  const {colors} = useAppTheme();
  return (
    <View style={styles.flex}>
      <AppText variant="caption" color={colors.textMuted}>
        {label.toUpperCase()}
      </AppText>
      <AppText variant="label">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  row: {flexDirection: 'row', alignItems: 'center', gap: 10},
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  metric: {width: '48%', minHeight: 116},
  icon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threeColumns: {flexDirection: 'row', gap: 8},
});
