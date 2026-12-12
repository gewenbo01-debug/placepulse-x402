/**
 * Streamable HTTP & stdio MCP Server for PlacePulse x402.
 */

import {
  DEFAULT_SAMPLE_CITY,
  DEFAULT_SAMPLE_MATRIX,
  DEFAULT_SAMPLE_QUERY,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  computeGeoMatrix,
  getSampleMatrix,
  getSamplePlaces,
  getSampleWeather,
  getWeatherNow,
  searchPlaces,
  validateMatrixQuery,
  validatePlaceQuery,
  validateWeatherQuery,
} from "./placeEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "search_places",
    description:
      "Search local businesses, restaurants, cafes, and POIs worldwide via OpenStreetMap Photon + Nominatim with coordinates, address, phone, website, and opening hours (or pass sample=true).",
    annotations: {
      title: "Local Business & Places Search",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: "string", description: "Place or business query (e.g. 'specialty coffee San Francisco')" },
        city: { type: "string", description: "Optional city context appended to query" },
        near: { type: "string", description: "Optional reference 'lat,lon' to sort by distance" },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Max results (1-20)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_weather_now",
    description:
      "Fetch real-time global weather, WMO condition label, temperature (C/F), wind, precipitation, 1-14 day forecast, and US AQI via Open-Meteo (or pass sample=true).",
    annotations: {
      title: "Global Weather, Forecast & US AQI",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        city: { type: "string", description: "City name (e.g. 'Tokyo' or 'London')" },
        lat: { type: "number", description: "Latitude [-90..90] if querying by coordinates" },
        lon: { type: "number", description: "Longitude [-180..180] if querying by coordinates" },
        days: { type: "integer", minimum: 1, maximum: 14, description: "Forecast days (1-14)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "compute_geo_matrix",
    description:
      "Geocode 2 to 10 global cities or coordinates and compute pairwise WGS84 Haversine km/miles, compass bearing, flight ETA, and UTC offset deltas (or pass sample=true).",
    annotations: {
      title: "Multi-City Geo-Distance & Timezone Matrix",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        locations: {
          type: "array",
          minItems: 2,
          maxItems: 10,
          items: { type: "string" },
          description: "Array of 2-10 city names or 'lat,lon' pairs",
        },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "search_places_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live OpenStreetMap Photon + Nominatim local business search with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Local Business Search (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["query"],
      properties: {
        query: { type: "string", description: "Business or POI query" },
        city: { type: "string", description: "Optional city context" },
        near: { type: "string", description: "Optional 'lat,lon' reference" },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Max results" },
      },
    },
  },
  {
    name: "get_weather_now_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): global current weather, forecast & US AQI with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Global Weather & AQI (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        city: { type: "string", description: "City name" },
        lat: { type: "number", description: "Latitude [-90..90]" },
        lon: { type: "number", description: "Longitude [-180..180]" },
        days: { type: "integer", minimum: 1, maximum: 14, description: "Forecast days" },
      },
    },
  },
  {
    name: "compute_geo_matrix_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): multi-city Haversine distance, bearing & timezone delta matrix with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Geo-Distance Matrix (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["locations"],
      properties: {
        locations: {
          type: "array",
          minItems: 2,
          maxItems: 10,
          items: { type: "string" },
          description: "Array of 2-10 city names or 'lat,lon' pairs",
        },
      },
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function rpcOk(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function rpcErr(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function toolJson(data, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
    ...(isError ? { isError: true } : {}),
  };
}

export async function handleMcpRequest(body, { headers = {}, baseUrl = "https://places.psyverse.fun" } = {}) {
  const { id, method, params = {} } = body || {};

  if (method === "initialize") {
    return rpcOk(id, {
      protocolVersion: "2024-11-05",
      capabilities: { tools: {} },
      serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
    });
  }

  if (method === "notifications/initialized" || method === "ping") {
    return rpcOk(id, {});
  }

  if (method === "tools/list") {
    return rpcOk(id, { tools: TOOL_LIST });
  }

  if (method === "tools/call") {
    const name = params?.name;
    const args = params?.arguments || {};

    try {
      if (name === "search_places") {
        if (args.sample) return rpcOk(id, toolJson(getSamplePlaces()));
        const query = args.query || DEFAULT_SAMPLE_QUERY;
        const err = validatePlaceQuery({ query, near: args.near, limit: args.limit });
        if (err) return rpcOk(id, toolJson({ error: err }, true));
        return rpcOk(id, toolJson(await searchPlaces({ query, city: args.city, near: args.near, limit: args.limit })));
      }

      if (name === "get_weather_now") {
        if (args.sample) return rpcOk(id, toolJson(getSampleWeather()));
        const city = args.lat !== undefined ? args.city : args.city || DEFAULT_SAMPLE_CITY;
        const err = validateWeatherQuery({ city, lat: args.lat, lon: args.lon, days: args.days });
        if (err) return rpcOk(id, toolJson({ error: err }, true));
        return rpcOk(id, toolJson(await getWeatherNow({ city, lat: args.lat, lon: args.lon, days: args.days })));
      }

      if (name === "compute_geo_matrix") {
        if (args.sample) return rpcOk(id, toolJson(getSampleMatrix()));
        const locations = args.locations || DEFAULT_SAMPLE_MATRIX;
        const err = validateMatrixQuery({ locations });
        if (err) return rpcOk(id, toolJson({ error: err }, true));
        return rpcOk(id, toolJson(await computeGeoMatrix({ locations })));
      }

      const paidConfig = {
        search_places_paid: {
          amountAtomic: PRICING.placesAtomic,
          route: "/api/places/search",
          description: "Local Business & Places Search via OpenStreetMap ($0.002 Base USDC)",
          validate: () => validatePlaceQuery({ query: args.query, near: args.near, limit: args.limit }),
          run: () => searchPlaces({ query: args.query, city: args.city, near: args.near, limit: args.limit }),
        },
        get_weather_now_paid: {
          amountAtomic: PRICING.weatherAtomic,
          route: "/api/weather/now",
          description: "Global Weather, 7-Day Forecast & US AQI ($0.002 Base USDC)",
          validate: () => validateWeatherQuery({ city: args.city, lat: args.lat, lon: args.lon, days: args.days }),
          run: () => getWeatherNow({ city: args.city, lat: args.lat, lon: args.lon, days: args.days }),
        },
        compute_geo_matrix_paid: {
          amountAtomic: PRICING.matrixAtomic,
          route: "/api/geo/matrix",
          description: "Multi-City Geocode, Haversine Distance & Timezone Matrix ($0.002 Base USDC)",
          validate: () => validateMatrixQuery({ locations: args.locations }),
          run: () => computeGeoMatrix({ locations: args.locations }),
        },
      }[name];

      if (paidConfig) {
        const paymentPayload = extractPaymentHeader(headers) || args.paymentSignature;
        const resourceUrl = `${baseUrl}${paidConfig.route}`;
        if (!paymentPayload) {
          return rpcOk(
            id,
            toolJson(
              {
                status: 402,
                ...buildPaymentRequiredBody({
                  amountAtomic: paidConfig.amountAtomic,
                  resourceUrl,
                  description: paidConfig.description,
                }),
              },
              true
            )
          );
        }
        const err = paidConfig.validate();
        if (err) return rpcOk(id, toolJson({ error: err }, true));
        const settled = await verifyAndSettleX402({
          paymentPayload,
          amountAtomic: paidConfig.amountAtomic,
          resourceUrl,
          description: paidConfig.description,
        });
        if (!settled.ok) {
          return rpcOk(id, toolJson({ status: 402, error: settled.reason }, true));
        }
        const out = await paidConfig.run();
        return rpcOk(id, toolJson({ ...out, x402_settlement: settled.settlement }));
      }

      return rpcErr(id, -32601, `Unknown tool: ${name}`);
    } catch (err) {
      return rpcOk(id, toolJson({ error: err?.message || "Tool execution failed" }, true));
    }
  }

  return rpcErr(id, -32601, `Method not found: ${method}`);
}
