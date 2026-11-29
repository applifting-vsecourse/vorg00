import { strict as assert } from 'node:assert';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import { PrismaService } from '@/core/prisma/prisma.service';
import { createApp } from '@/create-app';
import { QuackRepository } from '@/modules/quack/repositories/quack.repository';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

void describe('Likes with retained deletion placeholders', () => {
  let app: INestApplication;
  let db: PrismaService;
  let alice: ReturnType<typeof request.agent>;
  let bob: ReturnType<typeof request.agent>;
  let aliceId: string;

  before(async () => {
    assert.equal(new URL(process.env.DATABASE_URL!).pathname, '/quacker_test');
    app = await createApp();
    await app.init();
    db = app.get(PrismaService);
  });
  async function clean(): Promise<void> {
    const tables = await db.$queryRaw<{ tablename: string }[]>`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    const names = tables.map(
      ({ tablename }) => `"public"."${tablename.replace(/"/g, '""')}"`,
    );
    await db.$executeRawUnsafe(
      `TRUNCATE TABLE ${names.join(', ')} RESTART IDENTITY CASCADE`,
    );
  }
  beforeEach(async () => {
    await clean();
    alice = request.agent(app.getHttpServer());
    bob = request.agent(app.getHttpServer());
    for (const [name, client] of [
      ['alice', alice],
      ['bob', bob],
    ] as const) {
      const result = await client
        .post('/api/auth/sign-up/email')
        .send({
          name,
          username: name,
          email: `${name}@example.com`,
          password: 'lifecycle-password',
        })
        .expect(200);
      if (name === 'alice') aliceId = result.body.user.id;
    }
  });
  afterEach(clean);
  after(async () => {
    await app.close();
  });

  async function post(
    client: typeof alice,
    text: string,
    parentId?: string,
  ): Promise<string> {
    const result = await client
      .post('/api/quacks')
      .send({ text, ...(parentId ? { parentId } : {}) })
      .expect(201);
    return result.body.id;
  }

  void it('I10: deletion removes likes while retaining the target and other authors’ replies', async () => {
    const root = await post(alice, 'Root');
    const reply = await post(bob, 'Surviving reply', root);
    await alice.put(`/api/quacks/${root}/like`).expect(200);
    await bob.put(`/api/quacks/${root}/like`).expect(200);
    await alice.put(`/api/quacks/${reply}/like`).expect(200);
    await alice.delete(`/api/quacks/${root}`).expect(204);
    assert.ok(
      (await db.quack.findUniqueOrThrow({ where: { id: root } })).deletedAt,
    );
    assert.equal(await db.like.count({ where: { quackId: root } }), 0);
    assert.equal(await db.like.count({ where: { quackId: reply } }), 1);
    await bob.put(`/api/quacks/${root}/like`).expect(404);
    const detail = await bob.get(`/api/quacks/${root}`).expect(200);
    assert.equal(detail.body.deleted, true);
    assert.equal(detail.body.likeCount, 0);
    assert.equal(detail.body.likedByMe, false);
    const replies = await alice.get(`/api/quacks/${root}/replies`).expect(200);
    assert.equal(replies.body.items[0].likeCount, 1);
    assert.equal(replies.body.items[0].likedByMe, true);
  });

  void it('I11: concurrent deletion and liking never leave a like on a deleted placeholder', async () => {
    for (let round = 0; round < 5; round++) {
      const id = await post(alice, `Race ${round}`);
      const [liked, deleted] = await Promise.all([
        bob.put(`/api/quacks/${id}/like`),
        alice.delete(`/api/quacks/${id}`),
      ]);
      assert.ok(
        [200, 404].includes(liked.status),
        `unexpected like status ${liked.status}`,
      );
      assert.equal(deleted.status, 204);
      assert.equal(await db.like.count({ where: { quackId: id } }), 0);
      assert.ok(
        (await db.quack.findUniqueOrThrow({ where: { id } })).deletedAt,
      );
    }
  });

  void it('I12: account erasure removes its likes and likes on its quacks but preserves other users’ likes', async () => {
    const owned = await post(alice, 'Alice root');
    const other = await post(bob, 'Bob root');
    await bob.put(`/api/quacks/${owned}/like`).expect(200);
    await alice.put(`/api/quacks/${other}/like`).expect(200);
    await bob.put(`/api/quacks/${other}/like`).expect(200);
    await app.get(QuackRepository).eraseAccount(aliceId);
    assert.equal(await db.like.count({ where: { userId: aliceId } }), 0);
    assert.equal(await db.like.count({ where: { quackId: owned } }), 0);
    assert.equal(await db.like.count({ where: { quackId: other } }), 1);
    await bob.put(`/api/quacks/${owned}/like`).expect(404);
    const detail = await bob.get(`/api/quacks/${other}`).expect(200);
    assert.equal(detail.body.likeCount, 1);
    assert.equal(detail.body.likedByMe, true);
  });
});
