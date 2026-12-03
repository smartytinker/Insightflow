import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In development, API calls are proxied to the FastAPI server (uvicorn on :8000).
const backend = process.env.INSIGHTFLOW_API ?? "http://localhost:8000";
const proxy = { "/api": backend, "/health": backend, "/docs": backend, "/openapi.json": backend };

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: { proxy },
});
