import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';

function createMockPool(initialTodos = []) {
  let nextId = initialTodos.length + 1;
  const rows = initialTodos.map((t) => ({ ...t }));

  return {
    async query(sql) {
      if (sql.includes('SELECT 1')) {
        return [[{ 1: 1 }]];
      }
      if (sql.includes('FROM todos')) {
        return [[...rows].reverse()];
      }
      throw new Error(`Unexpected query: ${sql}`);
    },
    async execute(sql, params = []) {
      if (sql.startsWith('INSERT INTO todos')) {
        const [title, completed] = params;
        const item = {
          id: nextId++,
          title,
          completed: completed ? 1 : 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        rows.push(item);
        return [{ insertId: item.id }];
      }
      if (sql.startsWith('SELECT id, title, completed')) {
        const [id] = params;
        return [rows.filter((r) => r.id === id)];
      }
      if (sql.startsWith('UPDATE todos SET')) {
        const id = params[params.length - 1];
        const target = rows.find((r) => r.id === id);
        if (!target) return [{ affectedRows: 0 }];

        let idx = 0;
        if (sql.includes('title = ?')) {
          target.title = params[idx++];
        }
        if (sql.includes('completed = ?')) {
          target.completed = params[idx++] ? 1 : 0;
        }
        return [{ affectedRows: 1 }];
      }
      if (sql.startsWith('DELETE FROM todos')) {
        const [id] = params;
        const index = rows.findIndex((r) => r.id === id);
        if (index === -1) return [{ affectedRows: 0 }];
        rows.splice(index, 1);
        return [{ affectedRows: 1 }];
      }
      throw new Error(`Unexpected execute: ${sql}`);
    },
  };
}

async function withServer(pool, fn) {
  const app = createApp(pool);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('GET /api/health returns database connected status', async () => {
  await withServer(createMockPool(), async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { status: 'ok', database: 'connected' });
  });
});

test('CRUD lifecycle for /api/todos', async () => {
  await withServer(createMockPool(), async (baseUrl) => {
    // Create
    const createRes = await fetch(`${baseUrl}/api/todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Learn Docker' }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.title, 'Learn Docker');
    assert.equal(created.completed, false);

    // List
    const listRes = await fetch(`${baseUrl}/api/todos`);
    assert.equal(listRes.status, 200);
    const todos = await listRes.json();
    assert.equal(todos.length, 1);

    // Toggle completion
    const patchRes = await fetch(`${baseUrl}/api/todos/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed: true }),
    });
    assert.equal(patchRes.status, 200);
    const updated = await patchRes.json();
    assert.equal(updated.completed, true);

    // Delete
    const deleteRes = await fetch(`${baseUrl}/api/todos/${created.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleteRes.status, 204);
  });
});

test('POST /api/todos rejects blank titles', async () => {
  await withServer(createMockPool(), async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '   ' }),
    });
    assert.equal(res.status, 400);
  });
});

