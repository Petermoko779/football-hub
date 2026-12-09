"use strict";

const http = require("node:http");
const { readFile } = require("node:fs/promises");
const path = require("node:path");

const PORT = Number(process.env.PORT || 8765);
const HOST = process.env.PORT ? "0.0.0.0" : "127.0.0.1";
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("PORT must be a valid TCP port number.");
}
const ESPN_API = "https://site.api.espn.com/apis/site/v2/sports/soccer";
const SUPPORTED_LEAGUES = new Set(["eng.1", "uefa.champions", "uefa.europa", "uefa.europa.conf"]);
const INDEX_FILE = path.join(__dirname, "index.html");

function send(response, status, contentType, body) {
  response.writeHead(status, {
    "Content-Type": contentType,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store"
  });
  response.end(body);
}

function getUpstreamUrl(requestUrl) {
  const league = requestUrl.searchParams.get("league") || "eng.1";
  if (!SUPPORTED_LEAGUES.has(league)) return null;

  if (requestUrl.pathname === "/api/scoreboard") {
    const dates = requestUrl.searchParams.get("dates");
    const limit = requestUrl.searchParams.get("limit") || "100";
    if ((dates && !/^\d{4}$/.test(dates)) || !/^\d{1,4}$/.test(limit) || Number(limit) < 1 || Number(limit) > 1000) {
      return null;
    }
    const upstream = new URL(`${ESPN_API}/${league}/scoreboard`);
    if (dates) upstream.searchParams.set("dates", dates);
    upstream.searchParams.set("limit", limit);
    return upstream;
  }

  if (requestUrl.pathname === "/api/teams") {
    const limit = requestUrl.searchParams.get("limit") || "100";
    if (!/^\d{1,3}$/.test(limit) || Number(limit) < 1 || Number(limit) > 100) return null;
    const upstream = new URL(`${ESPN_API}/${league}/teams`);
    upstream.searchParams.set("limit", limit);
    return upstream;
  }

  if (requestUrl.pathname === "/api/summary") {
    const event = requestUrl.searchParams.get("event");
    if (!event || !/^\d+$/.test(event)) return null;
    const upstream = new URL(`${ESPN_API}/${league}/summary`);
    upstream.searchParams.set("event", event);
    return upstream;
  }

  return undefined;
}

const server = http.createServer(async (request, response) => {
  if (request.method !== "GET") {
    send(response, 405, "text/plain; charset=utf-8", "Method not allowed");
    return;
  }

  let requestUrl;
  try {
    requestUrl = new URL(request.url, `http://${HOST}:${PORT}`);
  } catch (error) {
    send(response, 400, "text/plain; charset=utf-8", "Invalid request URL");
    return;
  }

  if (requestUrl.pathname === "/" || requestUrl.pathname === "/index.html") {
    try {
      const html = await readFile(INDEX_FILE);
      send(response, 200, "text/html; charset=utf-8", html);
    } catch (error) {
      console.error("Could not read index.html:", error);
      send(response, 500, "text/plain; charset=utf-8", "Could not read index.html");
    }
    return;
  }

  const upstreamUrl = getUpstreamUrl(requestUrl);
  if (upstreamUrl === null) {
    send(response, 400, "application/json; charset=utf-8", JSON.stringify({ error: "Invalid data request" }));
    return;
  }
  if (upstreamUrl === undefined) {
    send(response, 404, "text/plain; charset=utf-8", "Not found");
    return;
  }

  try {
    const upstream = await fetch(upstreamUrl, { signal: AbortSignal.timeout(20000) });
    const body = await upstream.text();
    if (!upstream.ok) {
      console.error(`ESPN request failed with HTTP ${upstream.status}: ${upstreamUrl.pathname}`);
      send(response, 502, "application/json; charset=utf-8", JSON.stringify({ error: `Football data service returned ${upstream.status}` }));
      return;
    }
    send(response, 200, "application/json; charset=utf-8", body);
  } catch (error) {
    console.error("ESPN request failed:", error);
    send(response, 502, "application/json; charset=utf-8", JSON.stringify({ error: "Could not reach the football data service" }));
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Football Hub listening on ${HOST}:${PORT}`);
});
