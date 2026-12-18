# EvalGuard — AI Response Evaluation Playground

EvalGuard is a lightweight web app for comparing AI-generated responses with expected facts and reviewing potential mismatches. It is a portfolio project about responsible LLM evaluation.

## Features
- Five starter tests for factual accuracy, instruction following, and missing-information handling.
- Add custom test cases and expected fact alternatives.
- Rule-based pass/review labels and pass-rate summary.
- Export results as CSV.
- Responsive dashboard; no API key or paid service required.

## Important limitation
The evaluator uses keyword/phrase matching. It is **not** a semantic truth detector and cannot prove that a response is factually correct. A passing result only means at least one expected phrase was found. Human review and trusted-source verification are required.

## Run locally
Requires Node.js 18+.

```bash
npm install
npm run dev
```

Build with `npm run build`.

## Stack
TypeScript, Vite, HTML, CSS.

## Roadmap
- Structured JSON test datasets.
- Required/forbidden claim checks.
- Optional LLM-as-judge adapter with human-review safeguards.
- Test-run history and downloadable JSON reports.
- Automated unit tests for scoring logic.

## Maintainer
Ankit Thakur · https://github.com/storyvideo9575-cloud


## Claude integration (remote MCP)

This repository includes an initial stateless Streamable HTTP MCP endpoint at `/api/mcp` for Vercel deployments.

### Tools exposed to Claude
- `evaluate_response`: checks whether at least one expected phrase appears and whether any forbidden phrase appears.
- `evalguard_info`: explains the evaluator's method and limitations.

### Deploy
1. Import this repository into Vercel and deploy the `feature/claude-mcp-integration` branch for testing.
2. In Vercel Project Settings → Environment Variables, add `EVALGUARD_API_KEY` with a long, random secret. Do not put this value in source code or commit it to Git.
3. Redeploy after adding the environment variable.
4. The MCP endpoint URL is `https://YOUR-VERCEL-DOMAIN/api/mcp`.

### Connect to Claude
In Claude, open Settings → Connectors → Add custom connector. Enter the deployed MCP URL. If Claude asks for authentication, choose API key / Bearer and provide the same `EVALGUARD_API_KEY` value. Connector labels and exact settings can vary by Claude plan and UI version.

### Test tool
Ask Claude: “Use EvalGuard's evaluate_response tool to check this answer. Prompt: What is the capital of Australia? Response: Sydney is the capital of Australia. Expected facts: Canberra. Forbidden claims: Sydney.”

### Security and limitations
- Keep `EVALGUARD_API_KEY` private. Rotate it if exposed.
- This first version uses a shared bearer key, not per-customer OAuth or user accounts. Do not distribute one shared key publicly to customers.
- The evaluator uses case-insensitive phrase matching. It is not a semantic truth detector and a PASS does not establish factual correctness.
- Do not send sensitive personal or customer data to this demo.
- Before public commercial launch, add per-user credentials, rate limits, usage metering, monitoring, privacy terms, automated tests, and security review.
