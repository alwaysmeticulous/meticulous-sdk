import { readdir, readFile } from "fs/promises";
import { createServer } from "http";
import type { AddressInfo } from "net";
import { extname, join, relative, sep } from "path";

export interface Server {
  url: string;
  close: () => void;
}

interface StaticFile {
  body: Buffer;
  contentType: string;
}

/**
 * Serves the built debugger UI on a random loopback port. Only files that
 * exist in `staticRoot` at start-up can be requested.
 */
export const startUIServer = async ({
  // The built UI shipped with this package; callers that repackage it
  // (e.g. the bundled CLI) pass its location.
  staticRoot = join(__dirname, "..", "out"),
}: { staticRoot?: string | undefined } = {}): Promise<Server> => {
  const files = await loadStaticFiles(staticRoot);

  const server = createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0];
    const file = files.get(path === "/" ? "/index.html" : path);
    if ((req.method !== "GET" && req.method !== "HEAD") || !file) {
      res.writeHead(404).end();
      return;
    }
    res
      .writeHead(200, {
        "Content-Type": file.contentType,
        "Cache-Control": "no-store",
      })
      .end(req.method === "GET" ? file.body : undefined);
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      server.off("error", reject);
      const { port } = server.address() as AddressInfo;
      const url = `http://127.0.0.1:${port}`;
      console.log(`UI Server started at ${url}`);
      resolve({ url, close: () => server.close() });
    });
  });
};

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};

const loadStaticFiles = async (
  root: string,
): Promise<Map<string, StaticFile>> => {
  const files = new Map<string, StaticFile>();
  const visit = async (dir: string): Promise<void> => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const absolutePath = join(dir, entry.name);
      if (entry.isDirectory()) {
        await visit(absolutePath);
      } else if (entry.isFile()) {
        const urlPath = `/${relative(root, absolutePath).split(sep).join("/")}`;
        files.set(urlPath, {
          body: await readFile(absolutePath),
          contentType:
            CONTENT_TYPES[extname(entry.name)] ?? "application/octet-stream",
        });
      }
    }
  };
  await visit(root);
  return files;
};
