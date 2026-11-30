import { describe, expect, it, vi, type Mock } from "vitest";
import type { MeticulousClient } from "../../types/client.types";
import {
  cancelAgenticTotpSlotWait,
  completeAgenticSessionGeneration,
  getAgenticLoginSeed,
  requestAgenticResultUpload,
  reserveAgenticTotpSlot,
} from "../agentic-session-generation.api";

describe("completeAgenticSessionGeneration", () => {
  it("sends the frontend and backend deployment references independently", async () => {
    const client = {
      post: vi.fn().mockResolvedValue({ data: { agenticRunId: "run" } }),
    };
    const appTarget = {
      type: "assets" as const,
      projectDeploymentId: "frontend",
      backendContainerDeploymentId: "backend",
    };
    await completeAgenticSessionGeneration({
      client: client as unknown as MeticulousClient,
      projectId: "project",
      commitSha: "commit",
      appTarget,
    });
    expect(client.post).toHaveBeenCalledWith(
      "agentic-session-generation/launch",
      expect.objectContaining({ appTarget }),
      expect.anything(),
    );
  });

  it("redacts every login-option value from a failed launch request", async () => {
    const launchError = {
      config: {
        data: {
          appTarget: {
            backend: {
              loginOptions: {
                password: "password",
                totpSecret: "TESTTOTPSECRET",
                skipEmailClientId: "trusted-client-id",
              },
            },
          },
        },
      },
    };
    const client = {
      post: vi.fn().mockRejectedValue(launchError),
    } as unknown as { post: Mock };

    await expect(
      completeAgenticSessionGeneration({
        client: client as unknown as MeticulousClient,
        projectId: "project",
        commitSha: "commit",
        appTarget: {
          type: "assets",
          projectDeploymentId: "deployment",
          backend: {
            url: "https://staging.example.com",
            loginOptions: {
              password: "password",
              totpSecret: "TESTTOTPSECRET",
              skipEmailClientId: "trusted-client-id",
            },
          },
        },
      }),
    ).rejects.toBe(launchError);

    expect(launchError.config.data).toEqual({
      appTarget: {
        backend: {
          loginOptions: {
            password: "[REDACTED]",
            totpSecret: "[REDACTED]",
            skipEmailClientId: "[REDACTED]",
          },
        },
      },
    });
  });
});

describe("reserveAgenticTotpSlot", () => {
  it("posts the run identity without any login credentials", async () => {
    const client = {
      post: vi.fn().mockResolvedValue({
        data: { reserved: false, retryAfterMs: 12_345 },
      }),
    } as unknown as { post: Mock };

    await expect(
      reserveAgenticTotpSlot({
        client: client as unknown as MeticulousClient,
        projectId: "project",
        agenticRunId: "run",
      }),
    ).resolves.toEqual({ reserved: false, retryAfterMs: 12_345 });

    expect(client.post).toHaveBeenCalledWith(
      "agentic-session-generation/totp-slot",
      { agenticRunId: "run" },
      { params: { projectId: "project" } },
    );
  });

  it("posts a cancellation when the run stops waiting", async () => {
    const client = {
      post: vi.fn().mockResolvedValue({ data: {} }),
    } as unknown as { post: Mock };

    await cancelAgenticTotpSlotWait({
      client: client as unknown as MeticulousClient,
      projectId: "project",
      agenticRunId: "run",
    });

    expect(client.post).toHaveBeenCalledWith(
      "agentic-session-generation/totp-slot/cancel",
      { agenticRunId: "run" },
      { params: { projectId: "project" } },
    );
  });
});

describe("getAgenticLoginSeed and requestAgenticResultUpload", () => {
  it("returns the signed URL when present, null on 404, and rethrows other errors", async () => {
    const controller = new AbortController();
    const client = {
      get: vi
        .fn()
        .mockResolvedValueOnce({
          data: { url: "https://s3.test/login_seed.json" },
        })
        .mockRejectedValueOnce({
          response: { status: 404, statusText: "Not Found", data: {} },
        })
        .mockRejectedValueOnce(new Error("500")),
    } as unknown as { get: Mock };

    await expect(
      getAgenticLoginSeed({
        client: client as unknown as MeticulousClient,
        projectId: "project",
        agenticRunId: "run-1",
        signal: controller.signal,
      }),
    ).resolves.toEqual({ url: "https://s3.test/login_seed.json" });

    expect(client.get).toHaveBeenCalledWith(
      "agentic-session-generation/login-seed",
      {
        params: { projectId: "project", agenticRunId: "run-1" },
        signal: controller.signal,
      },
    );

    await expect(
      getAgenticLoginSeed({
        client: client as unknown as MeticulousClient,
        agenticRunId: "run-1",
      }),
    ).resolves.toBeNull();

    await expect(
      getAgenticLoginSeed({
        client: client as unknown as MeticulousClient,
        agenticRunId: "run-1",
      }),
    ).rejects.toThrow("500");
  });

  it("forwards abort signal when requesting login_seed result upload", async () => {
    const controller = new AbortController();
    const client = {
      post: vi
        .fn()
        .mockResolvedValue({ data: { uploadUrl: "https://s3.test/put" } }),
    } as unknown as { post: Mock };

    await expect(
      requestAgenticResultUpload({
        client: client as unknown as MeticulousClient,
        projectId: "project",
        agenticRunId: "run-1",
        kind: "login_seed",
        size: 128,
        signal: controller.signal,
      }),
    ).resolves.toEqual({ uploadUrl: "https://s3.test/put" });

    expect(client.post).toHaveBeenCalledWith(
      "agentic-session-generation/request-result-upload",
      { agenticRunId: "run-1", kind: "login_seed", size: 128 },
      { params: { projectId: "project" }, signal: controller.signal },
    );
  });
});
