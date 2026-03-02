# How to Run Universal Conductor

## Prerequisites
- Node.js (v20+)
- Figma API Key (in .env)
- Google Gemini API Key (in .env)

## 1. Start the Backend (Conductor API)
This service handles the heavy lifting (Figma ingestion, AI planning, file generation).

```bash
npm run start:server
```
Runs on: `http://localhost:4000`

## 2. Start the Frontend (Web Dashboard)
This is the user interface for viewing plans and chatting with the agent.

```bash
cd web
npm run dev
```
Runs on: `http://localhost:5173`

## 3. Usage
- Open `http://localhost:5173`
- You will see the generated Build Plan.
- (Coming Soon) Chat with the agent to refine the plan.
