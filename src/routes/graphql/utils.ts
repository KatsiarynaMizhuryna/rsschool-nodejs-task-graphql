import { GraphQLResolveInfo } from 'graphql';
import { parseResolveInfo, ResolveTree } from 'graphql-parse-resolve-info';

export function selectionHasField(info: GraphQLResolveInfo, fieldName: string): boolean {
  try {
    const parsed = parseResolveInfo(info) as ResolveTree | null;
    if (!parsed) return false;

    const walk = (node: ResolveTree): boolean => {
      if (node.name === fieldName) return true;
      const nodeFields = node.fieldsByTypeName;
      if (!nodeFields) return false;
      for (const typeName of Object.keys(nodeFields)) {
        const fields = nodeFields[typeName];
        for (const key of Object.keys(fields)) {
          if (walk(fields[key])) return true;
        }
      }
      return false;
    };

    return walk(parsed);
  } catch {
    return false;
  }
}
