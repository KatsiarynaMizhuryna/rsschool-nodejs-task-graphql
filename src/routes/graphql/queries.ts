import {
  GraphQLObjectType,
  GraphQLNonNull,
  GraphQLList,
  GraphQLResolveInfo,
} from 'graphql';
import { PrismaClient, User, Post, Profile, SubscribersOnAuthors } from '@prisma/client';
import { UUIDType } from './types/uuid.js';
import { MemberTypeIdEnum } from './enums.js';
import {
  UserType,
  PostType,
  ProfileType,
  MemberTypeType,
} from './types/graphql-types.js';
import { GqlContext } from './context.js';
import { createLoaders } from './loaders.js';
import { selectionHasField } from './utils.js';

type UserWithRelations = User & {
  profile?: Profile | null;
  posts?: Post[];
  userSubscribedTo?: (SubscribersOnAuthors | User)[];
  subscribedToUser?: (SubscribersOnAuthors | User)[];
};

export const createRootQueryType = (prisma: PrismaClient) =>
  new GraphQLObjectType({
    name: 'RootQueryType',
    fields: {
      memberTypes: {
        type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(MemberTypeType))),
        resolve: async () => prisma.memberType.findMany(),
      },
      memberType: {
        type: MemberTypeType,
        args: { id: { type: new GraphQLNonNull(MemberTypeIdEnum) } },
        resolve: async (_root, args: { id: string }) =>
          prisma.memberType.findUnique({ where: { id: args.id } }),
      },
      users: {
        type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(UserType))),
        resolve: async (
          _root: unknown,
          _args: Record<string, never>,
          ctx: GqlContext,
          info: GraphQLResolveInfo,
        ): Promise<UserWithRelations[]> => {
          const wantProfile = selectionHasField(info, 'profile');
          const wantPosts = selectionHasField(info, 'posts');
          const wantUserSubscribedTo = selectionHasField(info, 'userSubscribedTo');
          const wantSubscribedToUser = selectionHasField(info, 'subscribedToUser');

          const include: {
            profile?: { include: { memberType: boolean } };
            userSubscribedTo?: boolean;
            subscribedToUser?: boolean;
          } = {};

          if (wantProfile) include.profile = { include: { memberType: true } };
          if (wantUserSubscribedTo) include.userSubscribedTo = true;
          if (wantSubscribedToUser) include.subscribedToUser = true;

          const users = (await prisma.user.findMany({ include })) as UserWithRelations[];

          if (!ctx.loaders) {
            ctx.loaders = createLoaders(prisma);
          }
          const { loaders } = ctx;

          if (wantPosts) {
            const allPosts = await prisma.post.findMany({
              where: {
                authorId: { in: users.map((u) => u.id) },
              },
            });

            const postsByAuthorId = new Map<string, Post[]>();
            for (const post of allPosts) {
              if (!postsByAuthorId.has(post.authorId)) {
                postsByAuthorId.set(post.authorId, []);
              }
              postsByAuthorId.get(post.authorId)!.push(post);
            }

            for (const u of users) {
              u.posts = postsByAuthorId.get(u.id) || [];
            }
          }

          const usersMap = new Map<string, UserWithRelations>();
          for (const u of users) {
            usersMap.set(u.id, u);
          }

          for (const u of users) {
            loaders.userById.prime(u.id, u);

            if (u.posts !== undefined) {
              loaders.postsByAuthorId.prime(u.id, u.posts);
            }
            if (u.profile !== undefined) {
              loaders.profileByUserId.prime(u.id, u.profile);
            }

            if (wantUserSubscribedTo && u.userSubscribedTo) {
              const relations = u.userSubscribedTo as SubscribersOnAuthors[];
              const authors = relations
                .map((rel) => usersMap.get(rel.authorId))
                .filter((author): author is UserWithRelations => author !== undefined);
              loaders.authorsBySubscriberId.prime(u.id, authors);
              u.userSubscribedTo = authors;
            }

            if (wantSubscribedToUser && u.subscribedToUser) {
              const relations = u.subscribedToUser as SubscribersOnAuthors[];
              const subscribers = relations
                .map((rel) => usersMap.get(rel.subscriberId))
                .filter((sub): sub is UserWithRelations => sub !== undefined);
              loaders.subscribersByAuthorId.prime(u.id, subscribers);
              u.subscribedToUser = subscribers;
            }
          }

          return users;
        },
      },

      user: {
        type: UserType,
        args: { id: { type: new GraphQLNonNull(UUIDType) } },
        resolve: async (_root, args: { id: string }, ctx: GqlContext) => {
          if (!ctx.loaders) ctx.loaders = createLoaders(prisma);
          return ctx.loaders.userById.load(args.id);
        },
      },
      posts: {
        type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(PostType))),
        resolve: async () => prisma.post.findMany(),
      },
      post: {
        type: PostType,
        args: { id: { type: new GraphQLNonNull(UUIDType) } },
        resolve: async (_root, args: { id: string }) =>
          prisma.post.findUnique({ where: { id: args.id } }),
      },
      profiles: {
        type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(ProfileType))),
        resolve: async () => prisma.profile.findMany(),
      },
      profile: {
        type: ProfileType,
        args: { id: { type: new GraphQLNonNull(UUIDType) } },
        resolve: async (_root, args: { id: string }) =>
          prisma.profile.findUnique({ where: { id: args.id } }),
      },
    },
  });
