import { buildApiConfigPayload, withCorsHeaders } from "../server.mjs";

export default async function handler(req, res) {
  const origin = `https://${req.headers.host}`;
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "GET") {
    res.writeHead(405, withCorsHeaders({ "Content-Type": "application/json; charset=utf-8" }));
    res.end(JSON.stringify({ ok: false, error: "Method Not Allowed" }));
    return;
  }

  res.writeHead(200, withCorsHeaders({ "Content-Type": "application/json; charset=utf-8" }));
  res.end(JSON.stringify(buildApiConfigPayload(origin)));
}
