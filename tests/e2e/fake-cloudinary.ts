import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { CLOUDINARY_PORT, CLOUDINARY_SECRET } from "./env";

// Stands in for api.cloudinary.com. Checks request signatures as the real service does.
const assets = new Set<string>();
const sign = (params: Record<string, string>) =>
  createHash("sha1")
    .update(
      Object.keys(params)
        .sort()
        .map((key) => `${key}=${params[key]}`)
        .join("&") + CLOUDINARY_SECRET,
    )
    .digest("hex");

createServer(async (request, response) => {
  const reply = (status: number, body: unknown) => {
    response.writeHead(status, { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "*" });
    response.end(JSON.stringify(body));
  };
  if (request.method !== "POST") return reply(200, [...assets]);

  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk);
  const form = await new Response(Buffer.concat(chunks), {
    headers: { "content-type": request.headers["content-type"] ?? "" },
  }).formData();
  const params: Record<string, string> = {};
  form.forEach((value, key) => {
    if (typeof value === "string" && !["api_key", "signature"].includes(key)) params[key] = value;
  });
  if (form.get("signature") !== sign(params)) return reply(401, { error: { message: "Invalid Signature" } });

  if (request.url?.endsWith("/image/upload")) {
    const file = form.get("file");
    if (!(file instanceof Blob) || file.size === 0) return reply(400, { error: { message: "Missing file" } });
    const public_id = `${params.folder}/${createHash("sha1").update(`${assets.size}${Date.now()}${Math.random()}`).digest("hex").slice(0, 20)}`;
    const version = Math.floor(Date.now() / 1000);
    assets.add(public_id);
    return reply(200, { public_id, version, signature: sign({ public_id, version: String(version) }), bytes: file.size });
  }
  if (request.url?.endsWith("/image/destroy")) {
    return reply(200, { result: assets.delete(params.public_id) ? "ok" : "not found" });
  }
  reply(404, { error: { message: "Not found" } });
}).listen(CLOUDINARY_PORT, "127.0.0.1");
