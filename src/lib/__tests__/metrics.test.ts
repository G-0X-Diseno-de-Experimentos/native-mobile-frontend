import {calculateBatchMetrics, formatDate, formatMoney} from '@/lib/metrics';
import type {Batch, Observation} from '@/types/models';

const batch = (id: number, status: Batch['status'], price: number): Batch => ({
  id,
  code: `LOT-${id}`,
  client: 'Textil Sur',
  businessmanId: 2,
  supplierId: 3,
  fabricType: 'Algodon',
  color: 'Arena',
  quantity: 100,
  price,
  observations: '',
  address: 'Lima',
  date: '2026-05-12',
  status,
  imageUrl: null,
});

const observation = (
  id: number,
  status: Observation['status'],
): Observation => ({
  id,
  batchId: 1,
  batchCode: 'LOT-1',
  businessmanId: 2,
  supplierId: 3,
  reason: 'Color fuera de tolerancia',
  imageUrl: null,
  status,
  createdAt: '2026-05-12',
});

describe('batch metrics', () => {
  it('derives dashboard totals without synthetic values', () => {
    const result = calculateBatchMetrics(
      [
        batch(1, 'PENDIENTE', 100),
        batch(2, 'POR_ENVIAR', 200),
        batch(3, 'COMPLETADO', 300),
        batch(4, 'RECHAZADO', 400),
      ],
      [observation(1, 'PENDIENTE'), observation(2, 'RESUELTA')],
    );
    expect(result).toMatchObject({
      total: 4,
      totalAmount: 1000,
      pending: 2,
      completed: 1,
      rejected: 1,
      observations: 2,
      openObservations: 1,
    });
  });

  it('formats money and backend dates for Peru', () => {
    expect(formatMoney(1250)).toContain('1,250');
    expect(formatDate('2026-05-12')).toMatch(/12\/0?5\/2026/);
  });
});
