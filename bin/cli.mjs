#!/usr/bin/env node
/**
 * PlacePulse x402 CLI & stdio MCP server.
 */

import readline from "node:readline";
import { DEFAULT_SAMPLE_CITY, DEFAULT_SAMPLE_MATRIX, DEFAULT_SAMPLE_QUERY } from "../src/config.js";
import { handleMcpRequest } from "../src/mcp.js";
import {
  computeGeoMatrix,
  getSampleMatrix,
  getSamplePlaces,
  getSampleWeather,
  getWeatherNow,
  searchPlaces,
} from "../src/placeEngine.js";

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return null;
  const val = process.argv[idx + 1];
  return val && !val.startsWith("--") ? val : true;
}

async function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const msg = JSON.parse(trimmed);
      const resp = await handleMcpRequest(msg);
      process.stdout.write(JSON.stringify(resp) + "\n");
    } catch (err) {
      process.stdout.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: null,
          error: { code: -32700, message: err?.message || "Parse error" },
        }) + "\n"
      );
    }
  }
}

async function main() {
  if (process.argv.includes("--stdio")) {
    await runStdioMcp();
    return;
  }

  const sample = process.argv.includes("--sample");
  const placesArg = getArg("--places");
  const weatherArg = getArg("--weather");
  const matrixArg = getArg("--matrix");

  if (sample && !placesArg && !weatherArg && !matrixArg) {
    console.log(
      JSON.stringify(
        { places: getSamplePlaces(), weather: getSampleWeather(), matrix: getSampleMatrix() },
        null,
        2
      )
    );
    return;
  }

  if (placesArg) {
    if (sample) {
      console.log(JSON.stringify(getSamplePlaces(), null, 2));
      return;
    }
    const query = typeof placesArg === "string" ? placesArg : DEFAULT_SAMPLE_QUERY;
    console.log(JSON.stringify(await searchPlaces({ query }), null, 2));
    return;
  }

  if (weatherArg) {
    if (sample) {
      console.log(JSON.stringify(getSampleWeather(), null, 2));
      return;
    }
    const city = typeof weatherArg === "string" ? weatherArg : DEFAULT_SAMPLE_CITY;
    console.log(JSON.stringify(await getWeatherNow({ city }), null, 2));
    return;
  }

  if (matrixArg) {
    if (sample) {
      console.log(JSON.stringify(getSampleMatrix(), null, 2));
      return;
    }
    const locations = typeof matrixArg === "string" ? matrixArg : DEFAULT_SAMPLE_MATRIX;
    console.log(JSON.stringify(await computeGeoMatrix({ locations }), null, 2));
    return;
  }

  console.log(
    JSON.stringify(
      {
        usage:
          'placepulse-x402 [--stdio] [--sample] [--places "coffee San Francisco"] [--weather "Tokyo"] [--matrix "Tokyo,Singapore,San Francisco"]',
        sample: getSamplePlaces(),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err?.message || "CLI failed" }));
  process.exit(1);
});
