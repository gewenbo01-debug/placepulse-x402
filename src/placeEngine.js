/**
 * Zero-API-key Local Business & Places Search, Open-Meteo Weather/AQI, and Geo-Distance Matrix Engine.
 */

import crypto from "node:crypto";
import {
  DEFAULT_SAMPLE_CITY,
  DEFAULT_SAMPLE_MATRIX,
  DEFAULT_SAMPLE_QUERY,
} from "./config.js";

const CACHE_TTL_MS = 120_000;
const cache = new Map();

const WMO_LABELS = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow fall",
  73: "Moderate snow fall",
  75: "Heavy snow fall",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};

function getCached(key) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.exp) {
    cache.delete(key);
    return null;
  }
  return hit.value;
}

function setCached(key, value) {
  if (cache.size > 400) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, exp: Date.now() + CACHE_TTL_MS });
  return value;
}

export function sha256Hex(obj) {
  return crypto.createHash("sha256").update(JSON.stringify(obj)).digest("hex");
}

export function wmoLabel(code) {
  const n = Number(code);
  return WMO_LABELS[n] || `WMO-${n}`;
}

export function aqiCategory(aqi) {
  if (aqi == null || !Number.isFinite(Number(aqi))) return "UNKNOWN";
  const v = Number(aqi);
  if (v <= 50) return "GOOD";
  if (v <= 100) return "MODERATE";
  if (v <= 150) return "UNHEALTHY_SENSITIVE";
  if (v <= 200) return "UNHEALTHY";
  if (v <= 300) return "VERY_UNHEALTHY";
  return "HAZARDOUS";
}

export function parseCoordPair(val) {
  if (!val) return null;
  const parts = String(val).trim().split(",");
  if (parts.length !== 2) return null;
  const lat = Number(parts[0].trim());
  const lon = Number(parts[1].trim());
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
  return { lat, lon };
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371.0088;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(3));
}

export function initialBearingDeg(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const lam = toRad(lon2 - lon1);
  const y = Math.sin(lam) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(lam);
  return Number(((toDeg(Math.atan2(y, x)) + 360) % 360).toFixed(1));
}

