import { ConfigService } from '@nestjs/config';
import { TicketCode } from './ticket-code.service.js';

const codes = (settings: Record<string, string>) =>
  new TicketCode(new ConfigService(settings));

describe('The key of a ticket', () => {
  const ticket = 'RSV-ABCD1234';
  const code = codes({ JWT_SECRET: 'login', TICKET_CODE_SECRET: 'tickets' });

  it('does not change with the secret of the logins', () => {
    const later = codes({ JWT_SECRET: 'new', TICKET_CODE_SECRET: 'tickets' });
    expect(later.read(code.create(ticket))).toBe(ticket);
  });

  it('changes with its own secret', () => {
    const other = codes({ JWT_SECRET: 'login', TICKET_CODE_SECRET: 'other' });
    expect(() => other.read(code.create(ticket))).toThrow(
      'This is not a Reservia ticket',
    );
  });

  it('comes from the secret of the logins when it has none', () => {
    const old = codes({ JWT_SECRET: 'login' });
    const empty = codes({ JWT_SECRET: 'login', TICKET_CODE_SECRET: '' });
    expect(empty.keyOf(ticket)).toBe(old.keyOf(ticket));
    expect(old.keyOf(ticket)).not.toBe(code.keyOf(ticket));
  });
});
