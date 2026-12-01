import { randomUUID } from "node:crypto";
import type { SourceFilesPage } from "@alwaysmeticulous/agent-swarm-relay-protocol";
import type { SourceBackend } from "@alwaysmeticulous/local-source";

interface Listing {
  paths: string[];
  truncated: boolean;
  createdAtMs: number;
}

/** Room left in a page for its `truncated` flag and `nextCursor`. */
const PAGE_OVERHEAD_BYTES = 512;

/**
 * Serves the source-file listing in pages that each fit one relay message.
 * The first page lists the repository once and keeps that listing, so later
 * pages slice the same snapshot rather than listing again, and a file added
 * mid-listing can't shift the pages. A cursor names its listing and offset;
 * one for a listing this connector no longer holds is refused as a bad
 * request, for the worker to start over.
 */
export const createSourceFilePager = ({
  maxPageBytes,
  maxListings = 4,
  maxListingAgeMs = 10 * 60_000,
  now = Date.now,
}: {
  maxPageBytes: number;
  /** Listings held at once, for workers listing concurrently. */
  maxListings?: number;
  maxListingAgeMs?: number;
  now?: () => number;
}) => {
  const listings = new Map<string, Listing>();

  const evict = () => {
    for (const [id, listing] of listings) {
      if (now() - listing.createdAtMs > maxListingAgeMs) {
        listings.delete(id);
      }
    }
    while (listings.size >= maxListings) {
      const oldest = listings.keys().next().value;
      if (oldest == null) {
        break;
      }
      listings.delete(oldest);
    }
  };

  const start = async (backend: SourceBackend) => {
    const { paths, truncated } = await backend.listSourceFiles();
    evict();
    const id = randomUUID();
    listings.set(id, { paths, truncated, createdAtMs: now() });
    return { id, offset: 0 };
  };

  return async (
    backend: SourceBackend,
    cursor: string | undefined,
  ): Promise<SourceFilesPage> => {
    const { id, offset } =
      cursor == null ? await start(backend) : parseCursor(cursor);
    const listing = listings.get(id);
    if (listing == null || offset > listing.paths.length) {
      throw asBadRequest(
        "This source-file listing has expired; start the listing again",
      );
    }
    const budget = maxPageBytes - PAGE_OVERHEAD_BYTES;
    let end = offset;
    let used = 0;
    while (end < listing.paths.length) {
      const cost = Buffer.byteLength(JSON.stringify(listing.paths[end])) + 1;
      if (end > offset && used + cost > budget) {
        break;
      }
      used += cost;
      end++;
    }
    const page = {
      paths: listing.paths.slice(offset, end),
      truncated: listing.truncated,
    };
    if (end >= listing.paths.length) {
      listings.delete(id);
      return page;
    }
    return { ...page, nextCursor: `${id}:${end}` };
  };
};

const parseCursor = (cursor: string): { id: string; offset: number } => {
  const separator = cursor.lastIndexOf(":");
  const offset = Number(cursor.slice(separator + 1));
  if (separator <= 0 || !Number.isSafeInteger(offset) || offset < 0) {
    throw asBadRequest("Invalid source-file listing cursor");
  }
  return { id: cursor.slice(0, separator), offset };
};

/** Shaped like an HTTP client's 400, which the handler answers as `bad-request`. */
const asBadRequest = (message: string): Error =>
  Object.assign(new Error(message), { response: { status: 400 } });
