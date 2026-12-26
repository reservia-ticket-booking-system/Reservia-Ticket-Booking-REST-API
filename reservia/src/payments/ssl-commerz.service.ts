import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type GatewayOrder = {
  transactionId: string;
  amount: number;
  returnUrl: string;
  customer: { name: string; email: string; phone: string | null };
  product: { name: string; category: string; count: number };
};

export type GatewayPayment = {
  amount: number;
  currency: string;
  isRisky: boolean;
};

type SessionAnswer = {
  status?: string;
  failedreason?: string;
  GatewayPageURL?: string;
};

type PaymentAnswer = {
  status?: string;
  tran_id?: string;
  amount?: string | number;
  currency?: string;
  currency_type?: string;
  risk_level?: string | number;
};

const LIVE_HOST = 'securepay.sslcommerz.com';
const NO_PHONE = '00000000000';
const WAIT_MS = 8000;

@Injectable()
export class SslCommerz {
  private readonly logger = new Logger('SslCommerz');
  private readonly storeId: string;
  private readonly password: string;
  private readonly url: string;

  constructor(config: ConfigService) {
    this.storeId = config.get<string>('SSLCOMMERZ_STORE_ID', '');
    this.password = config.get<string>('SSLCOMMERZ_STORE_PASSWORD', '');
    this.url = config.getOrThrow<string>('SSLCOMMERZ_URL').replace(/\/+$/, '');
    if (!this.isOn && this.storeId + this.password !== '') {
      this.logger.warn(
        'Online payment is off: it needs the store ID and the store password',
      );
    }
    if (this.isTest && config.get<string>('NODE_ENV') === 'production') {
      this.logger.warn(
        'SSLCOMMERZ_URL is the sandbox: tickets are given for test money',
      );
    }
  }

  get isOn(): boolean {
    return this.storeId !== '' && this.password !== '';
  }

  get isTest(): boolean {
    return this.isOn && new URL(this.url).hostname !== LIVE_HOST;
  }

  async start(order: GatewayOrder): Promise<string> {
    const { customer, product, returnUrl } = order;
    const answer = await this.read<SessionAnswer>('/gwprocess/v4/api.php', {
      method: 'POST',
      body: new URLSearchParams({
        ...this.login(),
        tran_id: order.transactionId,
        total_amount: order.amount.toFixed(2),
        currency: 'BDT',
        success_url: `${returnUrl}/success`,
        fail_url: `${returnUrl}/fail`,
        cancel_url: `${returnUrl}/cancel`,
        ipn_url: `${returnUrl}/ipn`,
        emi_option: '0',
        cus_name: customer.name.slice(0, 50),
        cus_email: customer.email,
        cus_phone: customer.phone ?? NO_PHONE,
        cus_add1: 'Not given',
        cus_city: 'Dhaka',
        cus_postcode: '1000',
        cus_country: 'Bangladesh',
        shipping_method: 'NO',
        num_of_item: String(product.count),
        product_name: product.name.slice(0, 250),
        product_category: product.category,
        product_profile: 'non-physical-goods',
      }),
    });
    if (answer.status !== 'SUCCESS' || !answer.GatewayPageURL) {
      throw new Error(answer.failedreason || 'no payment page came back');
    }
    return answer.GatewayPageURL;
  }

  async find(
    transactionId: string,
    validationId?: string,
  ): Promise<GatewayPayment | null> {
    const answers = validationId
      ? [await this.validate(validationId)]
      : await this.search(transactionId);
    const paid = answers.find(
      (answer) =>
        answer.tran_id === transactionId &&
        ['VALID', 'VALIDATED'].includes(answer.status ?? ''),
    );
    return paid
      ? {
          amount: Number(paid.amount),
          currency: paid.currency_type || paid.currency || 'BDT',
          isRisky: String(paid.risk_level) === '1',
        }
      : null;
  }

  private async validate(validationId: string): Promise<PaymentAnswer> {
    return await this.ask<PaymentAnswer>('validationserverAPI.php', {
      val_id: validationId,
    });
  }

  private async search(transactionId: string): Promise<PaymentAnswer[]> {
    const { element } = await this.ask<{ element?: PaymentAnswer[] }>(
      'merchantTransIDvalidationAPI.php',
      { tran_id: transactionId },
    );
    return Array.isArray(element) ? element : [];
  }

  private async ask<T>(
    page: string,
    values: Record<string, string>,
  ): Promise<T> {
    const query = new URLSearchParams({
      ...values,
      ...this.login(),
      v: '1',
      format: 'json',
    });
    return await this.read<T>(`/validator/api/${page}?${query.toString()}`);
  }

  private async read<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${this.url}${path}`, {
      ...options,
      redirect: 'error',
      signal: AbortSignal.timeout(WAIT_MS),
    });
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`SSLCommerz said ${response.status}`);
    }
    return (await response.json()) as T;
  }

  private login() {
    return { store_id: this.storeId, store_passwd: this.password };
  }
}