export function compassDirection(deg) {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

export function validatePlaceQuery({ query, near, limit }) {
  const q = String(query || "").trim();
  if (q.length < 2 || q.length > 160) {
    return "Parameter 'query' (or 'q') must be 2–160 characters (e.g. 'specialty coffee San Francisco').";
  }
  if (near && !parseCoordPair(near)) {
    return "Parameter 'near' must be 'lat,lon' within [-90..90,-180..180] (e.g. '37.7749,-122.4194').";
  }
  if (limit !== undefined && limit !== null && limit !== "") {
    const n = Number(limit);
    if (!Number.isInteger(n) || n < 1 || n > 20) {
      return "Parameter 'limit' must be an integer between 1 and 20.";
    }
  }
  return null;
}

export function validateWeatherQuery({ city, lat, lon, days }) {
  const hasCity = typeof city === "string" && city.trim().length >= 2 && city.trim().length <= 120;
  const hasCoords =
    lat !== undefined &&
    lat !== null &&
    lat !== "" &&
    lon !== undefined &&
    lon !== null &&
    lon !== "";
  if (!hasCity && !hasCoords) {
    return "Provide either 'city' (e.g. 'Tokyo') or both 'lat' and 'lon'.";
  }
  if (hasCoords) {
    const la = Number(lat);
    const lo = Number(lon);
    if (!Number.isFinite(la) || la < -90 || la > 90 || !Number.isFinite(lo) || lo < -180 || lo > 180) {
      return "Coordinates 'lat' [-90..90] and 'lon' [-180..180] must be valid finite numbers.";
    }
  }
  if (days !== undefined && days !== null && days !== "") {
    const d = Number(days);
    if (!Number.isInteger(d) || d < 1 || d > 14) {
      return "Parameter 'days' must be an integer between 1 and 14.";
    }
  }
  return null;
}

export function normalizeMatrixLocations({ locations, from, to }) {
  if (Array.isArray(locations)) {
    return locations.map((s) => String(s || "").trim()).filter(Boolean);
  }
  if (typeof locations === "string" && locations.trim()) {
    // Support pipe-separated or semicolon-separated if entries contain lat,lon; otherwise comma-separated city names
    if (locations.includes("|")) {
      return locations.split("|").map((s) => s.trim()).filter(Boolean);
    }
    if (locations.includes(";")) {
      return locations.split(";").map((s) => s.trim()).filter(Boolean);
    }
    return locations.split(",").map((s) => s.trim()).filter(Boolean);
  }
  if (from && to) {
    return [String(from).trim(), String(to).trim()].filter(Boolean);
  }
  return [];
}

export function validateMatrixQuery({ locations, from, to }) {
  const list = normalizeMatrixLocations({ locations, from, to });
  if (list.length < 2 || list.length > 10) {
    return "Provide 2 to 10 locations via 'locations' (array or comma/pipe-separated string) or 'from' + 'to'.";
  }
  for (const item of list) {
    if (item.length < 2 || item.length > 120) {
      return `Invalid location entry: '${item}'`;
    }
  }
  return null;
}

async function fetchJsonWithTimeout(url, { timeoutMs = 6500, fetchImpl = fetch } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetchImpl(url, {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "PlacePulse-x402/1.0 (https://places.psyverse.fun)",
        Accept: "application/json",
      },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status} from ${new URL(url).hostname}`);
    return await resp.json();
  } finally {
    clearTimeout(timer);
  }
}

function normalizePhotonFeature(f, nearCoord) {
  const p = f?.properties || {};
  const coords = f?.geometry?.coordinates || [];
  const lon = Number(coords[0]);
  const lat = Number(coords[1]);
  const addrParts = [
    [p.housenumber, p.street].filter(Boolean).join(" ").trim(),
    p.city || p.town || p.village || p.locality,
    p.state,
    p.postcode,
    p.country,
  ].filter(Boolean);

  const item = {
    name: p.name || p.street || addrParts[0] || "Unnamed place",
    category: [p.osm_key, p.osm_value].filter(Boolean).join(":") || p.type || "place",
    latitude: Number.isFinite(lat) ? Number(lat.toFixed(6)) : null,
    longitude: Number.isFinite(lon) ? Number(lon.toFixed(6)) : null,
    formattedAddress: addrParts.join(", "),
    address: {
      street: [p.housenumber, p.street].filter(Boolean).join(" ").trim() || null,
      city: p.city || p.town || p.village || null,
      state: p.state || null,
      postcode: p.postcode || null,
      country: p.country || null,
      countryCode: p.countrycode ? String(p.countrycode).toUpperCase() : null,
    },
    phone: null,
    website: null,
    openingHours: null,
    osmRef: p.osm_type && p.osm_id ? `${p.osm_type}/${p.osm_id}` : null,
    source: "osm-photon",
  };
  if (nearCoord && item.latitude !== null && item.longitude !== null) {
    item.distanceKm = haversineKm(nearCoord.lat, nearCoord.lon, item.latitude, item.longitude);
  }
  return item;
}

function normalizeNominatimItem(n, nearCoord) {
  const a = n?.address || {};
  const extra = n?.extratags || {};
  const lat = Number(n?.lat);
  const lon = Number(n?.lon);
  const item = {
    name: n?.name || (n?.display_name || "").split(",")[0].trim() || "Unnamed place",
    category: [n?.category, n?.type].filter(Boolean).join(":") || "place",
    latitude: Number.isFinite(lat) ? Number(lat.toFixed(6)) : null,
    longitude: Number.isFinite(lon) ? Number(lon.toFixed(6)) : null,
    formattedAddress: n?.display_name || "",
    address: {
      street: [a.house_number, a.road].filter(Boolean).join(" ").trim() || null,
      city: a.city || a.town || a.village || a.suburb || null,
      state: a.state || null,
      postcode: a.postcode || null,
      country: a.country || null,
      countryCode: a.country_code ? String(a.country_code).toUpperCase() : null,
    },
    phone: extra.phone || extra["contact:phone"] || null,
    website: extra.website || extra["contact:website"] || extra.url || null,
    openingHours: extra.opening_hours || null,
    osmRef: n?.osm_type && n?.osm_id ? `${String(n.osm_type)[0].toUpperCase()}/${n.osm_id}` : null,
    source: "osm-nominatim",
  };
  if (nearCoord && item.latitude !== null && item.longitude !== null) {
    item.distanceKm = haversineKm(nearCoord.lat, nearCoord.lon, item.latitude, item.longitude);
  }
  return item;
}

export async function searchPlaces(
  { query = DEFAULT_SAMPLE_QUERY, city = "", near = "", limit = 8 } = {},
  { fetchImpl = fetch } = {}
) {
  const cleanQuery = [String(query || "").trim(), String(city || "").trim()].filter(Boolean).join(" ");
  const cappedLimit = Math.min(20, Math.max(1, Number(limit || 8)));
  const nearCoord = parseCoordPair(near);
  const cacheKey = `places:${cleanQuery.toLowerCase()}:${near || ""}:${cappedLimit}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const photonParams = new URLSearchParams({ q: cleanQuery, limit: String(cappedLimit), lang: "en" });
  if (nearCoord) {
    photonParams.set("lat", String(nearCoord.lat));
    photonParams.set("lon", String(nearCoord.lon));
  }
  const nomParams = new URLSearchParams({
    q: cleanQuery,
    format: "jsonv2",
    addressdetails: "1",
    extratags: "1",
    limit: String(cappedLimit),
    "accept-language": "en",
  });

  const [photonRes, nomRes] = await Promise.allSettled([
    fetchJsonWithTimeout(`https://photon.komoot.io/api/?${photonParams.toString()}`, { fetchImpl }),
    fetchJsonWithTimeout(`https://nominatim.openstreetmap.org/search?${nomParams.toString()}`, { fetchImpl }),
  ]);

  const merged = [];
  const seen = new Map();

  if (nomRes.status === "fulfilled" && Array.isArray(nomRes.value)) {
    for (const raw of nomRes.value) {
      const item = normalizeNominatimItem(raw, nearCoord);
      const key = `${item.name.toLowerCase()}|${Math.round((item.latitude || 0) * 200)}|${Math.round((item.longitude || 0) * 200)}`;
      if (!seen.has(key)) {
        seen.set(key, merged.length);
        merged.push(item);
      }
    }
  }

  if (photonRes.status === "fulfilled" && Array.isArray(photonRes.value?.features)) {
    for (const feat of photonRes.value.features) {
      const item = normalizePhotonFeature(feat, nearCoord);
      const key = `${item.name.toLowerCase()}|${Math.round((item.latitude || 0) * 200)}|${Math.round((item.longitude || 0) * 200)}`;
      if (seen.has(key)) {
        const idx = seen.get(key);
        const cur = merged[idx];
        if (!cur.formattedAddress && item.formattedAddress) cur.formattedAddress = item.formattedAddress;
        if (!cur.category && item.category) cur.category = item.category;
      } else {
        seen.set(key, merged.length);
        merged.push(item);
      }
    }
  }

  if (merged.length === 0 && photonRes.status === "rejected" && nomRes.status === "rejected") {
    throw new Error("Both OpenStreetMap Photon and Nominatim upstreams failed or timed out.");
  }

  const results = (nearCoord
    ? [...merged].sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9))
    : merged
  ).slice(0, cappedLimit);

  const payload = {
    query: cleanQuery,
    near: nearCoord,
    totalReturned: results.length,
    sources: {
      nominatim: nomRes.status === "fulfilled" ? "ok" : "degraded",
      photon: photonRes.status === "fulfilled" ? "ok" : "degraded",
    },
    places: results,
    fetchedAt: new Date().toISOString(),
  };
  payload.auditReceipt = sha256Hex({
    query: payload.query,
    totalReturned: payload.totalReturned,
    places: payload.places.map((p) => [p.name, p.latitude, p.longitude, p.osmRef]),
  });
  return setCached(cacheKey, payload);
}

