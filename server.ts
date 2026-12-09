import dotenv from "dotenv";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, ".env.local") });
dotenv.config({ path: path.resolve(__dirname, ".env") });

const START_PORT = Number(process.env.PORT) || 3000;

function listenOnAvailablePort(app: express.Express, port: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port);

    server.once("listening", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        reject(new Error("Unable to determine the LoopLess server port."));
        return;
      }

      console.log(`LoopLess server running on http://localhost:${address.port}`);
      resolve();
    });

    server.once("error", (error: NodeJS.ErrnoException) => {
      if (error.code !== "EADDRINUSE") {
        reject(error);
        return;
      }

      if (port >= 65535) {
        reject(new Error("No available TCP ports remain."));
        return;
      }

      console.warn(`Port ${port} is already in use. Trying port ${port + 1}...`);
      void listenOnAvailablePort(app, port + 1).then(resolve, reject);
    });
  });
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing. Add it to .env.local and restart the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Generate structured workflow plan from natural language
  app.post("/api/ai/plan", async (req, res) => {
    try {
      const { prompt, attachmentName, attachmentColumns, attachmentRowCount } = req.body ?? {};
      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        res.status(400).json({ error: "Please describe the task you want to automate." });
        return;
      }

      const ai = getAiClient();
      const contextParts = [
        `User request: ${prompt.trim()}`,
        attachmentName ? `Attached file: ${attachmentName}` : "No file attached yet",
        Array.isArray(attachmentColumns) && attachmentColumns.length > 0
          ? `Detected columns: ${attachmentColumns.join(", ")}`
          : "",
        typeof attachmentRowCount === "number" ? `Row count: ${attachmentRowCount}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: contextParts,
        config: {
          systemInstruction:
            "You are LoopLess AI, an enterprise workflow automation planner. Convert the user's plain-language task into a concise, actionable 4-to-6 step workflow plan. Choose Material Symbols icon names from: table_view, filter_alt, mark_email_unread, auto_awesome, download_done, upload_file, text_format, summarize, forum, schedule, verified_user. Keep step titles under 6 words and descriptions under 16 words.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Concise workflow title" },
              understanding: {
                type: Type.STRING,
                description: "1-2 sentence summary of the goal",
              },
              requiredInputs: {
                type: Type.STRING,
                description: "Expected input dataset or trigger",
              },
              expectedOutputs: {
                type: Type.STRING,
                description: "Concrete deliverables produced by the pipeline",
              },
              estimatedTime: {
                type: Type.STRING,
                description: "Estimated processing time and approval requirement",
              },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      description: "One of: Trigger, Data Operation, AI Operation, Output Operation",
                    },
                    icon: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw);
      res.json({ plan: parsed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate workflow plan.";
      res.status(500).json({ error: message });
    }
  });

  // Translate natural language cleaning instructions into Data Cleaner operations
  app.post("/api/ai/cleaning-plan", async (req, res) => {
    try {
      const { instruction, columns } = req.body ?? {};
      if (!instruction || typeof instruction !== "string" || !instruction.trim()) {
        res.status(400).json({ error: "Please provide cleaning instructions." });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Instruction: ${instruction.trim()}\nColumns: ${
          Array.isArray(columns) ? columns.join(", ") : "student_id, full_name, email, program, enrolled"
        }`,
        config: {
          systemInstruction:
            "You are LoopLess Smart Data Cleaner AI. Map the user's cleaning instructions to boolean toggles for the 8 supported operations and return a brief 1-sentence summary of what will run.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              operations: {
                type: Type.OBJECT,
                properties: {
                  removeDuplicates: { type: Type.BOOLEAN },
                  removeEmptyRows: { type: Type.BOOLEAN },
                  findMissingValues: { type: Type.BOOLEAN },
                  trimWhitespace: { type: Type.BOOLEAN },
                  standardizeText: { type: Type.BOOLEAN },
                  normalizeDates: { type: Type.BOOLEAN },
                  validateEmails: { type: Type.BOOLEAN },
                  filterColumns: { type: Type.BOOLEAN },
                },
              },
            },
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate cleaning plan.";
      res.status(500).json({ error: message });
    }
  });

  // Generate personalized message template for Message Studio
  app.post("/api/ai/message-template", async (req, res) => {
    try {
      const { messageType, tone, prompt, columns } = req.body ?? {};
      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        res.status(400).json({ error: "Please enter a message prompt." });
        return;
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Message Type: ${messageType || "Registration Reminder"}\nTone: ${
          tone || "Professional"
        }\nAvailable template variables: ${
          Array.isArray(columns) && columns.length > 0
            ? columns.map((c: string) => `{{${c}}}`).join(", ")
            : "{{name}}, {{deadline}}, {{event_name}}"
        }\nPrompt: ${prompt.trim()}`,
        config: {
          systemInstruction:
            "You are LoopLess Message Studio AI. Draft a clear, human-ready email template using handlebars-style variables like {{name}}, {{deadline}}, and {{event_name}}. Keep the body concise (3-5 sentences plus greeting and sign-off).",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              subject: { type: Type.STRING },
              body: { type: Type.STRING },
              variables: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

      const raw = (response.text ?? "{}").trim();
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to generate message template.";
      res.status(500).json({ error: message });
    }
  });

  app.use((error: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (!req.path.startsWith("/api/")) {
      next(error);
      return;
    }

    const status =
      error !== null &&
      typeof error === "object" &&
      "status" in error &&
      typeof error.status === "number"
        ? error.status
        : 500;
    const message = error instanceof Error ? error.message : "Unexpected API error.";
    res.status(status).json({ error: message });
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  await listenOnAvailablePort(app, START_PORT);
}

startServer();
