import type {Batch, Observation} from '@/types/models';

export function calculateBatchMetrics(
  batches: Batch[],
  observations: Observation[],
) {
  const totalAmount = batches.reduce((sum, batch) => sum + batch.price, 0);
  const pending = batches.filter(batch =>
    ['PENDIENTE', 'POR_ENVIAR'].includes(batch.status),
  ).length;
  const sent = batches.filter(batch => batch.status === 'ENVIADO').length;
  const completed = batches.filter(
    batch => batch.status === 'COMPLETADO',
  ).length;
  const rejected = batches.filter(batch => batch.status === 'RECHAZADO').length;
  const openObservations = observations.filter(
    observation => !['RESUELTA', 'RECHAZADA'].includes(observation.status),
  ).length;

  return {
    total: batches.length,
    totalAmount,
    pending,
    sent,
    completed,
    rejected,
    observations: observations.length,
    openObservations,
  };
}

export function formatMoney(value: number, currency = 'PEN') {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(value?: string | null) {
  if (!value) {
    return '—';
  }
  const normalized = value.length === 10 ? `${value}T00:00:00` : value;
  return new Intl.DateTimeFormat('es-PE').format(new Date(normalized));
}