export async function geocodeLocation(input, { fetchImpl = fetch } = {}) {
  const coord = parseCoordPair(input);
  if (coord) {
    return {
      query: String(input).trim(),
      name: `${coord.lat.toFixed(4)}, ${coord.lon.toFixed(4)}`,
      latitude: coord.lat,
      longitude: coord.lon,
      country: null,
      countryCode: null,
      timezone: "UTC",
      utcOffsetSeconds: 0,
      elevationM: null,
      population: null,
      source: "coordinates",
    };
  }

  const clean = String(input || "").trim();
  const cacheKey = `geo:${clean.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=1&language=en&format=json`;
  const data = await fetchJsonWithTimeout(url, { fetchImpl });
  const hit = Array.isArray(data?.results) ? data.results[0] : null;
  if (hit) {
    const res = {
      query: clean,
      name: [hit.name, hit.admin1, hit.country].filter(Boolean).join(", "),
      latitude: Number(hit.latitude),
      longitude: Number(hit.longitude),
      country: hit.country || null,
      countryCode: hit.country_code || null,
      timezone: hit.timezone || "UTC",
      utcOffsetSeconds: null,
      elevationM: hit.elevation ?? null,
      population: hit.population ?? null,
      source: "open-meteo-geocoding",
    };
    return setCached(cacheKey, res);
  }

  // Fallback to Photon
  const ph = await fetchJsonWithTimeout(
    `https://photon.komoot.io/api/?q=${encodeURIComponent(clean)}&limit=1&lang=en`,
    { fetchImpl }
  );
  const feat = ph?.features?.[0];
  if (!feat) {
    throw new Error(`Could not geocode location: '${clean}'`);
  }
  const p = feat.properties || {};
  const [lon, lat] = feat.geometry?.coordinates || [];
  const res = {
    query: clean,
    name: [p.name, p.city, p.country].filter(Boolean).join(", ") || clean,
    latitude: Number(lat),
    longitude: Number(lon),
    country: p.country || null,
    countryCode: p.countrycode ? String(p.countrycode).toUpperCase() : null,
    timezone: "UTC",
    utcOffsetSeconds: null,
    elevationM: null,
    population: null,
    source: "osm-photon",
  };
  return setCached(cacheKey, res);
}

