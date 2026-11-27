import { PrismaService } from '@/core/prisma/prisma.service';
import { Prisma } from '@/generated/prisma/client';
import { LikesStore, LikeState } from '@/modules/quack/services/likes.service';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class LikeRepository implements LikesStore {
  constructor(private readonly prisma: PrismaService) {}

  async findQuack(
    quackId: string,
  ): Promise<{ id: string; userId: string } | null> {
    const quack = await this.prisma.quack.findUnique({
      where: { id: quackId, deletedAt: null },
      select: { id: true, userId: true },
    });
    return quack?.userId ? { id: quack.id, userId: quack.userId } : null;
  }

  async add(quackId: string, userId: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        // Match account cleanup's user -> quack lock order. The quack lock is
        // shared with deletion, so validation and insertion are one operation.
        const users = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM "user" WHERE id = ${userId} FOR KEY SHARE`;
        if (!users.length)
          throw new NotFoundException('Account no longer available');
        const targets = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM quack WHERE id = ${quackId} AND "deletedAt" IS NULL FOR UPDATE`;
        if (!targets.length)
          throw new NotFoundException('Quack is no longer available');
        await tx.like.createMany({
          data: [{ quackId, userId }],
          skipDuplicates: true,
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new NotFoundException('Quack is no longer available');
      }
      throw error;
    }
  }

  async remove(quackId: string, userId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR KEY SHARE`;
      await tx.$queryRaw`SELECT id FROM quack WHERE id = ${quackId} FOR UPDATE`;
      await tx.like.deleteMany({ where: { quackId, userId } });
    });
  }

  async getState(quackId: string, userId: string): Promise<LikeState> {
    return this.prisma.$transaction(
      async (tx) => {
        const likeCount = await tx.like.count({ where: { quackId } });
        const ownLike = await tx.like.findUnique({
          where: { quackId_userId: { quackId, userId } },
          select: { userId: true },
        });
        return { likeCount, likedByMe: ownLike !== null };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  }
}
