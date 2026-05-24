/**
 * Vercel Serverless Function — POST /api/analyse
 *
 * Accepts { companyName, csrText } from the frontend.
 * Constructs the full LLM prompt server-side.
 * Calls Google Gemini via the @google/genai SDK.
 * Returns the parsed JSON analysis directly.
 *
 * Environment variables:
 *   GEMINI_API_KEY  — Required. Your Google Gemini API key.
 *   GEMINI_MODEL    — Optional. Defaults to "gemini-2.5-flash".
 */

import { GoogleGenAI } from "@google/genai";

/* ── helpers ───────────────────────────────────────────────────── */

function countWords(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function stripMarkdownFences(raw) {
  let cleaned = String(raw || "").trim();
  cleaned = cleaned.replace(/^```(?:json|JSON)?\s*/u, "");
  cleaned = cleaned.replace(/\s*```$/u, "");
  cleaned = cleaned.trim();
  if (/^json\s*\{/iu.test(cleaned)) {
    cleaned = cleaned.replace(/^json\s*/iu, "").trim();
  }
  return cleaned;
}

/* ── prompt construction ───────────────────────────────────────── */

const SYSTEM_INSTRUCTION = `You are an expert in CSR communication analysis and marketing strategy. You evaluate corporate CSR text using a three-layer stakeholder communication framework. You are rigorous, specific, and evidence-based. You only identify markers that are explicitly present in the text — you never infer or assume. Your output is always a valid JSON object with no markdown formatting, no code fences, no preamble, and no text outside the JSON object.`;

function buildUserPrompt(companyName, csrText) {
  const companyLabel =
    companyName && companyName.trim() ? companyName.trim() : "this company";

  return `Analyse the following CSR communication text from ${companyLabel} using the Three-Layer Stakeholder Communication Framework.

LAYER 1 — CREDIBILITY (Investor and ESG Analyst Lens)
This layer asks: Would an investor or ESG analyst find this text believable and evidence-backed?
Look for and list every explicit instance of:
- Quantified outcomes: numbers, percentages, currency figures, measurable results
- Named geographies: specific villages, districts, regions, states
- Named programmes: initiatives with proper names
- Mechanism explained: description of HOW an intervention worked, not just that it happened
- Before-after evidence: explicit comparison of situation before and after intervention
State exactly what is present in the text. State exactly what is absent. Write a specific, actionable recommendation for how this text could be strengthened for investor and ESG stakeholders.

LAYER 2 — RELATABILITY (General Public and Community Lens)
This layer asks: Would a general audience or community member feel connected to this text?
Look for and list every explicit instance of:
- Named beneficiaries: individual names or specifically described groups
- Direct quotes: testimony or speech from beneficiaries or community members
- Human journey: story arc showing struggle, intervention, and transformation
- Local context: region-specific challenges or cultural context acknowledged
- Emotional language: words evoking dignity, hope, struggle, pride, or resilience
State exactly what is present. State exactly what is absent. Write a specific, actionable recommendation for how this text could be strengthened for community and public stakeholders.

LAYER 3 — DISTINCTIVENESS (Brand and Competitor Analyst Lens)
This layer asks: Could only this company have said this, or is it interchangeable with any other company?
Look for and list every explicit instance of:
- Brand values linked: company values or philosophy explicitly connected to CSR
- Industry-specific framing: CSR tied to the nature of this company's specific business
- Unique programme identity: proprietary named programmes belonging only to this company
- Strategic CSR logic: explanation of why this CSR area fits this specific company
- Competitive positioning: claims of being first, largest, most, or uniquely positioned
State exactly what is present. State exactly what is absent. Write a specific, actionable recommendation for how this text could be strengthened as a brand differentiator.

STAKEHOLDER DIFFERENTIATION PROFILE
Write a paragraph of 4 to 5 sentences stating:
- Which stakeholder group this text communicates most effectively to, and why
- Which stakeholder group this text communicates least effectively to, and why
- The single most important communication improvement this company could make

Return your entire response as a single valid JSON object with this exact structure and no other text whatsoever:
{
  "layer1": {
    "title": "Layer 1 — Credibility",
    "stakeholder": "Investor and ESG Analyst Lens",
    "present": ["marker 1", "marker 2"],
    "absent": ["missing marker 1", "missing marker 2"],
    "recommendation": "specific recommendation text"
  },
  "layer2": {
    "title": "Layer 2 — Relatability",
    "stakeholder": "General Public and Community Lens",
    "present": ["marker 1", "marker 2"],
    "absent": ["missing marker 1", "missing marker 2"],
    "recommendation": "specific recommendation text"
  },
  "layer3": {
    "title": "Layer 3 — Distinctiveness",
    "stakeholder": "Brand and Competitor Analyst Lens",
    "present": ["marker 1", "marker 2"],
    "absent": ["missing marker 1", "missing marker 2"],
    "recommendation": "specific recommendation text"
  },
  "profile": {
    "title": "Stakeholder Differentiation Profile",
    "summary": "4 to 5 sentence paragraph"
  }
}

CSR text to analyse:
${csrText}`;
}

/* ── serverless handler ────────────────────────────────────────── */

export default async function handler(req, res) {
  /* ── CORS preflight ── */
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  /* ── Only POST ── */
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  /* ── Validate API key ── */
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error:
        "GEMINI_API_KEY is not configured on the server. Please add it to your environment variables.",
    });
  }

  /* ── Parse and validate request body ── */
  const { companyName, csrText } = req.body || {};

  if (!csrText || typeof csrText !== "string") {
    return res
      .status(400)
      .json({ error: "csrText is required and must be a string." });
  }

  const wordCount = countWords(csrText);
  if (wordCount < 30) {
    return res.status(400).json({
      error: `csrText must contain at least 30 words. Received ${wordCount} words.`,
    });
  }

  /* ── Build prompts ── */
  const userPrompt = buildUserPrompt(companyName, csrText);
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  /* ── Call Gemini ── */
  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
      },
    });

    /* ── Extract model text ── */
    const rawText = response.text;

    if (!rawText || typeof rawText !== "string") {
      return res.status(502).json({
        error: "Gemini returned an empty or invalid response.",
        raw: JSON.stringify(response),
      });
    }

    /* ── Parse JSON ── */
    const cleanedText = stripMarkdownFences(rawText);

    let parsed;
    try {
      parsed = JSON.parse(cleanedText);
    } catch (parseError) {
      return res.status(502).json({
        error: "Failed to parse Gemini JSON response",
        details: parseError.message,
        raw: cleanedText,
      });
    }

    /* ── Return parsed analysis ── */
    return res.status(200).json(parsed);
  } catch (error) {
    const message =
      error.message || "An unknown error occurred while calling Gemini.";
    const status = error.status || 500;

    return res.status(status >= 400 && status < 600 ? status : 502).json({
      error: "Gemini API request failed",
      details: message,
    });
  }
}
