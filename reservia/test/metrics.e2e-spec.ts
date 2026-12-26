import { MetricsService } from '../src/metrics/metrics.service.js';
import { Api } from './support/api.js';

describe('Metrics', () => {
  let api: Api;

  beforeAll(async () => {
    api = await Api.start();
  });

  afterAll(async () => {
    await api.stop();
  });

  const read = async () => {
    const { port } = api.app.get(MetricsService);
    return await (await fetch(`http://127.0.0.1:${port}/`)).text();
  };
  const count = (text: string, labels: string) =>
    Number(
      text
        .split('\n')
        .find((line) =>
          line.startsWith(`http_request_duration_seconds_count{${labels}}`),
        )
        ?.split(' ')
        .pop() ?? 0,
    );

  it('counts requests by route, not by address', async () => {
    const event = await api.event(await api.organizer(await api.admin()));
    await api.call('get', `/resources/${event.id}`);
    await api.call('get', '/resources/999999999');
    await api.call('get', '/resources/999999998');
    await api.call('get', '/wp-login.php');
    const text = await read();
    const one = 'method="GET",route="/resources/:id",status=';
    expect(count(text, `${one}"200"`)).toBe(1);
    expect(count(text, `${one}"404"`)).toBe(2);
    expect(count(text, 'method="GET",route="other",status="404"')).toBe(1);
    expect(text).not.toContain('wp-login');
    expect(text).not.toMatch(/route="[^"]*99999999/);
  });

  it('shows the database connections and the process', async () => {
    const text = await read();
    expect(text).toMatch(/database_pool_connections\{state="waiting"\} 0/);
    expect(text).toMatch(/nodejs_eventloop_lag_p99_seconds \d/);
  });

  it('is not part of the open API', async () => {
    expect((await api.call('get', '/metrics')).status).toBe(404);
  });
});
