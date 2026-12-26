import { createServer } from 'node:http';
import type { Server } from 'node:http';

export type GatewayAnswer = {
  status: string;
  tran_id: string;
  val_id: string;
  amount: string;
  currency_type: string;
  risk_level: string;
};

export class PaymentGateway {
  readonly orders: URLSearchParams[] = [];
  readonly payments = new Map<string, GatewayAnswer>();
  questions = 0;
  isDown = false;
  refuses = false;
  private server: Server | null = null;

  async start(): Promise<void> {
    const server = createServer((req, res) => {
      let text = '';
      req.on('data', (part: Buffer) => (text += part.toString()));
      req.on('end', () => {
        if (this.isDown) {
          res.writeHead(503).end();
          return;
        }
        res.setHeader('Content-Type', 'application/json');
        const url = new URL(req.url ?? '/', 'http://localhost');
        res.end(JSON.stringify(this.answer(url, new URLSearchParams(text))));
      });
    });
    this.server = server;
    await new Promise<void>((done) => {
      server.listen(39119, '127.0.0.1', done);
    });
  }

  async stop(): Promise<void> {
    await new Promise((done) => this.server?.close(done));
  }

  pay(
    transactionId: string,
    amount: number,
    changes: Partial<GatewayAnswer> = {},
  ): string {
    const validationId = `val-${this.payments.size + 1}`;
    this.payments.set(transactionId, {
      status: 'VALID',
      tran_id: transactionId,
      val_id: validationId,
      amount: amount.toFixed(2),
      currency_type: 'BDT',
      risk_level: '0',
      ...changes,
    });
    return validationId;
  }

  private answer(url: URL, form: URLSearchParams): object {
    if (url.pathname === '/gwprocess/v4/api.php') {
      if (this.refuses) {
        return { status: 'FAILED', failedreason: 'Store is not active' };
      }
      this.orders.push(form);
      const id = form.get('tran_id');
      return { status: 'SUCCESS', GatewayPageURL: `https://pay.test/${id}` };
    }
    this.questions++;
    const { searchParams: query } = url;
    if (query.get('store_passwd') !== 'test-password') {
      return { APIConnect: 'INVALID_REQUEST' };
    }
    if (url.pathname === '/validator/api/validationserverAPI.php') {
      const found = [...this.payments.values()].find(
        (payment) => payment.val_id === query.get('val_id'),
      );
      return found ?? { status: 'INVALID_TRANSACTION' };
    }
    const found = this.payments.get(query.get('tran_id') ?? '');
    return {
      APIConnect: 'DONE',
      no_of_trans_found: found ? 1 : 0,
      element: found ? [found] : [],
    };
  }
}
