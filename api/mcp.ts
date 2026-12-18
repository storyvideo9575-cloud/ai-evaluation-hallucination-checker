import { timingSafeEqual } from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

function authorized(req: VercelRequest): boolean {
  const configuredKey = process.env.EVALGUARD_API_KEY;
  if (!configuredKey) return false;
  const header = req.headers.authorization ?? "";
  const suppliedKey = header.startsWith("Bearer ") ? header.slice(7) : "";
  const expected = Buffer.from(configuredKey);
  const supplied = Buffer.from(suppliedKey);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

function evaluateResponse(input: {
  prompt: string;
  response: string;
  expectedFacts: string[];
  forbiddenClaims: string[];
}) {
  const normalizedResponse = input.response.toLocaleLowerCase();
  const matchedExpectedFacts = input.expectedFacts.filter((fact) =>
    normalizedResponse.includes(fact.toLocaleLowerCase())
  );
  const missingExpectedFacts = input.expectedFacts.filter((fact) =>
    !normalizedResponse.includes(fact.toLocaleLowerCase())
  );
  const matchedForbiddenClaims = input.forbiddenClaims.filter((claim) =>
    normalizedResponse.includes(claim.toLocaleLowerCase())
  );
  const passed =
    matchedExpectedFacts.length > 0 && matchedForbiddenClaims.length === 0;

  return {
    verdict: passed ? "PASS" : "REVIEW",
    matchedExpectedFacts,
    missingExpectedFacts,
    matchedForbiddenClaims,
    explanation: passed
      ? "At least one expected phrase was found and no forbidden phrase was detected."
      : "Expected phrases were missing or a forbidden phrase was detected.",
    method: "case-insensitive phrase matching",
    limitation:
      "This is a heuristic check, not semantic fact verification. PASS does not prove that a response is true. Verify important claims with trusted sources and human review.",
    prompt: input.prompt,
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed. Use POST." });
  }

  if (!authorized(req)) {
    return res.status(401).json({
      error: "Unauthorized. Configure EVALGUARD_API_KEY and send it as a Bearer token.",
    });
  }

  const server = new McpServer({
    name: "evalguard",
    version: "1.0.0",
  });

  server.tool(
    "evaluate_response",
    "Evaluate an AI response against expected phrases and forbidden claims. Returns a transparent heuristic PASS or REVIEW result. This does not prove factual truth.",
    {
      prompt: z.string().max(20000).describe("The original user prompt or test question."),
      response: z.string().min(1).max(20000).describe("The AI-generated response to evaluate."),
      expectedFacts: z.array(z.string().min(1).max(500)).min(1).max(20)
        .describe("Expected phrases or facts. At least one must appear for a PASS."),
      forbiddenClaims: z.array(z.string().min(1).max(500)).max(20).default([])
        .describe("Phrases that should trigger REVIEW if found."),
    },
    async ({ prompt, response, expectedFacts, forbiddenClaims }) => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            evaluateResponse({ prompt, response, expectedFacts, forbiddenClaims }),
            null,
            2
          ),
        },
      ],
    })
  );

  server.tool(
    "evalguard_info",
    "Explain EvalGuard's evaluation method and limitations.",
    {},
    async () => ({
      content: [
        {
          type: "text",
          text: "EvalGuard is a lightweight AI response evaluation tool. Its current evaluator uses case-insensitive phrase matching against expected facts and forbidden claims. It is not a semantic truth detector, does not browse trusted sources, and cannot prove that a response is true. Use human review for important decisions.",
        },
      ],
    })
  );

  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("EvalGuard MCP request failed:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "EvalGuard MCP request failed." });
    }
  } finally {
    await transport.close().catch(() => undefined);
    await server.close().catch(() => undefined);
  }
}
