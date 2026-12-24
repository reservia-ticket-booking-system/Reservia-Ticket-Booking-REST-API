import type { ValueTransformer } from 'typeorm';

export const decimalAsNumber: ValueTransformer = {
  to: (value: unknown) => value,
  from: (value: string | null) => (value === null ? null : Number(value)),
};
