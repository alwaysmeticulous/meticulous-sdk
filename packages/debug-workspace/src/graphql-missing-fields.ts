import {
  Kind,
  parse,
  type DocumentNode,
  type FragmentDefinitionNode,
  type OperationDefinitionNode,
  type SelectionNode,
  type SelectionSetNode,
} from "graphql";
import type { WalkContext } from "./graphql-missing-fields.types";

const MAX_BODY_PARSE_LENGTH = 10_000_000;
const MAX_LISTED_FIELDS = 4;

/**
 * `missing-fields=Query.user.newField,...`: fields the GraphQL query the app
 * sent selects that the served response's `data` lacks (absent, not null).
 * `getResponseBody` is only called for a GraphQL request with query text, as
 * resolving the served body can be expensive.
 */
export const describeMissingGraphQLFields = (
  requestBody: string | undefined,
  getResponseBody: () => string | undefined,
): string | undefined => {
  const missing = findMissingGraphQLFields(requestBody, getResponseBody);
  if (missing.length === 0) {
    return undefined;
  }
  const shown = missing.slice(0, MAX_LISTED_FIELDS);
  const more = missing.length - shown.length;
  return `missing-fields=${shown.join(",")}${more > 0 ? `,+${more} more` : ""}`;
};

/**
 * Paths (by response key, list indices left out) of selected fields absent
 * from the response. Only reports a field the response must contain whatever
 * the schema: fields under a @include/@skip/@defer (or any other directive),
 * or under a type condition the object's `__typename` doesn't equal, are
 * optional. Requests without a query text (persisted queries) and responses
 * with `errors` or without `data` are not checked.
 */
const findMissingGraphQLFields = (
  requestBody: string | undefined,
  getResponseBody: () => string | undefined,
): string[] => {
  const request = parseJson(requestBody);
  const operations = Array.isArray(request) ? request : [request];
  if (!operations.some(hasQueryText)) {
    return [];
  }
  const response = parseJson(getResponseBody());
  if (!Array.isArray(request)) {
    return findMissingInOperation(request, response);
  }
  if (!Array.isArray(response) || response.length !== request.length) {
    return [];
  }
  return [
    ...new Set(
      request.flatMap((operation, index) =>
        findMissingInOperation(operation, response[index]),
      ),
    ),
  ];
};

const findMissingInOperation = (
  request: unknown,
  response: unknown,
): string[] => {
  if (!hasQueryText(request)) {
    return [];
  }
  if (!isObject(response) || !isObject(response.data)) {
    return [];
  }
  if (Array.isArray(response.errors) && response.errors.length > 0) {
    return [];
  }
  const document = parseQuery(request.query);
  const operation =
    document == null
      ? undefined
      : selectOperation(document, request.operationName);
  if (document == null || operation == null) {
    return [];
  }
  const context: WalkContext = {
    fragments: new Map(
      document.definitions
        .filter(
          (definition): definition is FragmentDefinitionNode =>
            definition.kind === Kind.FRAGMENT_DEFINITION,
        )
        .map((fragment) => [fragment.name.value, fragment]),
    ),
    missing: new Set(),
  };
  const label = rootLabel(operation);
  // The root `data` rarely has a `__typename`: without this default, a
  // root-level fragment on the root type (`... on Query`) would never apply.
  walkSelectionSet(
    operation.selectionSet,
    response.data,
    label,
    true,
    new Set(),
    context,
    label,
  );
  return [...context.missing];
};

/**
 * `required` is whether every field of `selectionSet` must be in `value`;
 * once false (an optional field or fragment), nothing below it is reported.
 * `defaultTypename` stands in for `value`'s missing `__typename`.
 */
const walkSelectionSet = (
  selectionSet: SelectionSetNode,
  value: unknown,
  path: string,
  required: boolean,
  activeFragments: ReadonlySet<string>,
  context: WalkContext,
  defaultTypename?: string,
): void => {
  if (Array.isArray(value)) {
    for (const item of value) {
      walkSelectionSet(
        selectionSet,
        item,
        path,
        required,
        activeFragments,
        context,
      );
    }
    return;
  }
  if (!isObject(value)) {
    return;
  }
  for (const selection of selectionSet.selections) {
    walkSelection(
      selection,
      value,
      path,
      required,
      activeFragments,
      context,
      defaultTypename,
    );
  }
};

const walkSelection = (
  selection: SelectionNode,
  value: Record<string, unknown>,
  path: string,
  required: boolean,
  activeFragments: ReadonlySet<string>,
  context: WalkContext,
  defaultTypename: string | undefined,
): void => {
  const unconditional = required && (selection.directives ?? []).length === 0;
  const typename =
    typeof value.__typename === "string" ? value.__typename : defaultTypename;

  switch (selection.kind) {
    case Kind.FIELD: {
      const key = selection.alias?.value ?? selection.name.value;
      if (!Object.hasOwn(value, key)) {
        if (unconditional) {
          context.missing.add(`${path}.${key}`);
        }
        return;
      }
      if (selection.selectionSet != null) {
        walkSelectionSet(
          selection.selectionSet,
          value[key],
          `${path}.${key}`,
          unconditional,
          activeFragments,
          context,
        );
      }
      return;
    }
    case Kind.INLINE_FRAGMENT: {
      const condition = selection.typeCondition?.name.value;
      walkSelectionSet(
        selection.selectionSet,
        value,
        path,
        unconditional && (condition == null || condition === typename),
        activeFragments,
        context,
        defaultTypename,
      );
      return;
    }
    case Kind.FRAGMENT_SPREAD: {
      const name = selection.name.value;
      const fragment = context.fragments.get(name);
      if (fragment == null || activeFragments.has(name)) {
        return;
      }
      walkSelectionSet(
        fragment.selectionSet,
        value,
        path,
        unconditional && fragment.typeCondition.name.value === typename,
        new Set([...activeFragments, name]),
        context,
        defaultTypename,
      );
      return;
    }
  }
};

const selectOperation = (
  document: DocumentNode,
  operationName: unknown,
): OperationDefinitionNode | undefined => {
  const operations = document.definitions.filter(
    (definition): definition is OperationDefinitionNode =>
      definition.kind === Kind.OPERATION_DEFINITION,
  );
  if (typeof operationName === "string" && operationName !== "") {
    return operations.find(
      (operation) => operation.name?.value === operationName,
    );
  }
  return operations.length === 1 ? operations[0] : undefined;
};

// The root type's default name. A schema may rename it; a root-level fragment
// on the renamed type then just counts as optional.
const rootLabel = (operation: OperationDefinitionNode): string =>
  `${operation.operation.charAt(0).toUpperCase()}${operation.operation.slice(1)}`;

const parseQuery = (query: string): DocumentNode | undefined => {
  try {
    return parse(query, { noLocation: true });
  } catch {
    return undefined;
  }
};

const parseJson = (body: string | undefined): unknown => {
  if (body == null || body === "" || body.length > MAX_BODY_PARSE_LENGTH) {
    return undefined;
  }
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return undefined;
  }
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const hasQueryText = (
  operation: unknown,
): operation is Record<string, unknown> & { query: string } =>
  isObject(operation) && typeof operation.query === "string";
