const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp, loadEnvFile } = require('./index');

const validEnv = {
  VAPID_SUBJECT: 'mailto:test@example.com',
  VAPID_PUBLIC_KEY: 'test-public-key',
  VAPID_PRIVATE_KEY: 'test-private-key',
};

function startServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('loadEnvFile ignores missing .env errors and invokes loader', () => {
  let called = false;
  loadEnvFile(() => {
    called = true;
  });
  assert.equal(called, true);

  assert.doesNotThrow(() => {
    loadEnvFile(() => {
      throw new Error('ENOENT');
    });
  });
});

test('createApp throws when VAPID env vars are missing', () => {
  assert.throws(() => createApp({}), /Missing VAPID configuration/);
});

test('POST /subscribe validates input and deduplicates subscriptions', async () => {
  const pushMock = {
    setVapidDetails: () => {},
    sendNotification: async () => {},
  };

  const app = createApp(validEnv, pushMock);
  const { server, baseUrl } = await startServer(app);

  try {
    const invalidRes = await fetch(`${baseUrl}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(invalidRes.status, 400);

    const sub = { endpoint: 'https://push.example/sub-1' };
    const firstRes = await fetch(`${baseUrl}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub),
    });
    assert.equal(firstRes.status, 201);

    const dupRes = await fetch(`${baseUrl}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sub),
    });
    assert.equal(dupRes.status, 201);
  } finally {
    server.close();
  }
});

test('POST /send-notification validates body, sends push, and handles failures', async () => {
  let shouldFail = false;
  const sentPayloads = [];
  const pushMock = {
    setVapidDetails: () => {},
    sendNotification: async (sub, payload) => {
      if (shouldFail) {
        throw new Error('push failed');
      }
      sentPayloads.push({ sub, payload });
    },
  };

  const app = createApp(validEnv, pushMock);
  const { server, baseUrl } = await startServer(app);

  try {
    await fetch(`${baseUrl}/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: 'https://push.example/sub-2' }),
    });

    const emptyBodyRes = await fetch(`${baseUrl}/send-notification`, {
      method: 'POST',
    });
    assert.equal(emptyBodyRes.status, 400);

    const invalidRes = await fetch(`${baseUrl}/send-notification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Only title' }),
    });
    assert.equal(invalidRes.status, 400);

    const okRes = await fetch(`${baseUrl}/send-notification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Fokus', body: 'Tempo finalizado!' }),
    });
    assert.equal(okRes.status, 200);
    assert.equal(sentPayloads.length, 1);

    shouldFail = true;
    const errRes = await fetch(`${baseUrl}/send-notification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Fokus', body: 'Should fail' }),
    });
    assert.equal(errRes.status, 500);
  } finally {
    server.close();
  }
});
