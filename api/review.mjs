import { runReviewAgent, withCorsHeaders } from "../server.mjs";

async function readBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }

  if (req.method !== "POST") {
    res.writeHead(405, withCorsHeaders({ "Content-Type": "application/json; charset=utf-8" }));
    res.end(JSON.stringify({ ok: false, error: "Method Not Allowed" }));
    return;
  }

  try {
    const body = await readBody(req);
    if (!body?.request) {
      res.writeHead(400, withCorsHeaders({ "Content-Type": "application/json; charset=utf-8" }));
      res.end(JSON.stringify({ ok: false, error: "request 필드가 필요합니다." }));
      return;
    }

    const review = await runReviewAgent(body.request);
    res.writeHead(200, withCorsHeaders({ "Content-Type": "application/json; charset=utf-8" }));
    res.end(JSON.stringify({ ok: true, review }));
  } catch (error) {
    res.writeHead(500, withCorsHeaders({ "Content-Type": "application/json; charset=utf-8" }));
    res.end(JSON.stringify({ ok: false, error: error.message }));
  }
}
