import {
  passwordSchema,
  rucSchema,
  signInSchema,
  signUpStepTwoSchema,
} from '@/lib/validation';

describe('validation schemas', () => {
  it('accepts the backend password requirements', () => {
    expect(passwordSchema.safeParse('Textil2026').success).toBe(true);
    expect(passwordSchema.safeParse('textil2026').success).toBe(false);
    expect(passwordSchema.safeParse('TextilFlow').success).toBe(false);
  });

  it('requires an eleven digit RUC', () => {
    expect(rucSchema.safeParse('20123456789').success).toBe(true);
    expect(rucSchema.safeParse('201234').success).toBe(false);
  });

  it('validates sign in and onboarding data', () => {
    expect(
      signInSchema.safeParse({
        email: 'user@textilflow.pe',
        password: 'secret',
        remember: true,
      }).success,
    ).toBe(true);
    expect(
      signUpStepTwoSchema.safeParse({
        country: 'Peru',
        city: 'Lima',
        address: 'Av. Industrial 120',
        phone: '+51 999 999 999',
        ruc: '20123456789',
        roleDetail: 'Algodon',
        description: '',
        extra: '',
      }).success,
    ).toBe(true);
  });
});
