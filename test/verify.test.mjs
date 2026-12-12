import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import http from "node:http";
import test from "node:test";
import { EVM_PAYMENT_CHAINS, PAY_TO_ADDRESS } from "../src/config.js";
import { handleMcpRequest, MCP_TOOLS } from "../src/mcp.js";
import { renderHomePage } from "../src/pages.js";
import {
  aqiCategory,
  compassDirection,
  getSampleMatrix,
  getSamplePlaces,
  getSampleWeather,
  haversineKm,
  initialBearingDeg,
  validateMatrixQuery,
  validatePlaceQuery,
  validateWeatherQuery,
  wmoLabel,
} from "../src/placeEngine.js";
import { routeRequest } from "../src/router.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  evaluateReceiptLogs,
  signKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

test("Validation rules reject malformed place, weather, and matrix inputs", () => {
  assert.equal(validatePlaceQuery({ query: "coffee shop" }), null);
  assert.ok(validatePlaceQuery({ query: "a" })?.includes("2–160"));
  assert.ok(validatePlaceQuery({ query: "coffee", near: "99,200" })?.includes("near"));
  assert.ok(validatePlaceQuery({ query: "coffee", limit: 99 })?.includes("limit"));

  assert.equal(validateWeatherQuery({ city: "Tokyo" }), null);
  assert.equal(validateWeatherQuery({ lat: 35.68, lon: 139.69 }), null);
  assert.ok(validateWeatherQuery({})?.includes("Provide either"));
  assert.ok(validateWeatherQuery({ lat: 95, lon: 10 })?.includes("Coordinates"));

  assert.equal(validateMatrixQuery({ locations: ["Tokyo", "Singapore"] }), null);
  assert.ok(validateMatrixQuery({ locations: ["Tokyo"] })?.includes("2 to 10"));
});

test("Haversine distance, bearing, compass, WMO & AQI math", () => {
  const km = haversineKm(35.6895, 139.6917, 1.2897, 103.8501);
  assert.ok(km > 5200 && km < 5400, `Tokyo-Singapore ~5312km, got ${km}`);
  const brg = initialBearingDeg(35.6895, 139.6917, 1.2897, 103.8501);
  assert.equal(compassDirection(brg), "SW");
  assert.equal(wmoLabel(0), "Clear sky");
  assert.equal(aqiCategory(28), "GOOD");
  assert.equal(aqiCategory(165), "UNHEALTHY");
});

test("ZIP builder and 5-chain USDC/USDT log verifier + HMAC token", () => {
  const fullZip = buildZipBuffer();
  const sampleZip = buildSampleZipBuffer();
  assert.equal(fullZip.subarray(0, 4).toString("hex"), "504b0304");
  assert.equal(sampleZip.subarray(0, 4).toString("hex"), "504b0304");

  const token = signKitToken({ chain: "polygon", txHash: "0x" + "b".repeat(64), tokenSymbol: "USDT", amountUsd: 19 });
  const verified = verifyKitToken(token);
  assert.equal(verified.valid, true);
  assert.equal(verified.payload.token, "USDT");

  const usdtTopicTo = "0x000000000000000000000000" + PAY_TO_ADDRESS.slice(2).toLowerCase();
  const hit = evaluateReceiptLogs(
    [
      {
        address: EVM_PAYMENT_CHAINS.polygon.tokens.USDT.address,
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x" + "0".repeat(64),
          usdtTopicTo,
        ],
        data: "0x" + (19_000_000).toString(16),
      },
    ],
    EVM_PAYMENT_CHAINS.polygon
  );
  assert.equal(hit.matched, true);
  assert.equal(hit.tokenSymbol, "USDT");
});

test("MCP tools have full readOnlyHint annotations and strict schemas", async () => {
  assert.equal(MCP_TOOLS.length, 6);
  for (const t of MCP_TOOLS) {
    assert.equal(t.annotations?.readOnlyHint, true);
    assert.equal(t.annotations?.destructiveHint, false);
    assert.equal(t.inputSchema?.additionalProperties, false);
  }
  const initResp = await handleMcpRequest({ jsonrpc: "2.0", id: 1, method: "initialize" });
  assert.equal(initResp.result.serverInfo.name, "placepulse-x402");

  const sampleResp = await handleMcpRequest({
    jsonrpc: "2.0",
    id: 2,
    method: "tools/call",
    params: { name: "compute_geo_matrix", arguments: { sample: true } },
  });
  assert.equal(sampleResp.result.structuredContent.pointCount, 3);
});

test("HTTP router serves 200 discovery/UI, 402-first x402, and HEAD", async () => {
  const srv = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    const html = await home.text();
    assert.ok(html.includes("dashboard.psyverse.fun/tracker.js"));
    assert.ok(html.includes("og.png"));

    const head = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(head.status, 200);

    const x402Json = await (await fetch(`${base}/.well-known/x402.json`)).json();
    assert.deepEqual(x402Json.resources, [
      `${base}/api/places/search`,
      `${base}/api/weather/now`,
      `${base}/api/geo/matrix`,
    ]);
    assert.ok(Array.isArray(x402Json.accepts));

    const paidPlaces = await fetch(`${base}/api/places/search`);
    assert.equal(paidPlaces.status, 402);
    assert.ok(paidPlaces.headers.get("payment-required"));

    const paidMatrix = await fetch(`${base}/api/geo/matrix`, { method: "POST", body: "{}" });
    assert.equal(paidMatrix.status, 402);

    const invalidPaid = await fetch(`${base}/api/places/search?query=a`, {
      headers: { "PAYMENT-SIGNATURE": "eyJ0ZXN0IjoxfQ==" },
    });
    assert.equal(invalidPaid.status, 400);

    const samplePlaces = getSamplePlaces();
    const sampleWeather = getSampleWeather();
    const sampleMatrix = getSampleMatrix();
    assert.ok(samplePlaces.auditReceipt.length === 64);
    assert.equal(sampleWeather.airQuality.category, "GOOD");
    assert.equal(sampleMatrix.legs.length, 2);
  } finally {
    srv.close();
  }
});

test("CLI --sample and --stdio work cleanly", () => {
  const cliSample = spawnSync(process.execPath, ["bin/cli.mjs", "--sample"], { encoding: "utf8" });
  assert.equal(cliSample.status, 0);
  const parsed = JSON.parse(cliSample.stdout);
  assert.equal(parsed.places.sample, true);
  assert.equal(parsed.weather.location.query, "Tokyo");

  const stdio = spawnSync(process.execPath, ["bin/cli.mjs", "--stdio"], {
    input: JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n",
    encoding: "utf8",
  });
  assert.equal(stdio.status, 0);
  const rpc = JSON.parse(stdio.stdout.trim());
  assert.equal(rpc.result.tools.length, 6);
  assert.ok(renderHomePage().includes("PlacePulse x402"));
});
