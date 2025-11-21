import {
  GraphQLObjectType,
  GraphQLNonNull,
  GraphQLList,
  GraphQLString,
  GraphQLFloat,
  GraphQLBoolean,
  GraphQLInt,
} from 'graphql';
import { User, Post, Profile, SubscribersOnAuthors, PrismaClient } from '@prisma/client';
import { UUIDType } from './uuid.js';
import { MemberTypeIdEnum } from '../enums.js';
import { Loaders } from '../context.js';

export type GqlContext = {
  prisma: PrismaClient;
  loaders: Loaders;
};

export const MemberTypeType = new GraphQLObjectType({
  name: 'MemberType',
  fields: {
    id: { type: new GraphQLNonNull(MemberTypeIdEnum) },
    discount: { type: new GraphQLNonNull(GraphQLFloat) },
    postsLimitPerMonth: { type: new GraphQLNonNull(GraphQLInt) },
  },
});

export const PostType = new GraphQLObjectType({
  name: 'Post',
  fields: {
    id: { type: new GraphQLNonNull(UUIDType) },
    title: { type: new GraphQLNonNull(GraphQLString) },
    content: { type: new GraphQLNonNull(GraphQLString) },
  },
});

export const ProfileType: GraphQLObjectType = new GraphQLObjectType({
  name: 'Profile',
  fields: () => ({
    id: { type: new GraphQLNonNull(UUIDType) },
    isMale: { type: new GraphQLNonNull(GraphQLBoolean) },
    yearOfBirth: { type: new GraphQLNonNull(GraphQLInt) },
    memberType: {
      type: new GraphQLNonNull(MemberTypeType),
      resolve: async (parent: Profile, _args: unknown, ctx: GqlContext) => {
        return ctx.loaders.memberTypeById.load(parent.memberTypeId);
      },
    },
  }),
});

export const UserType: GraphQLObjectType = new GraphQLObjectType({
  name: 'User',
  fields: () => ({
    id: { type: new GraphQLNonNull(UUIDType) },
    name: { type: new GraphQLNonNull(GraphQLString) },
    balance: { type: new GraphQLNonNull(GraphQLFloat) },
    profile: {
      type: ProfileType,
      resolve: async (
        parent: User & { profile?: Profile | null },
        _args: unknown,
        ctx: GqlContext,
      ) => {
        if (parent.profile !== undefined) return parent.profile ?? null;
        return ctx.loaders.profileByUserId.load(parent.id);
      },
    },
    posts: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(PostType))),
      resolve: async (
        parent: User & { posts?: Post[] },
        _args: unknown,
        ctx: GqlContext,
      ) => {
        if (parent.posts !== undefined) return parent.posts;
        return ctx.loaders.postsByAuthorId.load(parent.id);
      },
    },
    userSubscribedTo: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(UserType))),
      resolve: async (
        parent: User & { userSubscribedTo?: (SubscribersOnAuthors | User)[] },
        _args: unknown,
        ctx: GqlContext,
      ) => {
        if (parent.userSubscribedTo && parent.userSubscribedTo.length > 0) {
          const first = parent.userSubscribedTo[0];

          if ('name' in first) {
            return parent.userSubscribedTo as User[];
          }
        }
        return ctx.loaders.authorsBySubscriberId.load(parent.id);
      },
    },
    subscribedToUser: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(UserType))),
      resolve: async (
        parent: User & { subscribedToUser?: (SubscribersOnAuthors | User)[] },
        _args: unknown,
        ctx: GqlContext,
      ) => {
        if (parent.subscribedToUser && parent.subscribedToUser.length > 0) {
          const first = parent.subscribedToUser[0];

          if ('name' in first) {
            return parent.subscribedToUser as User[];
          }
        }
        return ctx.loaders.subscribersByAuthorId.load(parent.id);
      },
    },
  }),
});
