import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

// Talks to Cloudinary's REST API directly. Their SDK throws on import when
// CLOUDINARY_URL is empty or mistyped, which would take the whole admin down.

const UPLOAD_FOLDER = "tmb/products";

interface Config {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  apiBase: string;
}

/** Null when image hosting has not been set up, or the value is malformed. */
function readConfig(): Config | null {
  // Cloudinary's copy button includes the variable name, so tolerate it.
  const raw = (process.env.CLOUDINARY_URL ?? "").trim().replace(/^CLOUDINARY_URL=/, "");
  const match = raw.match(/^cloudinary:\/\/([^:@\s<>]+):([^:@\s<>]+)@([\w-]+)\/?(?:\?(.*))?$/);
  if (!match) return null;
  const [, apiKey, apiSecret, cloudName, query] = match;
  return {
    apiKey,
    apiSecret,
    cloudName,
    apiBase: new URLSearchParams(query).get("upload_prefix") ?? "https://api.cloudinary.com",
  };
}

export const isCloudinaryConfigured = () => readConfig() !== null;

/** https://cloudinary.com/documentation/authentication_signatures */
function sign(params: Record<string, string>, secret: string, algorithm = "sha1"): Buffer {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash(algorithm)
    .update(payload + secret)
    .digest();
}

function signedFields(params: Record<string, string>, { apiKey, apiSecret }: Config): Record<string, string> {
  const signed = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  return { ...signed, api_key: apiKey, signature: sign(signed, apiSecret).toString("hex") };
}

const endpoint = (config: Config, action: "upload" | "destroy") =>
  `${config.apiBase}/v1_1/${config.cloudName}/image/${action}`;

export interface UploadTicket {
  url: string;
  fields: Record<string, string>;
}

/**
 * Permission for the browser to upload one image straight to Cloudinary.
 * The signature covers every field, so the accepted formats, folder and
 * maximum stored dimensions cannot be altered by the client.
 */
export function createUploadTicket(): UploadTicket | null {
  const config = readConfig();
  if (!config) return null;
  return {
    url: endpoint(config, "upload"),
    fields: signedFields(
      {
        allowed_formats: "jpg,png,webp",
        folder: UPLOAD_FOLDER,
        transformation: "c_limit,w_2400,h_2400",
      },
      config,
    ),
  };
}

/** True only for responses that Cloudinary itself signed for our folder. */
export function isGenuineUpload(upload: { publicId: string; version: number; signature: string }): boolean {
  const config = readConfig();
  if (!config || !upload.publicId.startsWith(`${UPLOAD_FOLDER}/`)) return false;
  // Accounts can be switched from SHA-1 to SHA-256; the digest length tells which was used.
  const algorithm = upload.signature.length === 64 ? "sha256" : "sha1";
  const expected = sign({ public_id: upload.publicId, version: String(upload.version) }, config.apiSecret, algorithm);
  const actual = Buffer.from(upload.signature, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function deliveryUrl(upload: { publicId: string; version: number }): string {
  const config = readConfig();
  if (!config) throw new Error("CLOUDINARY_URL is not set.");
  return `https://res.cloudinary.com/${config.cloudName}/image/upload/v${upload.version}/${upload.publicId}`;
}

/** Best effort. Returns the IDs that could not be removed so the caller can report them. */
export async function deleteAssets(publicIds: string[]): Promise<string[]> {
  if (publicIds.length === 0) return [];
  const config = readConfig();
  if (!config) return publicIds;
  const results = await Promise.allSettled(
    publicIds.map(async (publicId) => {
      const response = await fetch(endpoint(config, "destroy"), {
        method: "POST",
        body: new URLSearchParams(signedFields({ public_id: publicId, invalidate: "true" }, config)),
        signal: AbortSignal.timeout(10_000),
      });
      const body: { result?: string } = await response.json();
      if (body.result !== "ok" && body.result !== "not found") {
        throw new Error(`Cloudinary answered ${response.status} ${JSON.stringify(body)}`);
      }
    }),
  );
  return publicIds.filter((publicId, index) => {
    const result = results[index];
    if (result.status === "fulfilled") return false;
    console.error(`Could not delete Cloudinary asset ${publicId}:`, result.reason);
    return true;
  });
}
