import { applyDecorators } from '@nestjs/common';
import type { Type as Class } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import type { ApiPropertyOptions } from '@nestjs/swagger';
import { rememberField } from '../pick-fields.js';

type FieldOptions = ApiPropertyOptions & { of?: () => Class };

export function Field({ of, ...options }: FieldOptions = {}) {
  return applyDecorators(
    ApiProperty(
      (of ? { ...options, type: () => of() } : options) as ApiPropertyOptions,
    ),
    (target: object, key: string | symbol) =>
      rememberField(target, String(key), of),
  );
}
