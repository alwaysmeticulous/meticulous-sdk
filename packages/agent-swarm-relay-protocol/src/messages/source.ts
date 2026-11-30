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
  }),
]);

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
