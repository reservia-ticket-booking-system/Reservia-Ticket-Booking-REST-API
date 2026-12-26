import type { Type } from '@nestjs/common';

type FieldType = (() => Type) | undefined;
type Row = Record<string, unknown>;

const ownFields = new Map<object, Map<string, FieldType>>();
const allFields = new Map<Type, [string, FieldType][]>();

export function rememberField(
  prototype: object,
  key: string,
  type: FieldType,
): void {
  const fields = ownFields.get(prototype) ?? new Map<string, FieldType>();
  ownFields.set(prototype, fields.set(key, type));
}

function fieldsOf(type: Type): [string, FieldType][] {
  const known = allFields.get(type);
  if (known) {
    return known;
  }
  const parents: Map<string, FieldType>[] = [];
  let prototype = type.prototype as object | null;
  while (prototype) {
    parents.unshift(ownFields.get(prototype) ?? new Map());
    prototype = Object.getPrototypeOf(prototype) as object | null;
  }
  const fields = [...new Map(parents.flatMap((parent) => [...parent]))];
  allFields.set(type, fields);
  return fields;
}

export function pickFields(type: Type, value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => pickFields(type, item));
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  const picked: Row = {};
  for (const [key, fieldType] of fieldsOf(type)) {
    const inner = (value as Row)[key];
    picked[key] = fieldType ? pickFields(fieldType(), inner) : inner;
  }
  return picked;
}
