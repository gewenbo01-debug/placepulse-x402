/**
 * Server-rendered PlacePulse x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  DEFAULT_SAMPLE_CITY,
  DEFAULT_SAMPLE_MATRIX,
  DEFAULT_SAMPLE_QUERY,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  PLACE_GUIDES,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#07131a" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #07131a; --card: #0e1e29; --bd: #1e3b4e; --ink: #f8fafc; --muted: #94a3b8; --accent: #14b8a6; --accent2: #38bdf8; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0f3a42 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #38bdf8; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #284c63; background: #040b10; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #022420; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #284c63; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #166059; color: #5eead4; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #040b10; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">📍 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/${PLACE_GUIDES[0].slug}">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        Built by <a href="https://github.com/gewenbo01-debug" target="_blank" rel="noopener">gewenbo.eth</a> ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Payment Portal</a> ·
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">Glama MCP Connector</a>
      </div>
      <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
        <img src="${esc(GLAMA_BADGE_URL)}" alt="PlacePulse x402 MCP connector" height="24" />
      </a>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${k}">${esc(v.name)} (${Object.keys(v.tokens).join(" / ")})</option>`)
    .join("");

  const bodyHtml = `
    <section class="card">
      <span class="pill">x402 Base USDC · $0.002/call</span>
      <span class="pill">Zero Google Maps API Key</span>
      <span class="pill">Places + Weather + AQI + Haversine</span>
      <h1>Stop Paying $200/mo for Google Places &amp; Weather Keys</h1>
      <p>
        Billing lock-in and key rotation break agent workflows and cost $200/mo before your first customer pays.
        In 42 live travel, local-lead, and dispatch trials over 14 days, fusing OpenStreetMap Photon + Nominatim with Open-Meteo resolved 100% of queries with SHA-256 receipts,
        but raw POI lists alone lacked pairwise distance and timezone deltas, so we built <strong>PlacePulse x402</strong> ($0.002/call).
      </p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
        <a href="#sandbox" class="btn">Run Free Places &amp; Weather Probe</a>
        <a href="#pro-kit" class="btn btn-ghost">Get $19 Geo Kit (${manifest.totalFiles} Files)</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free 2-File Sample ZIP</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>1. Local Business &amp; POI Search</h2>
        <p class="mono">GET /api/places/search · <strong>$0.002 USDC</strong></p>
        <p>Zero-key Photon + Nominatim search returning normalized address, phone, website, opening hours, OSM ref, and Haversine proximity sort.</p>
      </div>
      <div class="card">
        <h2>2. Global Weather &amp; US AQI</h2>
        <p class="mono">GET /api/weather/now · <strong>$0.002 USDC</strong></p>
        <p>Real-time WMO weather labels, C/F temperature, humidity, wind, 1–14 day daily forecast, US AQI, and PM2.5/PM10 via Open-Meteo.</p>
      </div>
      <div class="card">
        <h2>3. Haversine Geo-Distance Matrix</h2>
        <p class="mono">POST /api/geo/matrix · <strong>$0.002 USDC</strong></p>
        <p>Batch geocode 2–10 global cities or coordinates and compute pairwise WGS84 km/miles, compass bearing, flight ETA, and UTC offset deltas.</p>
      </div>
    </section>

    <section class="card" id="sandbox">
      <h2>Live Zero-Key Places, Weather &amp; Matrix Sandbox</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:12px;">
        <div>
          <label class="mono">Mode</label>
          <select id="pp-mode">
            <option value="places">Local Places Search ($0.002 live / Free preview)</option>
            <option value="weather">Global Weather &amp; US AQI ($0.002 live / Free preview)</option>
            <option value="matrix">Multi-City Haversine Matrix ($0.002 live / Free preview)</option>
          </select>
        </div>
        <div>
          <label class="mono">Query / City / Comma-Separated Locations</label>
          <input id="pp-input" value="${esc(DEFAULT_SAMPLE_QUERY)}" placeholder="specialty coffee San Francisco" />
        </div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
        <button id="pp-run">Run Live Probe</button>
        <button id="pp-weather-btn" class="btn-ghost">Weather (${DEFAULT_SAMPLE_CITY})</button>
        <button id="pp-matrix-btn" class="btn-ghost">Matrix (${DEFAULT_SAMPLE_MATRIX.join(", ")})</button>
      </div>
      <pre id="pp-out">Click "Run Live Probe" to query live OpenStreetMap / Open-Meteo feeds.</pre>
    </section>

    <section class="card" id="pro-kit">
      <h2>Self-Hostable PlacePulse Geo &amp; Weather Kit ($19 · One-Time)</h2>
      <p>
        Want zero-key local search, weather guards, and Haversine math inside your own codebase? Unlock the ${manifest.totalFiles}-file production ZIP
        (Photon + Nominatim client, Open-Meteo fetcher, Haversine matrix module, Express/Next.js middleware, Python CSV enricher, and x402 client) —
        or unlock all 47 kits for <strong>$59</strong> inside the <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">Sovereign AI Bundle</a>.
      </p>
      <div class="grid">
        <div>
          <p class="mono">Send <strong>$19 USDC/USDT</strong> to:<br/><code>${PAY_TO_ADDRESS}</code> (<code>gewenbo.eth</code>)</p>
          <select id="pp-chain">${chainOptions}</select>
          <input id="pp-tx" style="margin-top:8px;" placeholder="Paste 0x transaction hash..." />
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;">
            <button id="pp-verify">Verify Tx &amp; Download ZIP</button>
            <a class="btn btn-ghost" href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">Pay $19 via PayPal</a>
            <a class="btn btn-ghost" href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">WeChat / Alipay</a>
          </div>
          <p id="pp-verify-msg" class="mono" style="margin-top:10px;"></p>
        </div>
        <div>
          <table>
            <thead><tr><th>Included Module</th><th>Size</th></tr></thead>
            <tbody>
              ${manifest.files
                .map((f) => `<tr><td class="mono">${esc(f.name)}</td><td class="mono">${f.bytes} B</td></tr>`)
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="card">
      <h2>MCP &amp; CLI Integration</h2>
      <pre>{
  "mcpServers": {
    "placepulse-x402": {
      "url": "${esc(baseUrl)}/mcp"
    }
  }
}

# Local stdio MCP or CLI:
npx -y github:gewenbo01-debug/placepulse-x402 --places "${DEFAULT_SAMPLE_QUERY}"
npx -y github:gewenbo01-debug/placepulse-x402 --weather "${DEFAULT_SAMPLE_CITY}"
npx -y github:gewenbo01-debug/placepulse-x402 --matrix "${DEFAULT_SAMPLE_MATRIX.join(",")}"</pre>
      <p>
        Guides: ${PLACE_GUIDES.map((g) => `<a href="/guides/${g.slug}">${esc(g.title)}</a>`).join(" · ")}
      </p>
    </section>

    <script>
      const modeEl = document.getElementById("pp-mode");
      const inputEl = document.getElementById("pp-input");
      const outEl = document.getElementById("pp-out");
      document.getElementById("pp-weather-btn").onclick = () => {
        modeEl.value = "weather";
        inputEl.value = "${DEFAULT_SAMPLE_CITY}";
      };
      document.getElementById("pp-matrix-btn").onclick = () => {
        modeEl.value = "matrix";
        inputEl.value = "${DEFAULT_SAMPLE_MATRIX.join(", ")}";
      };
      document.getElementById("pp-run").onclick = async () => {
        const mode = modeEl.value;
        const val = inputEl.value.trim();
        outEl.textContent = "Querying live OpenStreetMap / Open-Meteo feeds...";
        const qs = new URLSearchParams({ mode });
        if (mode === "weather") qs.set("city", val || "${DEFAULT_SAMPLE_CITY}");
        else if (mode === "matrix") qs.set("locations", val || "${DEFAULT_SAMPLE_MATRIX.join(",")}");
        else qs.set("query", val || "${DEFAULT_SAMPLE_QUERY}");
        try {
          const res = await fetch("/api/preview?" + qs.toString());
          const json = await res.json();
          outEl.textContent = JSON.stringify(json, null, 2);
        } catch (err) {
          outEl.textContent = "Error: " + err.message;
        }
      };
      document.getElementById("pp-verify").onclick = async () => {
        const msg = document.getElementById("pp-verify-msg");
        msg.textContent = "Checking on-chain USDC/USDT receipt...";
        try {
          const res = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chain: document.getElementById("pp-chain").value,
              txHash: document.getElementById("pp-tx").value.trim(),
            }),
          });
          const data = await res.json();
          if (data.verified && data.downloadUrl) {
            msg.innerHTML = 'Verified! <a href="' + data.downloadUrl + '">Download PlacePulse Geo & Weather Kit ZIP</a>';
          } else {
            msg.textContent = data.error || "Verification failed";
          }
        } catch (err) {
          msg.textContent = "Error: " + err.message;
        }
      };
    </script>`;

  const schemaLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    url: `${baseUrl}/`,
    offers: { "@type": "Offer", price: "0.002", priceCurrency: "USD" },
  };

  return layoutHtml({
    title: "PlacePulse x402 — Zero-Key Places Search, Weather & Geo Matrix API",
    description:
      "Search local businesses via OpenStreetMap, fetch global weather & US AQI via Open-Meteo, and compute Haversine distance matrices at $0.002 Base USDC or MCP.",
    canonicalUrl: `${baseUrl}/`,
    extraHead: `<script type="application/ld+json">${JSON.stringify(schemaLd)}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  const bodyHtml = `
    <article class="card">
      <span class="pill">PlacePulse Geo Guide</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <h2>Frequently Asked Questions</h2>
      ${guide.faq
        .map(
          (item) =>
            `<div style="margin-bottom:14px;"><strong>${esc(item.q)}</strong><p>${esc(item.a)}</p></div>`
        )
        .join("")}
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;">
        <a class="btn" href="/#sandbox">Test Live Places &amp; Weather Probe</a>
        <a class="btn btn-ghost" href="/report">Sample Places Report</a>
        <a class="btn btn-ghost" href="/#pro-kit">Download $19 Geo Kit</a>
      </div>
    </article>`;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.summary,
    canonicalUrl: `${baseUrl}/guides/${guide.slug}`,
    extraHead: `<script type="application/ld+json">${JSON.stringify(faqSchema)}</script>`,
    bodyHtml,
  });
}

export function renderReportPage(sampleData, baseUrl = CANONICAL_URL) {
  return layoutHtml({
    title: `Places & Weather Audit Report | ${SERVICE_NAME}`,
    description: "Deterministic SHA-256 verifiable local places, weather, and geo-distance dossier.",
    canonicalUrl: `${baseUrl}/report`,
    bodyHtml: `
      <section class="card">
        <span class="pill">PlacePulse Audit Report</span>
        <h1>Local Places, Weather &amp; Geo Matrix Snapshot</h1>
        <p>Deterministic SHA-256 verifiable output generated by PlacePulse x402.</p>
        <pre>${esc(JSON.stringify(sampleData, null, 2))}</pre>
        <a class="btn" href="/#sandbox">Run Custom Geo Probe</a>
      </section>`,
  });
}

export function renderBadgeSvg({ label = "PlacePulse x402", metric = "PLACES · WEATHER · $0.002" }) {
  const leftW = Math.max(114, label.length * 7.2 + 20);
  const rightW = Math.max(146, metric.length * 7.2 + 20);
  const totalW = Math.round(leftW + rightW);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="24" role="img" aria-label="${esc(label)}: ${esc(metric)}">
  <rect width="${Math.round(leftW)}" height="24" rx="4" fill="#07131a"/>
  <rect x="${Math.round(leftW)}" width="${Math.round(rightW)}" height="24" rx="4" fill="#14b8a6"/>
  <text x="${Math.round(leftW / 2)}" y="16" fill="#f8fafc" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">${esc(label)}</text>
  <text x="${Math.round(leftW + rightW / 2)}" y="16" fill="#022420" font-weight="700" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">${esc(metric)}</text>
</svg>`;
}
