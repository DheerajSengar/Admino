import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { z } from 'zod';
import { createApp } from '../app.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { requestIdMiddleware } from '../middleware/requestId.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
  getFirebaseConfigSummary,
  getFirebaseServiceAccount,
} from '../services/firebase.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

let server: Server;
let baseUrl: string;

before(async () => {
  const app = createApp({ jwtAccessSecret: 'test-secret-key-at-least-32-characters' });
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const address = server.address();
      if (address && typeof address === 'object') {
        baseUrl = `http://127.0.0.1:${address.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe('AdminFlow Express API Foundation', () => {
  it('GET /api/v1/health returns 200 with requestId and service status', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    const body = (await res.json()) as {
      success: boolean;
      data: { status: string; service: string };
    };

    assert.equal(res.status, 200);
    assert.ok(res.headers.get('x-request-id'));
    assert.equal(body.success, true);
    assert.equal(body.data.status, 'ok');
    assert.equal(body.data.service, 'adminflow-backend');
  });

  it('GET /api/v1/ready returns 200 and reports live database connectivity', async () => {
    const res = await fetch(`${baseUrl}/api/v1/ready`);
    const body = (await res.json()) as {
      success: boolean;
      data: { status: string; checks: { environment: string; database: string } };
    };

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.status, 'ready');
    assert.equal(body.data.checks.environment, 'ok');
    assert.ok(['connected', 'not_configured'].includes(body.data.checks.database));
  });

  it('requires authentication (401 UNAUTHORIZED) on protected module routes', async () => {
    const protectedPaths = [
      '/api/v1/auth/session',
      '/api/v1/dashboard/stats',
      '/api/v1/users',
      '/api/v1/admins',
      '/api/v1/roles',
      '/api/v1/notifications',
      '/api/v1/audit-logs',
      '/api/v1/profile',
    ];

    for (const path of protectedPaths) {
      const res = await fetch(`${baseUrl}${path}`);
      const body = (await res.json()) as {
        success: boolean;
        error: { code: string };
      };

      assert.equal(res.status, 401, `Expected 401 for ${path}`);
      assert.equal(body.success, false);
      assert.equal(body.error.code, 'UNAUTHORIZED');
    }
  });

  it('returns 404 NOT_FOUND for unknown routes', async () => {
    const res = await fetch(`${baseUrl}/api/v1/nonexistent`);
    const body = (await res.json()) as {
      success: boolean;
      error: { code: string };
    };

    assert.equal(res.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'NOT_FOUND');
  });

  it('validates requests with Zod middleware and formats 400 VALIDATION_ERROR', async () => {
    const testApp = express();
    testApp.use(requestIdMiddleware);
    testApp.use(express.json());
    testApp.post(
      '/validate-test',
      validateRequest({
        body: z.object({ email: z.string().email() }),
      }),
      (req, res) => {
        sendSuccess(res, req.body);
      },
    );
    testApp.use(errorHandler);

    const testServer = testApp.listen(0);
    const addr = testServer.address();
    const testUrl = addr && typeof addr === 'object' ? `http://127.0.0.1:${addr.port}` : '';

    try {
      const badRes = await fetch(`${testUrl}/validate-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'not-an-email' }),
      });
      const badBody = (await badRes.json()) as {
        success: boolean;
        error: { code: string; details?: Record<string, string[]> };
      };

      assert.equal(badRes.status, 400);
      assert.equal(badBody.success, false);
      assert.equal(badBody.error.code, 'VALIDATION_ERROR');
      assert.ok(badBody.error.details?.email);

      const goodRes = await fetch(`${testUrl}/validate-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@example.com' }),
      });
      const goodBody = (await goodRes.json()) as {
        success: boolean;
        data: { email: string };
      };

      assert.equal(goodRes.status, 200);
      assert.equal(goodBody.success, true);
      assert.equal(goodBody.data.email, 'admin@example.com');
    } finally {
      await new Promise<void>((resolve) => testServer.close(() => resolve()));
    }
  });

  it('reports Firebase config summary safely when credentials are not configured', () => {
    const summary = getFirebaseConfigSummary();
    assert.equal(summary.configured, false);
    assert.equal(summary.projectId, null);
    assert.equal(summary.hasClientEmail, false);
    assert.equal(summary.hasPrivateKey, false);
    assert.equal(getFirebaseServiceAccount(), null);
  });
});
