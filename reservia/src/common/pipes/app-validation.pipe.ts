import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { ErrorCode } from '../enums/error-code.enum.js';

export type FieldError = { field: string; messages: string[] };

function readFields(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent + error.property;
    const messages = Object.values(error.constraints ?? {});
    return [
      ...(messages.length > 0 ? [{ field: field, messages: messages }] : []),
      ...readFields(error.children ?? [], `${field}.`),
    ];
  });
}

export class AppValidationPipe extends ValidationPipe {
  constructor() {
    super({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) => {
        const fields = readFields(errors);
        return new BadRequestException(
          {
            message: fields.flatMap(({ messages }) => messages),
            fields: fields,
          },
          { errorCode: ErrorCode.InvalidValues },
        );
      },
    });
  }
}
