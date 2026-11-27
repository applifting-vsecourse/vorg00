import { Inject, Injectable, NotFoundException } from '@nestjs/common';

export type LikeState = { likeCount: number; likedByMe: boolean };

export const LIKES_STORE = Symbol('LIKES_STORE');

export interface LikesStore {
  findQuack(quackId: string): Promise<{ id: string; userId: string } | null>;
  add(quackId: string, userId: string): Promise<void>;
  remove(quackId: string, userId: string): Promise<void>;
  getState(quackId: string, userId: string): Promise<LikeState>;
}

@Injectable()
export class LikesService {
  constructor(@Inject(LIKES_STORE) readonly store: LikesStore) {}

  async like(userId: string, quackId: string): Promise<LikeState> {
    const quack = await this.store.findQuack(quackId);
    if (!quack) {
      throw new NotFoundException('Quack is no longer available');
    }
    await this.store.add(quackId, userId);
    return this.store.getState(quackId, userId);
  }

  async unlike(userId: string, quackId: string): Promise<LikeState> {
    await this.store.remove(quackId, userId);
    return this.store.getState(quackId, userId);
  }
}