export async function getWeatherNow(
  { city = DEFAULT_SAMPLE_CITY, lat = null, lon = null, days = 5 } = {},
  { fetchImpl = fetch } = {}
) {
  const forecastDays = Math.min(14, Math.max(1, Number(days || 5)));
  const location =
    lat !== null && lat !== undefined && lat !== "" && lon !== null && lon !== undefined && lon !== ""
      ? await geocodeLocation(`${lat},${lon}`, { fetchImpl })
      : await geocodeLocation(city, { fetchImpl });

  const cacheKey = `weather:${location.latitude.toFixed(3)}:${location.longitude.toFixed(3)}:${forecastDays}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const forecastUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,uv_index_max` +
    `&forecast_days=${forecastDays}&timezone=auto`;

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&current=us_aqi,pm2_5,pm10`;

  const [wxRes, aqiRes] = await Promise.allSettled([
    fetchJsonWithTimeout(forecastUrl, { fetchImpl }),
    fetchJsonWithTimeout(aqiUrl, { fetchImpl }),
  ]);

  if (wxRes.status !== "fulfilled") {
    throw new Error(`Open-Meteo weather lookup failed: ${wxRes.reason?.message || "unknown error"}`);
  }

  const wx = wxRes.value;
  const cur = wx.current || {};
  const tempC = Number(cur.temperature_2m);
  const tempF = Number.isFinite(tempC) ? Number(((tempC * 9) / 5 + 32).toFixed(1)) : null;
  const windKmh = Number(cur.wind_speed_10m);
  const windMph = Number.isFinite(windKmh) ? Number((windKmh * 0.621371).toFixed(1)) : null;

  const dailyTimes = wx.daily?.time || [];
  const daily = dailyTimes.map((date, idx) => ({
    date,
    condition: wmoLabel(wx.daily?.weather_code?.[idx]),
    weatherCode: wx.daily?.weather_code?.[idx] ?? null,
    tempMaxC: wx.daily?.temperature_2m_max?.[idx] ?? null,
    tempMinC: wx.daily?.temperature_2m_min?.[idx] ?? null,
    precipitationMm: wx.daily?.precipitation_sum?.[idx] ?? null,
    uvIndexMax: wx.daily?.uv_index_max?.[idx] ?? null,
  }));

  const aqiCur = aqiRes.status === "fulfilled" ? aqiRes.value?.current || {} : {};
  const usAqi = aqiCur.us_aqi ?? null;

  const payload = {
    location: {
      query: location.query,
      resolvedName: location.name,
      latitude: wx.latitude ?? location.latitude,
      longitude: wx.longitude ?? location.longitude,
      elevationM: wx.elevation ?? location.elevationM,
      timezone: wx.timezone || location.timezone,
      timezoneAbbreviation: wx.timezone_abbreviation || null,
      utcOffsetSeconds: wx.utc_offset_seconds ?? 0,
    },
    current: {
      observedAt: cur.time || null,
      condition: wmoLabel(cur.weather_code),
      weatherCode: cur.weather_code ?? null,
      isDay: cur.is_day === 1,
      temperatureC: cur.temperature_2m ?? null,
      temperatureF: tempF,
      apparentTemperatureC: cur.apparent_temperature ?? null,
      humidityPct: cur.relative_humidity_2m ?? null,
      precipitationMm: cur.precipitation ?? null,
      windSpeedKmh: cur.wind_speed_10m ?? null,
      windSpeedMph: windMph,
      windDirectionDeg: cur.wind_direction_10m ?? null,
    },
    airQuality: {
      usAqi,
      category: aqiCategory(usAqi),
      pm25: aqiCur.pm2_5 ?? null,
      pm10: aqiCur.pm10 ?? null,
    },
    forecastDays: daily,
    source: "open-meteo",
    fetchedAt: new Date().toISOString(),
  };
  payload.auditReceipt = sha256Hex({
    loc: payload.location,
    current: payload.current,
    airQuality: payload.airQuality,
  });
  return setCached(cacheKey, payload);
}

export async function computeGeoMatrix(
  { locations = DEFAULT_SAMPLE_MATRIX, from = "", to = "" } = {},
  { fetchImpl = fetch } = {}
) {
  const list = normalizeMatrixLocations({ locations, from, to });
  const cacheKey = `matrix:${list.map((s) => s.toLowerCase()).join("|")}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const resolved = await Promise.all(
    list.map(async (item) => {
      const geo = await geocodeLocation(item, { fetchImpl });
      try {
        const tzInfo = await fetchJsonWithTimeout(
          `https://api.open-meteo.com/v1/forecast?latitude=${geo.latitude}&longitude=${geo.longitude}&current=temperature_2m&timezone=auto&forecast_days=1`,
          { timeoutMs: 4500, fetchImpl }
        );
        return {
          ...geo,
          timezone: tzInfo.timezone || geo.timezone,
          utcOffsetSeconds: tzInfo.utc_offset_seconds ?? geo.utcOffsetSeconds ?? 0,
        };
      } catch {
        return { ...geo, utcOffsetSeconds: geo.utcOffsetSeconds ?? 0 };
      }
    })
  );

  const legs = [];
  for (let i = 0; i < resolved.length; i++) {
    for (let j = i + 1; j < resolved.length; j++) {
      const a = resolved[i];
      const b = resolved[j];
      const distanceKm = haversineKm(a.latitude, a.longitude, b.latitude, b.longitude);
      const distanceMiles = Number((distanceKm * 0.621371).toFixed(3));
      const bearingDeg = initialBearingDeg(a.latitude, a.longitude, b.latitude, b.longitude);
      const utcOffsetDeltaHours = Number(
        (((b.utcOffsetSeconds ?? 0) - (a.utcOffsetSeconds ?? 0)) / 3600).toFixed(2)
      );
      legs.push({
        from: a.name,
        to: b.name,
        distanceKm,
        distanceMiles,
        bearingDeg,
        compass: compassDirection(bearingDeg),
        estFlightHours: Number((distanceKm / 800).toFixed(2)),
        estRoadKm: Number((distanceKm * 1.28).toFixed(2)),
        utcOffsetDeltaHours,
      });
    }
  }

  const payload = {
    pointCount: resolved.length,
    legCount: legs.length,
    points: resolved,
    legs,
    computedAt: new Date().toISOString(),
  };
  payload.auditReceipt = sha256Hex({
    points: resolved.map((p) => [p.name, p.latitude, p.longitude]),
    legs,
  });
  return setCached(cacheKey, payload);
}

