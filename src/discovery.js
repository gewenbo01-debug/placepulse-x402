/**
 * Discovery descriptors for PlacePulse x402: /.well-known/x402.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  DEFAULT_SAMPLE_CITY,
  DEFAULT_SAMPLE_MATRIX,
  DEFAULT_SAMPLE_QUERY,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleMatrix, getSamplePlaces, getSampleWeather } from "./placeEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/places/search`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Zero-key OpenStreetMap Photon + Nominatim local business & POI search with coordinates, phone, website & opening hours",
      accepts: buildAccept(
        PRICING.placesAtomic,
        "Local Business & Places Search via OpenStreetMap ($0.002 Base USDC)",
        `${baseUrl}/api/places/search`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/weather/now`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Global current weather, WMO condition label, 7-day daily forecast, US AQI & PM2.5 via Open-Meteo",
      accepts: buildAccept(
        PRICING.weatherAtomic,
        "Global Weather, 7-Day Forecast & US AQI ($0.002 Base USDC)",
        `${baseUrl}/api/weather/now`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/geo/matrix`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Batch geocode up to 10 global locations and compute pairwise Haversine km/miles, compass bearing & UTC offset deltas",
      accepts: buildAccept(
        PRICING.matrixAtomic,
        "Multi-City Geocode, Haversine Distance & Timezone Matrix ($0.002 Base USDC)",
        `${baseUrl}/api/geo/matrix`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/sample/places`,
      pricing: "FREE",
      description: "Calibrated local business & POI search sample",
    },
    {
      method: "GET",
      url: `${baseUrl}/api/sample/weather`,
      pricing: "FREE",
      description: "Calibrated global weather & US AQI sample",
    },
    {
      method: "GET",
      url: `${baseUrl}/api/sample/matrix`,
      pricing: "FREE",
      description: "Calibrated multi-city Haversine & timezone matrix sample",
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Zero-Key Local Business Search, Weather & AQI, and Geo-Distance Matrix API`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/places`,
    resources: [
      `${baseUrl}/api/places/search`,
      `${baseUrl}/api/weather/now`,
      `${baseUrl}/api/geo/matrix`,
    ],
    accepts: endpoints[0].accepts,
    provider: {
      name: SERVICE_NAME,
      description:
        "Zero-API-key OpenStreetMap local business search, Open-Meteo weather & US AQI, and Haversine geo-distance matrix via Base USDC (x402) or MCP.",
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      url: baseUrl,
      github: GITHUB_REPO_URL,
      paymentPortal: PAYMENT_PORTAL,
      bundleHub: HUB_URL,
    },
    mcp: {
      transport: "streamable-http",
      url: `${baseUrl}/mcp`,
      tools: [
        "search_places",
        "get_weather_now",
        "compute_geo_matrix",
        "search_places_paid",
        "get_weather_now_paid",
        "compute_geo_matrix_paid",
      ],
    },
    endpoints,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key local business & places search, Open-Meteo weather & US AQI, and Haversine geo-distance matrix via Base USDC (x402) and Streamable HTTP MCP.",
      contact: { name: "gewenbo.eth", url: PAYMENT_PORTAL },
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          summary: "Service health & upstream capabilities",
          security: [],
          responses: { "200": { description: "Healthy service status" } },
        },
      },
      "/api/sample/places": {
        get: {
          summary: "Free calibrated local places search sample",
          security: [],
          responses: {
            "200": {
              description: "Sample places JSON",
              content: { "application/json": { example: getSamplePlaces() } },
            },
          },
        },
      },
      "/api/places/search": {
        get: {
          summary: "Local business & POI search ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: "0.002",
            currency: "USDC",
            network: "eip155:8453",
            payTo: PAY_TO_ADDRESS,
            asset: BASE_USDC_ADDRESS,
          },
          parameters: [
            { name: "query", in: "query", required: true, schema: { type: "string", example: DEFAULT_SAMPLE_QUERY } },
            { name: "near", in: "query", required: false, schema: { type: "string", example: "37.7749,-122.4194" } },
            { name: "limit", in: "query", required: false, schema: { type: "integer", example: 8 } },
          ],
          responses: {
            "200": {
              description: "Normalized OpenStreetMap places array with SHA-256 receipt",
              content: { "application/json": { example: getSamplePlaces() } },
            },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/api/weather/now": {
        get: {
          summary: "Global current weather, 7-day forecast & US AQI ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: "0.002",
            currency: "USDC",
            network: "eip155:8453",
            payTo: PAY_TO_ADDRESS,
            asset: BASE_USDC_ADDRESS,
          },
          parameters: [
            { name: "city", in: "query", required: false, schema: { type: "string", example: DEFAULT_SAMPLE_CITY } },
            { name: "lat", in: "query", required: false, schema: { type: "number" } },
            { name: "lon", in: "query", required: false, schema: { type: "number" } },
            { name: "days", in: "query", required: false, schema: { type: "integer", example: 5 } },
          ],
          responses: {
            "200": {
              description: "Current weather, daily forecast, US AQI & SHA-256 receipt",
              content: { "application/json": { example: getSampleWeather() } },
            },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
      "/api/geo/matrix": {
        post: {
          summary: "Multi-city geocode, Haversine distance & timezone matrix ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: "0.002",
            currency: "USDC",
            network: "eip155:8453",
            payTo: PAY_TO_ADDRESS,
            asset: BASE_USDC_ADDRESS,
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["locations"],
                  properties: {
                    locations: {
                      type: "array",
                      items: { type: "string" },
                      example: DEFAULT_SAMPLE_MATRIX,
                    },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Geocoded points, pairwise distances, bearings & timezone deltas",
              content: { "application/json": { example: getSampleMatrix() } },
            },
            "402": { description: "x402 Payment Required" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key Local Business Search (OSM Photon + Nominatim), Global Weather & US AQI (Open-Meteo), and Haversine Geo-Distance Matrix API + MCP.

## Endpoints
- Free Health: ${baseUrl}/api/health
- Free Live Preview: ${baseUrl}/api/preview?mode=places&query=specialty+coffee+San+Francisco
- Free Samples: ${baseUrl}/api/sample/places | ${baseUrl}/api/sample/weather | ${baseUrl}/api/sample/matrix
- Paid x402 Local Places ($0.002 Base USDC): ${baseUrl}/api/places/search?query=specialty+coffee+San+Francisco
- Paid x402 Global Weather & AQI ($0.002 Base USDC): ${baseUrl}/api/weather/now?city=Tokyo
- Paid x402 Geo Distance Matrix ($0.002 Base USDC): ${baseUrl}/api/geo/matrix (POST {"locations":["Tokyo","Singapore","San Francisco"]})
- Streamable HTTP MCP: ${baseUrl}/mcp
- Discovery: ${baseUrl}/.well-known/x402.json | ${baseUrl}/.well-known/mcp.json | ${baseUrl}/openapi.json

## Self-Hostable Kit & Payments
- $19 PlacePulse Geo & Weather Kit (8 files): ${baseUrl}/#pro-kit
- $59 Sovereign AI Bundle: ${HUB_URL}
- Payment Portal: ${PAYMENT_PORTAL} (gewenbo.eth / ${PAY_TO_ADDRESS})
`;
}
