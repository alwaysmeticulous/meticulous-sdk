import type { FragmentDefinitionNode } from "graphql";

export interface WalkContext {
  fragments: Map<string, FragmentDefinitionNode>;
  missing: Set<string>;
}