export function getSamplePlaces() {
  const sample = {
    sample: true,
    query: DEFAULT_SAMPLE_QUERY,
    near: { lat: 37.7749, lon: -122.4194 },
    totalReturned: 2,
    sources: { nominatim: "calibrated-sample", photon: "calibrated-sample" },
    places: [
      {
        name: "Sightglass Coffee",
        category: "amenity:cafe",
        latitude: 37.776942,
        longitude: -122.408588,
        formattedAddress: "270 7th Street, San Francisco, CA 94103, United States",
        address: {
          street: "270 7th Street",
          city: "San Francisco",
          state: "California",
          postcode: "94103",
          country: "United States",
          countryCode: "US",
        },
        phone: "+1-415-861-1313",
        website: "https://sightglasscoffee.com",
        openingHours: "Mo-Su 07:00-17:00",
        osmRef: "N/1836539219",
        distanceKm: 0.982,
        source: "osm-nominatim",
      },
      {
        name: "Four Barrel Coffee",
        category: "amenity:cafe",
        latitude: 37.767016,
        longitude: -122.421942,
        formattedAddress: "375 Valencia Street, San Francisco, CA 94103, United States",
        address: {
          street: "375 Valencia Street",
          city: "San Francisco",
          state: "California",
          postcode: "94103",
          country: "United States",
          countryCode: "US",
        },
        phone: "+1-415-252-0800",
        website: "https://www.fourbarrelcoffee.com",
        openingHours: "Mo-Su 07:00-19:00",
        osmRef: "N/2458192011",
        distanceKm: 0.903,
        source: "osm-nominatim",
      },
    ],
  };
  sample.auditReceipt = sha256Hex({ query: sample.query, places: sample.places });
  return sample;
}

