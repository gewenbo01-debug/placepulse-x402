/**
 * Core configuration for PlacePulse x402.
 */

export const SERVICE_ID = "placepulse-x402";
export const SERVICE_NAME = "PlacePulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://places.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/placepulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/placepulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/placepulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.PLACEPULSE_LICENSE_SECRET || "placepulse-x402-geo-kit-secret-2026";

export const PRICING = {
  placesAtomic: "2000", // $0.002 USDC on Base
  weatherAtomic: "2000", // $0.002 USDC on Base
  matrixAtomic: "2000", // $0.002 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const DEFAULT_SAMPLE_QUERY = "specialty coffee San Francisco";
export const DEFAULT_SAMPLE_CITY = "Tokyo";
export const DEFAULT_SAMPLE_MATRIX = ["Tokyo", "Singapore", "San Francisco"];

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: [
      "https://mainnet.base.org",
      "https://base-rpc.publicnode.com",
      "https://1rpc.io/base",
    ],
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: [
      "https://arb1.arbitrum.io/rpc",
      "https://arbitrum-one-rpc.publicnode.com",
      "https://1rpc.io/arb",
    ],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: [
      "https://mainnet.optimism.io",
      "https://optimism-rpc.publicnode.com",
      "https://1rpc.io/op",
    ],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: [
      "https://polygon-bor-rpc.publicnode.com",
      "https://1rpc.io/matic",
      "https://polygon-rpc.com",
    ],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: [
      "https://ethereum-rpc.publicnode.com",
      "https://1rpc.io/eth",
      "https://cloudflare-eth.com",
    ],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const PLACE_GUIDES = [
  {
    slug: "google-places-api-free-alternative-osm",
    title: "Google Places API Alternative Without $200/mo Billing or Key Rotation",
    summary:
      "How AI agents search local businesses, cafes, coordinates, phone numbers, and opening hours via OpenStreetMap Photon + Nominatim at $0.002 per call.",
    faq: [
      {
        q: "Does PlacePulse require a Google Maps or Mapbox API key?",
        a: "No. PlacePulse fuses OpenStreetMap Photon and Nominatim with Open-Meteo geocoding and weather feeds with zero API keys or billing credit cards.",
      },
      {
        q: "Are empty or malformed queries charged?",
        a: "No. Queries shorter than 2 characters or invalid latitude/longitude coordinates fail fast with HTTP 400 validation before x402 settlement.",
      },
    ],
  },
  {
    slug: "open-meteo-weather-aqi-api-for-agents",
    title: "Real-Time Global Weather, 7-Day Forecast & US AQI API for AI Agents ($0.002)",
    summary:
      "Replace $0.01/call weather wrappers and $40/mo SaaS keys with calibrated WMO conditions, temperature, wind, precipitation, and air quality in one call.",
    faq: [
      {
        q: "What data is returned by /api/weather/now?",
        a: "Current temperature, feels-like temperature, humidity, wind speed, WMO weather label, 7-day daily min/max forecast, US AQI, PM2.5, and local timezone.",
      },
      {
        q: "Can I query by coordinates instead of city name?",
        a: "Yes. Pass ?lat=35.6895&lon=139.6917 or ?city=Tokyo to either the REST endpoint or the get_weather_now MCP tool.",
      },
    ],
  },
  {
    slug: "haversine-geo-distance-timezone-matrix",
    title: "Compute Multi-City Haversine Distance, Bearing & Timezone Matrix in Node.js",
    summary:
      "Deterministic WGS84 great-circle distance, compass bearing, estimated flight time, and UTC offset deltas across up to 10 global locations.",
    faq: [
      {
        q: "How many locations can /api/geo/matrix compare at once?",
        a: "Up to 10 city names or lat,lon coordinates per call, returning geocoded points plus every pairwise route leg.",
      },
      {
        q: "How are UTC offset deltas computed?",
        a: "Each resolved location carries its Open-Meteo IANA timezone and current utc_offset_seconds so scheduling agents see exact hour differences.",
      },
    ],
  },
  {
    slug: "x402-places-weather-mcp-server-guide",
    title: "Connect Claude, Cursor & Travel Agents to Live Places & Weather via MCP",
    summary:
      "Streamable HTTP /mcp endpoint and npx --stdio CLI with 6 read-only annotated tools for local discovery, weather routing, and geo distance.",
    faq: [
      {
        q: "Which MCP tools does PlacePulse expose?",
        a: "PlacePulse exposes search_places, get_weather_now, compute_geo_matrix and their paid x402 counterparts with full readOnlyHint annotations.",
      },
      {
        q: "Can I run PlacePulse offline or in local stdio mode?",
        a: "Yes. Run npx -y github:gewenbo01-debug/placepulse-x402 --sample or --stdio with zero npm dependencies.",
      },
    ],
  },
  {
    slug: "local-business-lead-enrichment-osm-overpass",
    title: "Local Business Lead Enrichment With OpenStreetMap Tags & SHA-256 Receipts",
    summary:
      "Extract structured category, street address, city, postal code, phone, website, and opening hours for local B2B discovery without scraper bans.",
    faq: [
      {
        q: "What fields are normalized per place?",
        a: "Each place normalizes name, category, coordinates, countryCode, formattedAddress, phone, website, openingHours, osmRef, and optional distanceKm.",
      },
      {
        q: "Does PlacePulse include a self-hostable SDK?",
        a: "Yes. The $19 PlacePulse Geo & Weather Kit ZIP bundles Photon/Nominatim clients, Open-Meteo weather guard, Haversine matrix math, and Express/Next.js middleware.",
      },
    ],
  },
];
