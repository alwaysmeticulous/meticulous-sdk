import { z } from "zod";

const pathSchema = z.string().max(4096);

/**
 * One request per `SourceBackend` method (`@alwaysmeticulous/local-source`),
 * with the method's input as `params`. The worker sends them; the connector
 * answers each with a `source` response carrying the same request id.
 */
export const sourceRequestMessageSchema = z.discriminatedUnion("method", [
  z.object({ type: z.literal("request"), method: z.literal("changedFiles") }),
  z.object({ type: z.literal("request"), method: z.literal("fileChanges") }),
  z.object({
    type: z.literal("request"),
    method: z.literal("readFile"),
    params: z.object({
      path: pathSchema,
      startLine: z.number().int().positive().optional(),
      endLine: z.number().int().positive().optional(),
      maxBytes: z.number().int().positive().optional(),
    }),
  }),
  z.object({
    type: z.literal("request"),
    method: z.literal("searchCode"),
    params: z.object({
      pattern: z.string().min(1).max(4096),
      paths: z.array(pathSchema).max(256).optional(),
      caseInsensitive: z.boolean().optional(),
      contextLines: z.number().int().min(0).optional(),
      maxMatches: z.number().int().positive().optional(),
    }),
  }),
  z.object({
    type: z.literal("request"),
    method: z.literal("listDir"),
    params: z.object({
      path: pathSchema.optional(),
      recursive: z.boolean().optional(),
      maxEntries: z.number().int().positive().optional(),
    }),
  }),
  z.object({
    type: z.literal("request"),
    method: z.literal("listSourceFiles"),
    /**
     * Present when the worker takes the listing in pages: `{}` for the first
     * page, then each page's `nextCursor`. Without it the connector answers
     * with as much of the listing as fits one message. Connectors from
     * before paging drop it and answer that way too.
     */
    params: z
      .object({ cursor: z.string().min(1).max(256).optional() })
      .optional(),
  }),
]);

/**
 * The connector's `result` for a paged `listSourceFiles` request. `truncated`
 * means the listing itself is incomplete, not that more pages follow; a
 * missing `nextCursor` marks the last page.
 */
export interface SourceFilesPage {
  paths: string[];
  truncated: boolean;
  nextCursor?: string;
}

/**
 * The connector's answer. `result` is the method's resolved value as JSON;
 * its shape is the `SourceBackend` return type, which the two ends share
 * through `@alwaysmeticulous/local-source` rather than this package.
 */
export const sourceResponseMessageSchema = z.discriminatedUnion("ok", [
  z.object({
    type: z.literal("response"),
    ok: z.literal(true),
    result: z.unknown(),
  }),
  z.object({
    type: z.literal("response"),
    ok: z.literal(false),
    error: z.object({
      code: z.enum([
        "failed",
        "bad-request",
        "not-found",
        "not-allowed",
        "peer-unavailable",
      ]),
      message: z.string().max(4096),
    }),
  }),
]);

export const sourceMessageSchema = z.union([
  sourceRequestMessageSchema,
  sourceResponseMessageSchema,
]);

export type SourceRequestMessage = z.infer<typeof sourceRequestMessageSchema>;
export type SourceResponseMessage = z.infer<typeof sourceResponseMessageSchema>;
export type SourceMessage = z.infer<typeof sourceMessageSchema>;
export type SourceMethod = SourceRequestMessage["method"];
