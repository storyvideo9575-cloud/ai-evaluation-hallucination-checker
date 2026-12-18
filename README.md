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
