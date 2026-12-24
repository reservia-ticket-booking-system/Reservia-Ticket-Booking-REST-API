import { ArgumentsHost, Logger, NotFoundException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function answerTo(exception: unknown) {
  const json = vi.fn();
  const response = { status: () => ({ json }), setHeader: vi.fn() };
  const request = { originalUrl: '/test', headers: {} };
  new AllExceptionsFilter().catch(exception, {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost);
  return json.mock.calls[0][0] as { statusCode: number; message: string };
}

function databaseError(code: string) {
  return new QueryFailedError(
    'SELECT secret',
    [],
    Object.assign(new Error('secret detail'), { code }),
  );
}

describe('AllExceptionsFilter', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  it.each([
    ['23505', 409],
    ['23503', 409],
    ['40P01', 409],
    ['23514', 400],
    ['22003', 400],
    ['22021', 400],
    ['53300', 503],
    ['XX000', 500],
  ])('answers the database error %s with %i', (code, statusCode) => {
    const answer = answerTo(databaseError(code));
    expect(answer.statusCode).toBe(statusCode);
    expect(answer.message).not.toContain('secret');
  });

  it('answers 503 when no database connection is free', () => {
    const error = new Error('timeout exceeded when trying to connect');
    expect(answerTo(error).statusCode).toBe(503);
  });

  it('hides unknown errors and keeps known ones', () => {
    expect(answerTo(new Error('secret'))).toMatchObject({
      statusCode: 500,
      message: 'Internal server error',
    });
    expect(answerTo(undefined).statusCode).toBe(500);
    expect(answerTo(new NotFoundException('No seat'))).toMatchObject({
      statusCode: 404,
      message: 'No seat',
    });
  });
});
