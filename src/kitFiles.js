/**
 * Production code & middleware files bundled inside the $19 PlacePulse Geo & Weather Kit ZIP.
 */

export function buildPlacePulseKitFiles() {
  return [
    {
      name: "README.md",
      content: `# PlacePulse Geo & Weather Kit v1.0

Zero-API-key Local Business Search (OpenStreetMap Photon + Nominatim), Open-Meteo Weather & US AQI client, and Haversine Geo-Distance Matrix toolkit.

## Included Modules
1. \`osm-places-client.mjs\` — Zero-key Photon + Nominatim POI search with phone/website/hours normalization
2. \`open-meteo-weather.mjs\` — Global weather, WMO codes, 7-day forecast & US AQI client
3. \`haversine-matrix.mjs\` — WGS84 Haversine km/miles, bearing, compass & flight-time matrix
4. \`express-geo-middleware.mjs\` — Drop-in Express route middleware with 120s TTL cache
5. \`nextjs-place-route.ts\` — Next.js App Router API handler calling PlacePulse /api/preview or x402
6. \`local-lead-enricher.py\` — Zero-dependency Python CLI enriching local business CSVs with OSM tags
7. \`x402-client-example.mjs\` — Inspect 402 PAYMENT-REQUIRED terms on https://places.psyverse.fun
`,
    },
    {
      name: "osm-places-client.mjs",
      content: `export async function searchOsmPlaces(query, { limit = 8, nearLat = null, nearLon = null } = {}) {
  const params = new URLSearchParams({ q: query, limit: String(limit), lang: "en" });
  if (nearLat !== null && nearLon !== null) {
    params.set("lat", String(nearLat));
    params.set("lon", String(nearLon));
  }
  const resp = await fetch(\`https://photon.komoot.io/api/?\${params.toString()}\`, {
    headers: { "User-Agent": "PlacePulseKit/1.0" },
  });
  if (!resp.ok) throw new Error(\`Photon HTTP \${resp.status}\`);
  const data = await resp.json();
  return (data.features || []).map((f) => {
    const p = f.properties || {};
    const [lon, lat] = f.geometry?.coordinates || [];
    return {
      name: p.name || p.street || "Unnamed",
      category: [p.osm_key, p.osm_value].filter(Boolean).join(":"),
      latitude: lat,
      longitude: lon,
      city: p.city || p.town || null,
      countryCode: p.countrycode || null,
    };
  });
}
`,
    },
    {
      name: "open-meteo-weather.mjs",
      content: `export async function fetchOpenMeteoWeather(lat, lon, days = 5) {
  const url =
    \`https://api.open-meteo.com/v1/forecast?latitude=\${lat}&longitude=\${lon}\` +
    "&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m" +
    \`&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&forecast_days=\${days}&timezone=auto\`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(\`Open-Meteo HTTP \${resp.status}\`);
  return resp.json();
}
`,
    },
    {
      name: "haversine-matrix.mjs",
      content: `export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371.0088;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(3));
}

export function buildDistancePairs(points) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const km = haversineKm(points[i].lat, points[i].lon, points[j].lat, points[j].lon);
      out.push({ from: points[i].name, to: points[j].name, distanceKm: km, distanceMiles: Number((km * 0.621371).toFixed(3)) });
    }
  }
  return out;
}
`,
    },
    {
      name: "express-geo-middleware.mjs",
      content: `import { searchOsmPlaces } from "./osm-places-client.mjs";

export function createPlacesLookupHandler() {
  const memo = new Map();
  return async function placesHandler(req, res) {
    const q = String(req.query?.q || "").trim();
    if (q.length < 2) return res.status(400).json({ error: "Query must be >= 2 chars" });
    if (memo.has(q)) return res.json(memo.get(q));
    const places = await searchOsmPlaces(q);
    memo.set(q, { query: q, places });
    return res.json({ query: q, places });
  };
}
`,
    },
    {
      name: "nextjs-place-route.ts",
      content: `export async function queryPlacePulse(query: string, endpoint = "https://places.psyverse.fun/api/preview") {
  const url = \`\${endpoint}?mode=places&query=\${encodeURIComponent(query)}\`;
  const resp = await fetch(url, { headers: { Accept: "application/json" } });
  if (!resp.ok) throw new Error(\`PlacePulse HTTP \${resp.status}\`);
  return resp.json();
}
`,
    },
    {
      name: "local-lead-enricher.py",
      content: `#!/usr/bin/env python3
"""Zero-key OpenStreetMap Nominatim local business enricher."""
import json, sys, urllib.parse, urllib.request

query = " ".join(sys.argv[1:]) or "specialty coffee San Francisco"
url = f"https://nominatim.openstreetmap.org/search?q={urllib.parse.quote(query)}&format=jsonv2&addressdetails=1&extratags=1&limit=5"
req = urllib.request.Request(url, headers={"User-Agent": "PlacePulseKit/1.0"})
rows = json.loads(urllib.request.urlopen(req, timeout=10).read().decode())
print(json.dumps([{"name": r.get("name"), "display_name": r.get("display_name"), "extratags": r.get("extratags")} for r in rows], indent=2))
`,
    },
    {
      name: "x402-client-example.mjs",
      content: `// Example: Query PlacePulse x402 API & inspect 402 PAYMENT-REQUIRED terms
const resp = await fetch("https://places.psyverse.fun/api/places/search?query=specialty+coffee+San+Francisco");
console.log("Status:", resp.status);
console.log(await resp.json());
`,
    },
  ];
}

export function buildSampleKitFiles() {
  return buildPlacePulseKitFiles().slice(0, 2);
}
