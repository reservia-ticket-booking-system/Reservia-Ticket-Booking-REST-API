import { ApiProperty } from '@nestjs/swagger';
import { ErrorCode } from '../enums/error-code.enum.js';

export class FieldErrorResponse {
  @ApiProperty()
  field: string;

  @ApiProperty({ type: [String] })
  messages: string[];
}

export class ErrorResponse {
  @ApiProperty({ enum: [false], type: Boolean })
  success: false;

  @ApiProperty()
  statusCode: number;

  @ApiProperty()
  error: string;

  @ApiProperty({ enum: ErrorCode, enumName: 'ErrorCode' })
  code: ErrorCode;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message: string | string[];

  @ApiProperty({ type: [FieldErrorResponse] })
  fields: FieldErrorResponse[];

  @ApiProperty()
  path: string;

  @ApiProperty({ type: String, nullable: true })
  requestId: string | null;

  @ApiProperty({ type: Date })
  timestamp: string;
}
