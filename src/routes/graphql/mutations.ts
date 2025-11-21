import { GraphQLObjectType, GraphQLNonNull, GraphQLString } from 'graphql';
import { PrismaClient } from '@prisma/client';
import { UUIDType } from './types/uuid.js';
import { UserType, PostType, ProfileType } from './types/graphql-types.js';
import {
  CreateUserInput,
  ChangeUserInput,
  CreatePostInput,
  ChangePostInput,
  CreateProfileInput,
  ChangeProfileInput,
} from './inputs.js';

export const createMutations = (prisma: PrismaClient) =>
  new GraphQLObjectType({
    name: 'Mutations',
    fields: {
      createUser: {
        type: new GraphQLNonNull(UserType),
        args: { dto: { type: new GraphQLNonNull(CreateUserInput) } },
        resolve: async (_root, args: { dto: { name: string; balance: number } }) =>
          prisma.user.create({ data: args.dto }),
      },
      changeUser: {
        type: new GraphQLNonNull(UserType),
        args: {
          id: { type: new GraphQLNonNull(UUIDType) },
          dto: { type: new GraphQLNonNull(ChangeUserInput) },
        },
        resolve: async (
          _root,
          args: { id: string; dto: { name?: string; balance?: number } },
        ) => {
          const data: Record<string, unknown> = {};
          if (args.dto.name !== undefined) data.name = args.dto.name;
          if (args.dto.balance !== undefined) data.balance = args.dto.balance;
          return prisma.user.update({ where: { id: args.id }, data });
        },
      },
      deleteUser: {
        type: new GraphQLNonNull(GraphQLString),
        args: { id: { type: new GraphQLNonNull(UUIDType) } },
        resolve: async (_root, args: { id: string }) => {
          await prisma.user.delete({ where: { id: args.id } });
          return 'OK';
        },
      },
      createPost: {
        type: new GraphQLNonNull(PostType),
        args: { dto: { type: new GraphQLNonNull(CreatePostInput) } },
        resolve: async (
          _root,
          args: { dto: { title: string; content: string; authorId: string } },
        ) =>
          prisma.post.create({
            data: {
              title: args.dto.title,
              content: args.dto.content,
              author: { connect: { id: args.dto.authorId } },
            },
          }),
      },
      changePost: {
        type: new GraphQLNonNull(PostType),
        args: {
          id: { type: new GraphQLNonNull(UUIDType) },
          dto: { type: new GraphQLNonNull(ChangePostInput) },
        },
        resolve: async (
          _root,
          args: { id: string; dto: { title?: string; content?: string } },
        ) => {
          const data: Record<string, unknown> = {};
          if (args.dto.title !== undefined) data.title = args.dto.title;
          if (args.dto.content !== undefined) data.content = args.dto.content;
          return prisma.post.update({ where: { id: args.id }, data });
        },
      },
      deletePost: {
        type: new GraphQLNonNull(GraphQLString),
        args: { id: { type: new GraphQLNonNull(UUIDType) } },
        resolve: async (_root, args: { id: string }) => {
          await prisma.post.delete({ where: { id: args.id } });
          return 'OK';
        },
      },
      createProfile: {
        type: new GraphQLNonNull(ProfileType),
        args: { dto: { type: new GraphQLNonNull(CreateProfileInput) } },
        resolve: async (
          _root,
          args: {
            dto: {
              isMale: boolean;
              yearOfBirth: number;
              userId: string;
              memberTypeId: string;
            };
          },
        ) =>
          prisma.profile.create({
            data: {
              isMale: args.dto.isMale,
              yearOfBirth: args.dto.yearOfBirth,
              user: { connect: { id: args.dto.userId } },
              memberType: { connect: { id: args.dto.memberTypeId } },
            },
          }),
      },
      changeProfile: {
        type: new GraphQLNonNull(ProfileType),
        args: {
          id: { type: new GraphQLNonNull(UUIDType) },
          dto: { type: new GraphQLNonNull(ChangeProfileInput) },
        },
        resolve: async (
          _root,
          args: {
            id: string;
            dto: { isMale?: boolean; yearOfBirth?: number; memberTypeId?: string };
          },
        ) => {
          const data: Record<string, unknown> = {};
          if (args.dto.isMale !== undefined) data.isMale = args.dto.isMale;
          if (args.dto.yearOfBirth !== undefined) data.yearOfBirth = args.dto.yearOfBirth;
          if (args.dto.memberTypeId !== undefined)
            data.memberType = { connect: { id: args.dto.memberTypeId } };
          return prisma.profile.update({ where: { id: args.id }, data });
        },
      },
      deleteProfile: {
        type: new GraphQLNonNull(GraphQLString),
        args: { id: { type: new GraphQLNonNull(UUIDType) } },
        resolve: async (_root, args: { id: string }) => {
          await prisma.profile.delete({ where: { id: args.id } });
          return 'OK';
        },
      },
      subscribeTo: {
        type: new GraphQLNonNull(GraphQLString),
        args: {
          userId: { type: new GraphQLNonNull(UUIDType) },
          authorId: { type: new GraphQLNonNull(UUIDType) },
        },
        resolve: async (_root, args: { userId: string; authorId: string }) => {
          await prisma.subscribersOnAuthors.create({
            data: {
              subscriber: { connect: { id: args.userId } },
              author: { connect: { id: args.authorId } },
            },
          });
          return 'OK';
        },
      },
      unsubscribeFrom: {
        type: new GraphQLNonNull(GraphQLString),
        args: {
          userId: { type: new GraphQLNonNull(UUIDType) },
          authorId: { type: new GraphQLNonNull(UUIDType) },
        },
        resolve: async (_root, args: { userId: string; authorId: string }) => {
          await prisma.subscribersOnAuthors.delete({
            where: {
              subscriberId_authorId: {
                subscriberId: args.userId,
                authorId: args.authorId,
              },
            },
          });
          return 'OK';
        },
      },
    },
  });
