# LoopLess

LoopLess is an AI-assisted automation workspace for turning repetitive data and communication tasks into understandable workflows. It brings workflow planning, CSV cleanup, reusable templates, message drafting, and workspace activity into one interface.

> **Project status:** LoopLess currently runs as a local-first prototype. It includes sample data, browser-based persistence, and demo workflow execution. It does not provide user authentication, a production database, or live email delivery.

## Features

- **Dashboard:** See workspace activity, automation summaries, and quick links to key tools.
- **AI Assistant:** Describe a task in natural language and ask Gemini to create a structured workflow plan. Start a new chat, review the plan, and send it to the Workflow Builder or save it as an automation.
- **Workflow Builder:** Review and edit workflow steps on a visual canvas.
- **My Automations:** Create, edit, duplicate, pause/resume, and delete automations.
- **Templates:** Browse starter templates and create, edit, duplicate, favorite, and delete user templates. Built-in templates are protected from editing and deletion.
- **Data Cleaner:** Upload CSV files, preview changes, and apply operations such as removing duplicates or empty rows, trimming whitespace, standardizing text, normalizing dates, validating emails, and filtering columns. Cleaning instructions can be translated into suggested operations with Gemini.
- **Message Studio:** Generate personalized message drafts from a prompt and selected tone, preview messages for CSV recipients, and export generated text. **The app drafts messages; it does not send them.**
- **Execution History and Analytics:** Review workspace activity and demo execution metrics.
- **Settings and Help:** Configure available workspace preferences and find in-app guidance.
- **Global themes:** Dark mode is the default. Switch to light mode with the global theme toggle; the selection is saved in browser storage.
- **Local persistence:** Workspace preferences and user-created automations/templates are stored in the browser's `localStorage`.
- **Port fallback:** The development server starts on port `3000` by default, or the port specified by `PORT`. If it is occupied, the server tries the next port and prints the URL to open.

## Technology

- React 19 and TypeScript
- Vite 8 and Tailwind CSS 4
- Express
- Google Gemini via `@google/genai`
- Lucide React icons and Motion

## Requirements

- Node.js 22 or later
- npm
- A Gemini API key for AI-powered plan and message generation

The interface can be explored without a Gemini key, but AI generation endpoints require a valid key.

## Install and run locally

1. Clone the repository and enter its folder:

   ```powershell
   git clone https://github.com/likhitha763/LoopLess.git
   cd LoopLess
   ```

2. Install dependencies:

   ```powershell
   npm install
   ```

3. Create a local environment file:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   On macOS or Linux, use `cp .env.example .env.local`.

4. Open `.env.local` and set your Gemini API key:

   ```dotenv
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

   Keep this key private. `.env.local` is ignored by Git; do not commit real API keys.

5. Start the development server:

   ```powershell
   npm run dev
   ```

   Open the localhost URL printed in the terminal. The server uses port `3000` by default and automatically tries subsequent ports if needed.

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express server with Vite's development middleware. |
| `npm run lint` | Run the TypeScript compiler without emitting files. |
| `npm run build` | Create the production frontend bundle in `dist/`. |
| `npm run preview` | Preview the Vite production bundle locally. |
| `npm run start` | Start the Node server. For production serving, set `NODE_ENV=production` and build first. |

Production build:

```powershell
npm run lint
npm run build
```

To run the built app in production mode from PowerShell:

```powershell
$env:NODE_ENV = "production"
npm run start
```

The server serves the `dist/` directory in production mode. Configure the `PORT` environment variable if you need a specific starting port.

## AI API and health check

The server loads `.env.local` and `.env` from the project directory. AI requests are made through the Express server, so the Gemini key is not embedded in the frontend bundle.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check server health and whether a Gemini key is configured. |
| `POST` | `/api/ai/plan` | Generate a structured workflow plan. |
| `POST` | `/api/ai/cleaning-plan` | Suggest data-cleaning operations from an instruction. |
| `POST` | `/api/ai/message-template` | Generate a subject and body template for Message Studio. |

The health endpoint reports whether a key is configured; it does not validate the key with Gemini.

## Data, privacy, and limitations

- This app has no authentication or server-side user accounts. Browser-stored data is specific to the browser profile and is not secure multi-user storage.
- Workspace preferences, automation records, and template records may persist in `localStorage`. Clearing browser storage removes that data.
- CSV parsing, cleaning, previews, and recipient message rendering are handled in the browser. AI features send the relevant prompt and supporting metadata to the local server, which calls Gemini. Review your prompts and data before using AI features.
- The default dashboard data and some execution/analytics views are examples for the prototype. Workflow progress and completion shown in the UI should not be treated as evidence that an external system performed an action.
- Message Studio prepares and exports drafts; it does not connect to an email provider or send messages.
- Production deployment requires a server/runtime capable of running the Express application and access to a valid Gemini API key for AI features.

## Contributing

1. Create a branch for your change.
2. Install dependencies with `npm install`.
3. Run `npm run lint` and `npm run build`.
4. Describe behavior changes and any limitations in your pull request.

## License

No project license is currently specified. Contact the repository owner before redistributing or reusing this project.
