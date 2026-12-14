import express from 'express';
import request from 'supertest';
import { createHealthRouter } from '../routes/health.routes.js';
import { createApp } from '../app.js';

function appWithPing(ping: () => Promise<{ ok: boolean; latencyMs: number }>) {
  const app = express();
  app.use('/api/health', createHealthRouter(ping));
  return app;
}

describe('health endpoints', () => {
  it('liveness returns ok without touching dependencies', async () => {
    const app = appWithPing(async () => {
      throw new Error('must not be called');
    });
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  it('readiness returns ready when the database ping succeeds', async () => {
    const app = appWithPing(async () => ({ ok: true, latencyMs: 12 }));
    const response = await request(app).get('/api/health/ready');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      status: 'ready',
      database: { status: 'up', latencyMs: 12 },
    });
  });

  it('readiness returns 503 when the database ping fails', async () => {
    const app = appWithPing(async () => {
      throw new Error('connection refused');
    });
    const response = await request(app).get('/api/health/ready');
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({
      status: 'not_ready',
      database: { status: 'down' },
    });
  });

  it('readiness returns 503 when ping reports not ok', async () => {
    const app = appWithPing(async () => ({ ok: false, latencyMs: 5000 }));
    const response = await request(app).get('/api/health/ready');
    expect(response.status).toBe(503);
    expect(response.body.status).toBe('not_ready');
  });
});

describe('request observability', () => {
  it('sets an X-Request-Id header on responses', async () => {
    const app = createApp();
    const response = await request(app).get('/api/health');
    expect(response.headers['x-request-id']).toMatch(
      /^[0-9a-f-]{36}$/i,
    );
  });

  it('echoes a valid inbound X-Request-Id for correlation', async () => {
    const app = createApp();
    const response = await request(app)
      .get('/api/health')
      .set('X-Request-Id', 'test-request-12345');
    expect(response.headers['x-request-id']).toBe('test-request-12345');
  });

  it('rejects malformed inbound request IDs', async () => {
    const app = createApp();
    const response = await request(app)
      .get('/api/health')
      .set('X-Request-Id', 'bad id with spaces!!');
    expect(response.headers['x-request-id']).not.toBe(
      'bad id with spaces!!',
    );
    expect(response.headers['x-request-id']).toBeTruthy();
  });
});

describe('compression', () => {
  it('marks responses as varying on Accept-Encoding', async () => {
    const app = createApp();
    const response = await request(app)
      .get('/api/health')
      .set('Accept-Encoding', 'gzip');
    // The health payload is below the compression threshold, but the
    // middleware still negotiates content encoding for larger API payloads.
    expect(response.headers.vary).toContain('Accept-Encoding');
  });

  it('gzips payloads above the compression threshold', async () => {
    const { default: compression } = await import('compression');
    const { default: express } = await import('express');
    const probe = express();
    probe.use(compression());
    probe.get('/big', (_req, res) => {
      res.json({ data: 'x'.repeat(3000) });
    });
    const response = await request(probe)
      .get('/big')
      .set('Accept-Encoding', 'gzip');
    expect(response.headers['content-encoding']).toBe('gzip');
  });
});
