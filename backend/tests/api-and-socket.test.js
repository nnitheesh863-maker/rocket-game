import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { io as ioc } from 'socket.io-client';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { createSocketServer } from '../src/sockets/socket-manager.js';

let mongod;
let app;
let server;
let io;
let baseUrl;

before(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDatabase(mongod.getUri());
  app = createApp();
  server = http.createServer(app);
  io = createSocketServer(server);
  app.set('io', io);

  await new Promise((resolve) => {
    server.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  io?.close();
  await new Promise((resolve) => server?.close(resolve));
  await disconnectDatabase();
  await mongod?.stop();
});

describe('Rocket Engineer G0184 Backend API + MongoDB + Socket.IO', () => {
  let token = '';
  let rocketId = '';

  it('returns healthy status on GET /api/health', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('registers a new engineer with guest migration and rejects duplicate email', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      username: 'KestrelOne',
      email: 'kestrel@g0184.space',
      password: 'Password123!',
      guestMigration: { credits: 1800, unlockedMission: 1, completedMissions: [] }
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.body.data.token);
    assert.equal(reg.body.data.progress.credits, 1800);
    token = reg.body.data.token;

    const dup = await request(app).post('/api/auth/register').send({
      username: 'KestrelTwo',
      email: 'kestrel@g0184.space',
      password: 'Password123!'
    });
    assert.equal(dup.status, 409);
  });

  it('authenticates login and rejects invalid password', async () => {
    const bad = await request(app).post('/api/auth/login').send({
      email: 'kestrel@g0184.space',
      password: 'wrong'
    });
    assert.equal(bad.status, 401);

    const good = await request(app).post('/api/auth/login').send({
      email: 'kestrel@g0184.space',
      password: 'Password123!'
    });
    assert.equal(good.status, 200);
    assert.ok(good.body.data.token);
  });

  it('creates, lists, updates, and deletes rocket configurations', async () => {
    const created = await request(app)
      .post('/api/rockets')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Ares-Test-1',
        components: { mainEngine: { id: 'eng-kestrel' } },
        fuelCapacity: 3800,
        calculatedSpecs: { totalDeltaV: 1100 }
      });
    assert.equal(created.status, 201);
    rocketId = created.body.data._id;

    const list = await request(app).get('/api/rockets').set('Authorization', `Bearer ${token}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.data.length, 1);

    const updated = await request(app)
      .put(`/api/rockets/${rocketId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Ares-Test-1B',
        components: { mainEngine: { id: 'eng-meridian' } }
      });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.name, 'Ares-Test-1B');

    const del = await request(app)
      .delete(`/api/rockets/${rocketId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(del.status, 200);
  });

  it('validates mission completion server-side, broadcasts Socket.IO leaderboard update, and purchases upgrades', async () => {
    const socket = ioc(baseUrl, { auth: { token }, transports: ['websocket'] });
    await new Promise((resolve) => socket.on('connect', resolve));

    const leaderboardPromise = new Promise((resolve) => {
      socket.on('leaderboard:update', (rows) => resolve(rows));
    });

    const forged = await request(app)
      .post('/api/missions/complete')
      .set('Authorization', `Bearer ${token}`)
      .send({
        missionId: 1,
        telemetrySummary: {
          maxAltitude: 200,
          maxSpeed: 50,
          remainingFuelPct: 90,
          integrityPct: 100,
          durationSec: 20,
          success: true
        }
      });
    assert.equal(forged.status, 400);

    const ok = await request(app)
      .post('/api/missions/complete')
      .set('Authorization', `Bearer ${token}`)
      .send({
        missionId: 1,
        telemetrySummary: {
          maxAltitude: 5400,
          maxSpeed: 360,
          remainingFuelPct: 35,
          integrityPct: 100,
          durationSec: 45,
          success: true
        }
      });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.progress.unlockedMission, 2);
    assert.ok(ok.body.data.progress.credits > 1800);

    const broadcasted = await leaderboardPromise;
    assert.equal(Array.isArray(broadcasted), true);
    assert.equal(broadcasted[0].username, 'KestrelOne');
    socket.disconnect();

    const upg = await request(app)
      .post('/api/upgrades/purchase')
      .set('Authorization', `Bearer ${token}`)
      .send({ upgradeId: 'engine_efficiency' });
    assert.equal(upg.status, 200);
    assert.equal(upg.body.data.newLevel, 1);

    const hist = await request(app).get('/api/history').set('Authorization', `Bearer ${token}`);
    assert.equal(hist.status, 200);
    assert.equal(hist.body.data.length, 1);
  });
});
