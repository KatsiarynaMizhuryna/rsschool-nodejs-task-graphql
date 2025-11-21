import {
  parse,
  validate,
  execute,
  DocumentNode,
  ValidationRule,
  ExecutionResult,
  GraphQLError,
} from 'graphql';
import depthLimit from 'graphql-depth-limit';
import { GraphQLSchema } from 'graphql';
import { PrismaClient } from '@prisma/client';
import { GqlContext } from './context.js';
import { createLoaders } from './loaders.js';

export type GqlInput = {
  query: string;
  variables?: Record<string, unknown>;
};

export const executeGraphQL = async (
  schema: GraphQLSchema,
  prisma: PrismaClient,
  input: GqlInput,
): Promise<ExecutionResult> => {
  let documentAST: DocumentNode;
  try {
    documentAST = parse(input.query);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { errors: [new GraphQLError(message)] };
  }

  const maxDepthRule = depthLimit(5) as unknown as ValidationRule;
  const validationErrors = validate(schema, documentAST, [maxDepthRule]);

  if (validationErrors.length > 0) {
    return { errors: validationErrors };
  }

  const context: GqlContext = {
    prisma,
    loaders: createLoaders(prisma),
  };

  return execute({
    schema,
    document: documentAST,
    variableValues: input.variables,
    contextValue: context,
  });
};
