export function isJsonObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function postAiRequest(
  endpoint: string,
  payload: Record<string, unknown>
): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : "network request failed";
    throw new Error(
      `Could not reach the LoopLess server (${reason}). Run npm run dev and open the localhost URL printed in the terminal.`
    );
  }

  const responseText = await response.text();
  let data: unknown;
  try {
    data = JSON.parse(responseText);
  } catch {
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json") || response.status === 404) {
      throw new Error(
        `The AI endpoint returned a non-JSON response (HTTP ${response.status}). Run npm run dev and open the localhost URL printed in the terminal; a Vite preview or stale server does not provide the AI API.`
      );
    }
    throw new Error(`The AI endpoint returned invalid JSON (HTTP ${response.status}).`);
  }

  if (!isJsonObject(data)) {
    throw new Error(`The AI endpoint returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    throw new Error(
      typeof data.error === "string" ? data.error : `AI request failed (HTTP ${response.status}).`
    );
  }

  return data;
}
