export enum PaymentMethod {
  Card = 'card',
  Cash = 'cash',
  Mobile = 'mobile',
  Bkash = 'bkash',
  SslCommerz = 'sslcommerz',
}

export const REAL_MONEY = [PaymentMethod.Bkash, PaymentMethod.SslCommerz];
