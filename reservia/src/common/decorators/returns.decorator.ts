import { applyDecorators, RequestMethod, SetMetadata } from '@nestjs/common';
import type { Type } from '@nestjs/common';
import {
  HTTP_CODE_METADATA,
  METHOD_METADATA,
} from '@nestjs/common/constants.js';
import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger';
import { PageMeta } from '../responses/page-meta.response.js';

export const RETURNS_KEY = 'returns';

type Shape = 'one' | 'list' | 'page';

function answer(type: Type | null, shape: Shape): MethodDecorator {
  return (target, key, descriptor) => {
    const handler = descriptor.value as object;
    const isPost =
      Reflect.getMetadata(METHOD_METADATA, handler) === RequestMethod.POST;
    const status =
      (Reflect.getMetadata(HTTP_CODE_METADATA, handler) as number) ??
      (isPost ? 201 : 200);
    const item = type ? { $ref: getSchemaPath(type) } : null;
    const data =
      shape === 'one' ? item : { type: 'array', items: item ?? undefined };
    const hasMeta = shape === 'page';

    applyDecorators(
      SetMetadata(RETURNS_KEY, type),
      ApiExtraModels(PageMeta, ...(type ? [type] : [])),
      ApiResponse({
        status: status,
        description: '',
        schema: {
          type: 'object',
          required: [
            'success',
            'message',
            'data',
            ...(hasMeta ? ['meta'] : []),
          ],
          properties: {
            success: { type: 'boolean', enum: [true] },
            message: { type: 'string' },
            data: (data ?? { type: 'object', nullable: true }) as object,
            ...(hasMeta ? { meta: { $ref: getSchemaPath(PageMeta) } } : {}),
          },
        },
      }),
    )(target, key, descriptor);
  };
}

export const Returns = (type: Type) => answer(type, 'one');
export const ReturnsList = (type: Type) => answer(type, 'list');
export const ReturnsPage = (type: Type) => answer(type, 'page');
export const ReturnsMessage = () => answer(null, 'one');
