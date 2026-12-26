import { env } from "../config/env";

interface AIOptions {
  system: string;
  input: unknown;
  maxTokens?: number;
}

export async function generateAIJson(
  options: AIOptions
): Promise<unknown> {
  if (!env.AI_API_KEY || !env.AI_MODEL) {
    throw new Error("AI provider is not configured");
  }

  const response = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.AI_API_KEY}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        model: env.AI_MODEL,
        temperature: 0,
        max_tokens: options.maxTokens ?? 200,
        response_format: {
          type: "json_object",
        },
        messages: [
          {
            role: "system",
            content: options.system,
          },
          {
            role: "user",
            content: JSON.stringify(options.input),
          },
        ],
      }),
    }
  );

  if (!response.ok) {
    throw new Error(`AI provider error: ${response.status}`);
  }

  const data = await response.json() as {
    choices?: Array<{
      message?: {
        content?: string;
      };
    }>;
  };

  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("Empty AI response");
  }

  return JSON.parse(content);
}