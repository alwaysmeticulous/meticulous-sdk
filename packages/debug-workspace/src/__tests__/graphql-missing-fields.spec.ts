import { createHash } from "crypto";
import { describe, expect, it } from "vitest";
import { formatPollyReplayDetail } from "../format-polly-replay";

const QUERY = `
  query GetUser($id: ID!, $withPosts: Boolean!) {
    ... on Query { viewer { id } }
    ...RootFields
    user(id: $id) {
      __typename
      newField
      ...UserDetails
      posts @include(if: $withPosts) { id }
      owner { __typename ... on Member { team } ...GuestDetails }
    }
  }
  fragment RootFields on Query { settings }
  fragment UserDetails on User { avatar { url } }
  fragment GuestDetails on Guest { invitedBy }
`;

// Leaves out everything a valid response may omit: `posts` (under a
// directive) and the owner's fields for types other than its own.
const VALID_DATA = {
  viewer: { id: "v" },
  settings: {},
  user: {
    __typename: "User",
    newField: null,
    avatar: { url: null },
    owner: { __typename: "Admin" },
  },
};

// A pollyReplay timeline entry whose served response, as in real timelines,
// is cut short, with the full recording in the session.
const replayLine = (data: unknown, servedOperationName = "GetUser"): string => {
  const fullText = JSON.stringify({ data, padding: "x".repeat(2_000) });
  const remainderHash = createHash("md5")
    .update(fullText.slice(100))
    .digest("hex");
  const served = {
    request: {
      method: "POST",
      url: "https://app.example.com/graphql",
      postData: {
        text: JSON.stringify({ operationName: servedOperationName, query: "" }),
      },
    },
    response: {
      status: 200,
      content: {
        text: `${fullText.slice(0, 100)}... (truncated, remainder has md5 hash '${remainderHash}')`,
      },
    },
  };
  return formatPollyReplayDetail(
    {
      result: "success",
      pollyRequest: {
        request: {
          method: "POST",
          url: "https://replay.example/graphql",
          postData: {
            text: JSON.stringify({
              operationName: "GetUser",
              variables: { id: "1", withPosts: false },
              query: QUERY,
            }),
          },
        },
      },
      matchedRequest: served,
      transformationsApplied: ["id", "drop-body-from-graphql"],
    },
    () => ({
      number: 1,
      entry: { ...served, response: { content: { text: fullText } } },
    }),
  );
};

const without = (path: string[]): unknown => {
  const copy = structuredClone(VALID_DATA) as Record<string, unknown>;
  const parent = path
    .slice(0, -1)
    .reduce<Record<string, unknown>>(
      (object, key) => object[key] as Record<string, unknown>,
      copy,
    );
  delete parent[path[path.length - 1]];
  return copy;
};

describe("missing-fields", () => {
  it("never reports fields a valid response may omit", () => {
    expect(replayLine(VALID_DATA)).not.toContain("missing-fields=");
  });

  it("reports absent fields every response must contain, from the full recorded body", () => {
    expect(replayLine(without(["user", "newField"]))).toContain(
      "Query.user.newField",
    );
    expect(replayLine(without(["user", "avatar", "url"]))).toContain(
      "Query.user.avatar.url",
    );
  });

  it("reports absent fields under root-level fragments on the root type", () => {
    expect(replayLine(without(["viewer"]))).toContain("Query.viewer");
    expect(replayLine(without(["settings"]))).toContain("Query.settings");
  });

  it("doesn't check a recording of a different operation", () => {
    expect(
      replayLine(without(["user", "newField"]), "GetSomethingElse"),
    ).not.toContain("missing-fields=");
  });
});