export function getSampleWeather() {
  const sample = {
    sample: true,
    location: {
      query: DEFAULT_SAMPLE_CITY,
      resolvedName: "Tokyo, Tokyo, Japan",
      latitude: 35.6895,
      longitude: 139.6917,
      elevationM: 44,
      timezone: "Asia/Tokyo",
      timezoneAbbreviation: "GMT+9",
      utcOffsetSeconds: 32400,
    },
    current: {
      observedAt: "2026-12-12T20:45",
      condition: "Mainly clear",
      weatherCode: 1,
      isDay: false,
      temperatureC: 11.4,
      temperatureF: 52.5,
      apparentTemperatureC: 9.8,
      humidityPct: 58,
      precipitationMm: 0,
      windSpeedKmh: 9.2,
      windSpeedMph: 5.7,
      windDirectionDeg: 315,
    },
    airQuality: {
      usAqi: 28,
      category: "GOOD",
      pm25: 6.4,
      pm10: 11.2,
    },
    forecastDays: [
      { date: "2026-12-12", condition: "Mainly clear", weatherCode: 1, tempMaxC: 14.2, tempMinC: 6.8, precipitationMm: 0, uvIndexMax: 3.1 },
      { date: "2026-12-13", condition: "Partly cloudy", weatherCode: 2, tempMaxC: 15.0, tempMinC: 7.4, precipitationMm: 0.2, uvIndexMax: 2.9 },
    ],
    source: "open-meteo",
  };
  sample.auditReceipt = sha256Hex({ loc: sample.location, current: sample.current });
  return sample;
}

export function getSampleMatrix() {
  const points = [
    { query: "Tokyo", name: "Tokyo, Tokyo, Japan", latitude: 35.6895, longitude: 139.6917, timezone: "Asia/Tokyo", utcOffsetSeconds: 32400 },
    { query: "Singapore", name: "Singapore, Singapore", latitude: 1.2897, longitude: 103.8501, timezone: "Asia/Singapore", utcOffsetSeconds: 28800 },
    { query: "San Francisco", name: "San Francisco, California, United States", latitude: 37.7749, longitude: -122.4194, timezone: "America/Los_Angeles", utcOffsetSeconds: -28800 },
  ];
  const legs = [
    {
      from: points[0].name,
      to: points[1].name,
      distanceKm: haversineKm(points[0].latitude, points[0].longitude, points[1].latitude, points[1].longitude),
      distanceMiles: Number((haversineKm(points[0].latitude, points[0].longitude, points[1].latitude, points[1].longitude) * 0.621371).toFixed(3)),
      bearingDeg: initialBearingDeg(points[0].latitude, points[0].longitude, points[1].latitude, points[1].longitude),
      compass: compassDirection(initialBearingDeg(points[0].latitude, points[0].longitude, points[1].latitude, points[1].longitude)),
      estFlightHours: 6.64,
      estRoadKm: 6800.4,
      utcOffsetDeltaHours: -1,
    },
    {
      from: points[0].name,
      to: points[2].name,
      distanceKm: haversineKm(points[0].latitude, points[0].longitude, points[2].latitude, points[2].longitude),
      distanceMiles: Number((haversineKm(points[0].latitude, points[0].longitude, points[2].latitude, points[2].longitude) * 0.621371).toFixed(3)),
      bearingDeg: initialBearingDeg(points[0].latitude, points[0].longitude, points[2].latitude, points[2].longitude),
      compass: compassDirection(initialBearingDeg(points[0].latitude, points[0].longitude, points[2].latitude, points[2].longitude)),
      estFlightHours: 10.35,
      estRoadKm: 10599.2,
      utcOffsetDeltaHours: -17,
    },
  ];
  return {
    sample: true,
    pointCount: 3,
    legCount: 2,
    points,
    legs,
    auditReceipt: sha256Hex({ points, legs }),
  };
}
