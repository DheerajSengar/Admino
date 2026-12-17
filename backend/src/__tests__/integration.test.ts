import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { PrismaClient } from '@prisma/client';
import { seedRbacCatalog } from '../config/seedRbac.js';
import { createApp } from '../app.js';
import { hashPassword } from '../utils/password.js';

const TEST_SECRET = 'integration-test-jwt-secret-32-plus-chars';
const RUN_ID = randomUUID().slice(0, 8);
const SUPER_EMAIL = `it-super-${RUN_ID}@adminflow.test`;
const MOD_EMAIL = `it-mod-${RUN_ID}@adminflow.test`;
const USER_EMAIL = `it-user-${RUN_ID}@adminflow.test`;

const prisma = new PrismaClient();
let server: Server;
let baseUrl: string;
let superAdminId = '';

before(async () => {
  await seedRbacCatalog(prisma);

  const superRole = await prisma.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
  const createdSuper = await prisma.admin.create({
    data: {
      email: SUPER_EMAIL,
      fullName: 'Integration Super Admin',
      passwordHash: await hashPassword('IntegrationPass123!'),
      status: 'ACTIVE',
      adminRoles: {
        create: { roleId: superRole.id },
      },
    },
  });
  superAdminId = createdSuper.id;

  const app = createApp({ prisma, jwtAccessSecret: TEST_SECRET });
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await prisma.auditLog.deleteMany({
    where: {
      OR: [{ actorAdminId: superAdminId }, { metadata: { path: ['email'], equals: USER_EMAIL } }],
    },
  });
  await prisma.user.deleteMany({ where: { email: USER_EMAIL } });
  await prisma.admin.deleteMany({ where: { email: { in: [SUPER_EMAIL, MOD_EMAIL] } } });
  await prisma.$disconnect();
});

describe('AdminFlow Full PostgreSQL + Express Integration', () => {
  it('verifies end-to-end Auth, RBAC, Users lifecycle, Dashboard, Admins, Roles, Notifications, AuditLogs, and Profile', async () => {
    // 1. Login as Super Admin
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: SUPER_EMAIL, password: 'IntegrationPass123!' }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = (await loginRes.json()) as {
      data: { accessToken: string; refreshToken: string };
    };
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${loginBody.data.accessToken}`,
    };

    // 2. Invite + Setup Moderator
    const inviteRes = await fetch(`${baseUrl}/api/v1/auth/invite`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        email: MOD_EMAIL,
        fullName: 'Integration Moderator',
        roles: ['MODERATOR'],
      }),
    });
    assert.equal(inviteRes.status, 201);
    const inviteBody = (await inviteRes.json()) as {
      data: { adminId: string; setupToken: string };
    };

    const setupRes = await fetch(`${baseUrl}/api/v1/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: inviteBody.data.setupToken, password: 'ModPassword123!' }),
    });
    assert.equal(setupRes.status, 200);

    // 3. Create User + Edit + Suspend + Block + Activate + SoftDelete + Restore
    const createUserRes = await fetch(`${baseUrl}/api/v1/users`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        email: USER_EMAIL,
        fullName: 'Managed User',
        externalUserId: `ext-${RUN_ID}`,
      }),
    });
    assert.equal(createUserRes.status, 201);
    const createdUser = (await createUserRes.json()) as { data: { id: string; status: string } };
    const userId = createdUser.data.id;

    const patchUserRes = await fetch(`${baseUrl}/api/v1/users/${userId}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ fullName: 'Managed User Updated' }),
    });
    assert.equal(patchUserRes.status, 200);

    const suspendRes = await fetch(`${baseUrl}/api/v1/users/${userId}/suspend`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ reason: 'Policy review' }),
    });
    assert.equal(suspendRes.status, 200);

    const blockRes = await fetch(`${baseUrl}/api/v1/users/${userId}/block`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ reason: 'Abuse detected' }),
    });
    assert.equal(blockRes.status, 200);

    const activateRes = await fetch(`${baseUrl}/api/v1/users/${userId}/activate`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ reason: 'Cleared' }),
    });
    assert.equal(activateRes.status, 200);

    const deleteRes = await fetch(`${baseUrl}/api/v1/users/${userId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(deleteRes.status, 200);

    const restoreRes = await fetch(`${baseUrl}/api/v1/users/${userId}/restore`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ reason: 'Restored by Super Admin' }),
    });
    assert.equal(restoreRes.status, 200);

    // 4. Notifications dispatch + read
    const notifCreateRes = await fetch(`${baseUrl}/api/v1/notifications`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        recipientIds: [userId],
        title: 'Account Restored',
        body: 'Your account has been restored.',
        category: 'SYSTEM',
      }),
    });
    assert.equal(notifCreateRes.status, 201);

    const notifListRes = await fetch(`${baseUrl}/api/v1/notifications?recipientId=${userId}`, {
      headers: authHeaders,
    });
    assert.equal(notifListRes.status, 200);
    const notifListBody = (await notifListRes.json()) as { data: Array<{ id: string }> };
    assert.equal(notifListBody.data.length, 1);

    const notifReadRes = await fetch(
      `${baseUrl}/api/v1/notifications/${notifListBody.data[0].id}/read`,
      { method: 'PATCH', headers: authHeaders },
    );
    assert.equal(notifReadRes.status, 200);

    // 5. Dashboard stats & Audit logs
    const statsRes = await fetch(`${baseUrl}/api/v1/dashboard/stats`, { headers: authHeaders });
    assert.equal(statsRes.status, 200);
    const statsBody = (await statsRes.json()) as { data: { totalUsers: number } };
    assert.ok(statsBody.data.totalUsers >= 1);

    const auditRes = await fetch(`${baseUrl}/api/v1/audit-logs?actorAdminId=${superAdminId}`, {
      headers: authHeaders,
    });
    assert.equal(auditRes.status, 200);
    const auditBody = (await auditRes.json()) as { data: Array<{ action: string }> };
    assert.ok(auditBody.data.some((a) => a.action === 'USER_CREATED'));
    assert.ok(auditBody.data.some((a) => a.action === 'USER_RESTORED'));

    // 6. Admins & Roles + RBAC check (Moderator blocked from /admins)
    const modLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: MOD_EMAIL, password: 'ModPassword123!' }),
    });
    const modTokens = (await modLoginRes.json()) as { data: { accessToken: string } };
    const modAdminsRes = await fetch(`${baseUrl}/api/v1/admins`, {
      headers: { Authorization: `Bearer ${modTokens.data.accessToken}` },
    });
    assert.equal(modAdminsRes.status, 403);

    const rolesRes = await fetch(`${baseUrl}/api/v1/roles`, { headers: authHeaders });
    assert.equal(rolesRes.status, 200);

    // 7. Profile read & update
    const profileRes = await fetch(`${baseUrl}/api/v1/profile`, { headers: authHeaders });
    assert.equal(profileRes.status, 200);
    const profilePatchRes = await fetch(`${baseUrl}/api/v1/profile`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ fullName: 'Integration Super Admin Updated' }),
    });
    assert.equal(profilePatchRes.status, 200);
  });
});
