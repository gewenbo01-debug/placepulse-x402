/**
 * x402 Payment Required (v2 + v1) verification and settlement via PayAI Facilitator on Base Mainnet.
 */

import {
  BASE_USDC_ADDRESS,
  DEFAULT_SAMPLE_CITY,
  DEFAULT_SAMPLE_MATRIX,
  DEFAULT_SAMPLE_QUERY,
  FACILITATOR_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
} from "./config.js";
import { getSamplePlaces } from "./placeEngine.js";

export function buildPaymentRequirements({ amountAtomic, resourceUrl, description }) {
  return {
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
  };
}

export function buildPaymentRequiredBody({
  amountAtomic,
  resourceUrl,
  description,
  bazaarMeta = null,
}) {
  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });
  const priceUsd = (Number(amountAtomic) / 1e6).toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
  const method = bazaarMeta?.method || "GET";
  const queryParams = bazaarMeta?.queryParams || {};
  const outputExample = bazaarMeta?.outputExample || getSamplePlaces();

  return {
    x402Version: 2,
    error: "Payment Required",
    message: `This endpoint requires $${priceUsd} USDC on Base (eip155:8453) via x402.`,
    resource: {
      url: resourceUrl,
      description,
      mimeType: "application/json",
    },
    accepts: [requirements],
    extensions: {
      bazaar: {
        name: "PlacePulse x402",
        discoverable: true,
        category: "data",
        tags: ["places", "local-business", "weather", "geocoding", "haversine", "openstreetmap", "x402"],
        info: {
          input: {
            type: "http",
            method,
            ...(method === "GET" ? { queryParams } : { bodyParams: bazaarMeta?.bodyParams || {} }),
            headers: {
              "PAYMENT-SIGNATURE": "x402 EIP-3009 USDC payment signature (Base mainnet)",
            },
          },
          output: {
            type: "json",
            example: outputExample,
          },
        },
        schema: {
          $schema: "https://json-schema.org/draft/2020-12/schema",
          type: "object",
          properties: {
            input: {
              type: "object",
              properties: {
                method: { type: "string", const: method },
                ...(method === "GET"
                  ? {
                      queryParams: {
                        type: "object",
                        properties: {
                          query: { type: "string", example: DEFAULT_SAMPLE_QUERY },
                          city: { type: "string", example: DEFAULT_SAMPLE_CITY },
                        },
                      },
                    }
                  : {
                      body: {
                        type: "object",
                        properties: {
                          locations: {
                            type: "array",
                            items: { type: "string" },
                            example: DEFAULT_SAMPLE_MATRIX,
                          },
                        },
                        required: ["locations"],
                      },
                    }),
              },
              required: method === "GET" ? ["method", "queryParams"] : ["method", "body"],
            },
            output: {
              type: "object",
              properties: {
                type: { type: "string", const: "json" },
                example: { type: "object" },
              },
              required: ["type"],
            },
          },
          required: ["input", "output"],
        },
      },
    },
    human_fallback: {
      payment_portal: PAYMENT_PORTAL,
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      note: "For the $19 PlacePulse Geo & Weather Kit ZIP, verify txHash on-chain or visit psyverse.fun/payment.",
    },
  };
}

export function encodeBase64Json(obj) {
  return Buffer.from(JSON.stringify(obj), "utf8").toString("base64");
}

export function buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }) {
  return encodeBase64Json({
    x402Version: 2,
    accepts: [buildPaymentRequirements({ amountAtomic, resourceUrl, description })],
  });
}

export function extractPaymentHeader(headers = {}) {
  const lower = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [String(k).toLowerCase(), v])
  );
  return lower["payment-signature"] || lower["x-payment"] || "";
}

export function decodePaymentPayload(rawHeader) {
  if (!rawHeader) return null;
  const trimmed = String(rawHeader).trim();
  try {
    if (trimmed.startsWith("{")) return JSON.parse(trimmed);
    const decoded = Buffer.from(trimmed, "base64").toString("utf8");
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export async function verifyAndSettleX402({
  paymentPayload,
  amountAtomic,
  resourceUrl,
  description,
  fetchImpl = fetch,
}) {
  const decoded =
    typeof paymentPayload === "string" ? decodePaymentPayload(paymentPayload) : paymentPayload;
  if (!decoded || typeof decoded !== "object") {
    return { ok: false, reason: "Invalid payment signature payload (expected JSON or Base64 JSON)." };
  }

  const normalizedPayload =
    decoded.x402Version === 2 && !decoded.accepted
      ? {
          ...decoded,
          accepted: buildPaymentRequirements({ amountAtomic, resourceUrl, description }),
        }
      : decoded;

  const requirements = buildPaymentRequirements({ amountAtomic, resourceUrl, description });

  try {
    const verifyResp = await fetchImpl(`${FACILITATOR_URL}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        x402Version: normalizedPayload.x402Version || 2,
        paymentPayload: normalizedPayload,
        paymentRequirements: requirements,
      }),
    });
    const verifyData = await verifyResp.json().catch(() => ({}));
    if (!verifyResp.ok || verifyData.isValid === false) {
      return {
        ok: false,
        reason: verifyData.invalidReason || verifyData.error || `Facilitator verify HTTP ${verifyResp.status}`,
      };
    }

    const settleResp = await fetchImpl(`${FACILITATOR_URL}/settle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        x402Version: normalizedPayload.x402Version || 2,
        paymentPayload: normalizedPayload,
        paymentRequirements: requirements,
      }),
    });
    const settleData = await settleResp.json().catch(() => ({}));
    if (!settleResp.ok || settleData.success === false) {
      return {
        ok: false,
        reason: settleData.errorReason || settleData.error || `Facilitator settle HTTP ${settleResp.status}`,
      };
    }

    return {
      ok: true,
      payer: verifyData.payer || settleData.payer || null,
      settlement: settleData,
    };
  } catch (err) {
    return { ok: false, reason: err?.message || "Facilitator request failed" };
  }
}
