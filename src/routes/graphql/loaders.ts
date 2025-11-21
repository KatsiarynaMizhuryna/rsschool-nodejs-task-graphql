import DataLoader from 'dataloader';
import { PrismaClient, User, Post, Profile, MemberType } from '@prisma/client';
import { Loaders } from './context.js';

export const createLoaders = (prisma: PrismaClient): Loaders => {
  const userById = new DataLoader<string, User | null>(async (keys) => {
    const ids = Array.from(keys);
    const users = await prisma.user.findMany({ where: { id: { in: ids } } });
    const map = new Map(users.map((u) => [u.id, u]));
    return ids.map((id) => map.get(id) ?? null);
  });

  const postsByAuthorId = new DataLoader<string, Post[]>(async (authorIds) => {
    const ids = Array.from(authorIds);
    const posts = await prisma.post.findMany({ where: { authorId: { in: ids } } });
    const grouped = new Map<string, Post[]>();
    for (const p of posts) {
      const arr = grouped.get(p.authorId) ?? [];
      arr.push(p);
      grouped.set(p.authorId, arr);
    }
    return ids.map((id) => grouped.get(id) ?? []);
  });

  const profileByUserId = new DataLoader<string, Profile | null>(async (userIds) => {
    const ids = Array.from(userIds);
    const profiles = await prisma.profile.findMany({ where: { userId: { in: ids } } });
    const map = new Map(profiles.map((p) => [p.userId, p]));
    return ids.map((id) => map.get(id) ?? null);
  });

  const memberTypeById = new DataLoader<string, MemberType | null>(async (idsArr) => {
    const ids = Array.from(idsArr);
    const mts = await prisma.memberType.findMany({ where: { id: { in: ids } } });
    const map = new Map(mts.map((m) => [m.id, m]));
    return ids.map((id) => map.get(id) ?? null);
  });

  const authorsBySubscriberId = new DataLoader<string, User[]>(async (subscriberIds) => {
    const ids = Array.from(subscriberIds);
    const rels = await prisma.subscribersOnAuthors.findMany({
      where: { subscriberId: { in: ids } },
      include: { author: true },
    });
    const grouped = new Map<string, User[]>();
    for (const r of rels) {
      const arr = grouped.get(r.subscriberId) ?? [];
      arr.push(r.author);
      grouped.set(r.subscriberId, arr);
    }
    return ids.map((id) => grouped.get(id) ?? []);
  });

  const subscribersByAuthorId = new DataLoader<string, User[]>(async (authorIds) => {
    const ids = Array.from(authorIds);
    const rels = await prisma.subscribersOnAuthors.findMany({
      where: { authorId: { in: ids } },
      include: { subscriber: true },
    });
    const grouped = new Map<string, User[]>();
    for (const r of rels) {
      const arr = grouped.get(r.authorId) ?? [];
      arr.push(r.subscriber);
      grouped.set(r.authorId, arr);
    }
    return ids.map((id) => grouped.get(id) ?? []);
  });

  return {
    userById,
    postsByAuthorId,
    profileByUserId,
    memberTypeById,
    authorsBySubscriberId,
    subscribersByAuthorId,
  };
};
