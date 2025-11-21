import { PrismaClient, User, Post, Profile, MemberType } from '@prisma/client';
import DataLoader from 'dataloader';

export type Loaders = {
  userById: DataLoader<string, User | null>;
  postsByAuthorId: DataLoader<string, Post[]>;
  profileByUserId: DataLoader<string, Profile | null>;
  memberTypeById: DataLoader<string, MemberType | null>;
  authorsBySubscriberId: DataLoader<string, User[]>;
  subscribersByAuthorId: DataLoader<string, User[]>;
};

export type GqlContext = {
  prisma: PrismaClient;
  loaders: Loaders;
};
