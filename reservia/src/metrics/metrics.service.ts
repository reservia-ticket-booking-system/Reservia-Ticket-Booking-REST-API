import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Gauge, Histogram, Registry, collectDefaultMetrics } from 'prom-client';
import { DataSource } from 'typeorm';

type Pool = { totalCount: number; idleCount: number; waitingCount: number };

@Injectable()
export class MetricsService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger('Metrics');
  private readonly registry = new Registry();
  private readonly requests = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Time to answer a request',
    labelNames: ['method', 'route', 'status'] as const,
    buckets: [0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [this.registry],
  });
  private server: Server | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly dataSource: DataSource,
  ) {
    const { dataSource: source, registry } = this;
    collectDefaultMetrics({ register: registry });
    new Gauge({
      name: 'database_pool_connections',
      help: 'Database connections of this API by what they do',
      labelNames: ['state'] as const,
      registers: [registry],
      collect() {
        const { master } = source.driver as unknown as { master?: Pool };
        if (master) {
          this.set({ state: 'busy' }, master.totalCount - master.idleCount);
          this.set({ state: 'idle' }, master.idleCount);
          this.set({ state: 'waiting' }, master.waitingCount);
        }
      },
    });
  }

  record(method: string, route: string, status: number, seconds: number): void {
    this.requests.observe({ method, route, status: String(status) }, seconds);
  }

  async onApplicationBootstrap(): Promise<void> {
    const port = this.config.get<number | string>('METRICS_PORT');
    if (port === undefined || port === '') {
      return;
    }
    const server = createServer((_req, res) => {
      this.registry.metrics().then(
        (text) => {
          res.setHeader('Content-Type', this.registry.contentType);
          res.end(text);
        },
        (error: unknown) => {
          this.logger.error(`No metrics: ${(error as Error).message}`);
          res.statusCode = 500;
          res.end();
        },
      );
    });
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(Number(port), resolve);
    });
    this.server = server;
    this.logger.log(`Metrics on port ${this.port}`);
  }

  get port(): number | null {
    return (this.server?.address() as AddressInfo | null)?.port ?? null;
  }

  onApplicationShutdown(): void {
    this.server?.close();
    this.server?.closeAllConnections();
    this.server = null;
  }
}
