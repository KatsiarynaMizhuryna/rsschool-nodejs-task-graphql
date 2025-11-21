import { Type } from '@fastify/type-provider-typebox';
import { GraphQLSchema } from 'graphql';
import { PrismaClient } from '@prisma/client';
import {
  UserType,
  PostType,
  ProfileType,
  MemberTypeType,
} from './types/graphql-types.js';
import { createRootQueryType } from './queries.js';
import { createMutations } from './mutations.js';

export const gqlResponseSchema = Type.Partial(
  Type.Object({
    data: Type.Any(),
    errors: Type.Any(),
  }),
);

export const createGqlResponseSchema = {
  body: Type.Object(
    {
      query: Type.String(),
      variables: Type.Optional(Type.Record(Type.String(), Type.Any())),
    },
    {
      additionalProperties: false,
    },
  ),
};

export const createSchema = (prisma: PrismaClient): GraphQLSchema => {
  return new GraphQLSchema({
    query: createRootQueryType(prisma),
    mutation: createMutations(prisma),
    types: [UserType, PostType, ProfileType, MemberTypeType],
  });
};
