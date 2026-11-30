import { z } from "zod";

/**
 * The path prefix the interceptor sidecar serves, and the only one the
 * connector's sidecar forwarder accepts from the app's server.
 */
export const SIDECAR_PATH_PREFIX = "/v1/agent-swarm-testing/";

const headersSchema = z.record(
  z.string().max(256),
  z.union([z.string().max(16384), z.array(z.string().max(16384)).max(32)]),
);

/**
 * Connector → worker: one HTTP call from the app's server to the sidecar, as
 * received by the connector's sidecar forwarder.
 */
export const sidecarRequestMessageSchema = z.object({
  type: z.literal("request"),
  method: z.enum(["GET", "POST", "PUT", "DELETE"]),
  path: z
    .string()
    .max(4096)
    .refine((path) => path.startsWith(SIDECAR_PATH_PREFIX), {
      message: `Sidecar paths must start with ${SIDECAR_PATH_PREFIX}`,
    }),
  headers: headersSchema,
  bodyBase64: z.base64().optional(),
});

/** Worker → connector: the sidecar's answer, or why there isn't one. */
export const sidecarResponseMessageSchema = z.discriminatedUnion("ok", [
  z.object({
    type: z.literal("response"),
    ok: z.literal(true),
    status: z.number().int().min(100).max(599),
    headers: headersSchema,
    bodyBase64: z.base64().optional(),
  }),
  z.object({
    type: z.literal("response"),
    ok: z.literal(false),
    error: z.object({
      code: z.enum(["failed", "peer-unavailable"]),
      message: z.string().max(4096),
    }),
  }),
]);

export const sidecarMessageSchema = z.union([
  sidecarRequestMessageSchema,
  sidecarResponseMessageSchema,
]);

export type SidecarRequestMessage = z.infer<typeof sidecarRequestMessageSchema>;
export type SidecarResponseMessage = z.infer<
  typeof sidecarResponseMessageSchema
>;
export type SidecarMessage = z.infer<typeof sidecarMessageSchema>;
