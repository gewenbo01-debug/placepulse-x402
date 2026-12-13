# PlacePulse x402 · Global Places, Weather & Geo-Distance Matrix API

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-placepulse-x402-9c53ee0e/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-placepulse-x402-9c53ee0e)

Zero-API-key local business & POI search (Photon + Nominatim OpenStreetMap), real-time weather/7-day forecast + US AQI (Open-Meteo), and multi-point Haversine distance/bearing/timezone matrix with SHA-256 audit receipts.

## Endpoints

- `GET/POST /api/places/search` — Local business & POI search (`$0.002` Base USDC via x402)
- `GET/POST /api/weather/now` — Global current weather, 7-day forecast & US AQI (`$0.002` Base USDC via x402)
- `GET/POST /api/geo/matrix` — Multi-city geocode, Haversine km/mi, bearing & timezone delta (`$0.002` Base USDC via x402)
- `GET /api/preview` — Free live sandbox probe
- `GET /api/sample/places|weather|matrix` — Free calibrated JSON samples
- `POST /mcp` — Streamable HTTP MCP endpoint (`6` read-only annotated tools)

## CLI & Local stdio MCP

```bash
npx -y github:gewenbo01-debug/placepulse-x402 --sample
npx -y github:gewenbo01-debug/placepulse-x402 --places "coffee San Francisco"
npx -y github:gewenbo01-debug/placepulse-x402 --weather "Tokyo"
npx -y github:gewenbo01-debug/placepulse-x402 --matrix "Tokyo,Singapore,San Francisco"
npx -y github:gewenbo01-debug/placepulse-x402 --stdio
```

## Links

- **Live:** [places.psyverse.fun](https://places.psyverse.fun)
- **Bundle Hub:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **Payment Portal:** [psyverse.fun/payment](https://psyverse.fun/payment)
- **GitHub:** [github.com/gewenbo01-debug/placepulse-x402](https://github.com/gewenbo01-debug/placepulse-x402)
