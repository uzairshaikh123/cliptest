
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, GeminiConfig } from "../types";

export const analyzeVideoWithGemini = async (config: GeminiConfig): Promise<AnalysisResult> => {
  const { videoUrl, testCases } = config;
  
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!apiKey) {
    throw new Error("Missing API key: set VITE_GEMINI_API_KEY in your environment.");
  }

  if (!videoUrl || typeof videoUrl !== "string") {
    throw new Error("Invalid input: videoUrl must be a non-empty string.");
  }

  const client = new GoogleGenAI({ apiKey });
  
  const activeTests = testCases.filter(t => t.enabled);
  const testListStr = activeTests
    .map(t => `- [ID: ${t.id}] ${t.description} (${t.category})`)
    .join('\n');

  // Ultra-robust YouTube ID extraction
  const extractId = (url: string) => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/i;
    const match = url.match(regex);
    return (match && match[1]) ? match[1] : url;
  };

  const vidId = extractId(videoUrl);

  const systemInstruction = `You are ClipTest AI, an expert video auditor specialized in high-fidelity compliance reports.

CRITICAL GROUNDING PROTOCOL:
1. EXCLUSIVE SOURCE: You MUST use Google Search to find the EXACT information for the YouTube video with ID: ${vidId}.
2. DISREGARD TRAINING BIAS: Do NOT use your general knowledge. Even if you recognize the creator, you MUST verify the specific title and content of the video at ${videoUrl}.
3. ZERO HALLUCINATION: Report only what you find from the search results.
4. DATA VERIFICATION: Confirm the following metadata from search results:
   - Exact Video Title
   - Creator/Channel Name
   - Video Duration
   - Real Description
5. DETAILED PROOF: In the 'summary' field, explicitly mention the exact title and creator you found.
6. AUDIT SCOPE: Perform the requested compliance checks based ONLY on the content discovered for this specific video ID.`;

  const prompt = `URGENT: Verify and Audit the YouTube video: ${videoUrl}

STEPS FOR ANALYSIS:
1. SEARCH: Find information about YouTube video ID ${vidId} to get its REAL title, creator, and duration.
2. CONTENT ANALYSIS: Identify the specific subject matter of this video.
3. COMPLIANCE SCAN: Run these tests against the content found:
${testListStr}

4. OUTPUT: Provide the risk score, status, and findings in the required JSON format.`;

  const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

  const extractJsonObject = (text: string): string => {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) return "{}";
    return text.slice(start, end + 1);
  };

  const parseRetryDelayMs = (err: unknown): number | undefined => {
    // The SDK often packs structured error JSON into `error.message`.
    const msg = err instanceof Error ? err.message : "";
    try {
      const parsed = JSON.parse(msg) as any;
      const retryDelay = parsed?.error?.details?.find((d: any) => d?.["@type"]?.includes("RetryInfo"))?.retryDelay;
      if (typeof retryDelay === "string") {
        // ex: "7s"
        const m = retryDelay.match(/^(\d+(?:\.\d+)?)s$/);
        if (m) return Math.ceil(Number(m[1]) * 1000);
      }
    } catch {
      // ignore
    }

    // Fallback: extract "Please retry in Xs" from message text.
    const m = msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
    if (m) return Math.ceil(Number(m[1]) * 1000);
    return undefined;
  };

  const isQuotaExceeded = (err: unknown): boolean => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes("RESOURCE_EXHAUSTED") || msg.includes("\"code\":429")) return true;
    return false;
  };

  const isHardZeroQuota = (err: unknown): boolean => {
    const msg = err instanceof Error ? err.message : "";
    try {
      const parsed = JSON.parse(msg) as any;
      const limitZero = typeof parsed?.error?.message === "string" && parsed.error.message.includes("limit: 0");
      return Boolean(limitZero);
    } catch {
      return false;
    }
  };

  try {
    const request = () =>
      client.models.generateContent({
        // Free-tier friendly default model (fast + lowest cost).
        model: "gemini-2.0-flash",
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.1,
          // Reduce token consumption a bit; still enough for structured output.
          maxOutputTokens: 2048,
          // Enable grounding via Search (and URL context as fallback when possible).
          tools: [{ googleSearch: {} }, { urlContext: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              riskScore: { type: Type.INTEGER },
              overallStatus: { type: Type.STRING, enum: ["Safe", "Review Required", "High Risk"] },
              summary: { type: Type.STRING },
              videoMetadata: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  creator: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  description: { type: Type.STRING },
                  publishedAt: { type: Type.STRING, description: "Full ISO 8601 publication date string" }
                },
                required: ["title", "creator", "duration", "description", "publishedAt"]
              },
              testResults: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    testId: { type: Type.STRING },
                    status: { type: Type.STRING, enum: ["Pass", "Fail", "Warning"] },
                    finding: { type: Type.STRING },
                    timestamp: { type: Type.STRING },
                    recommendation: { type: Type.STRING }
                  },
                  required: ["testId", "status", "finding", "timestamp", "recommendation"]
                }
              },
              additionalFindings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    timestamp: { type: Type.STRING },
                    category: { type: Type.STRING },
                    issue: { type: Type.STRING },
                    severity: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
                    recommendation: { type: Type.STRING }
                  },
                  required: ["timestamp", "category", "issue", "severity", "recommendation"]
                }
              }
            },
            required: ["riskScore", "overallStatus", "summary", "videoMetadata", "testResults", "additionalFindings"]
          }
        }
      });

    let response: Awaited<ReturnType<typeof request>> | undefined;
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        response = await request();
        break;
      } catch (err) {
        if (!isQuotaExceeded(err)) throw err;

        // If quota limits are literally 0, retries won't help; fail fast with guidance.
        if (isHardZeroQuota(err)) throw err;

        const retryMs = parseRetryDelayMs(err) ?? Math.min(1000 * attempt * 2, 8000);
        if (attempt === maxAttempts) throw err;
        await sleep(retryMs);
      }
    }

    if (!response) throw new Error("No response received from Gemini API.");

    const rawText = response.text || "";
    const parsed = JSON.parse(extractJsonObject(rawText));
    
    // Check if the title looks like a generic hallucination placeholder
    const title = (parsed.videoMetadata?.title || "").toLowerCase();
    if (!title || title.includes("untitled") || title.includes("example video")) {
      throw new Error("Metadata verification failed: The model returned placeholder data.");
    }

    return parsed as AnalysisResult;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("ClipTest Grounding Error:", error);

    if (isQuotaExceeded(error) && isHardZeroQuota(error)) {
      throw new Error(
        "Gemini quota is not available for this API key/project (free-tier limit is 0). " +
          "Fix: open Google AI Studio, create/verify your API key, and ensure the Gemini API is enabled for the project " +
          "(and that you have an active plan/quota). After quota is non-zero, retry.\n\n" +
          `Details: ${message}`
      );
    }

    throw new Error(
      "Grounding Failure: The AI could not produce a verified, schema-valid report for this URL. " +
        "Please ensure the link is a public YouTube video, then try again. " +
        `Details: ${message}`
    );
  }
};
