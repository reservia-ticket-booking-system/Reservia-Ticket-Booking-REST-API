import { ValidateIf } from 'class-validator';

export const MayBeMissing = () =>
  ValidateIf((_, value: unknown) => value !== undefined);
