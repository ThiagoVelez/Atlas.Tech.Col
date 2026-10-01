import type { Handler, HandlerEvent } from "@netlify/functions";
import OpenAI from "openai";

export const handler: Handler = async (event: HandlerEvent) => {
  // Solo aceptar POST
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  const { systemPrompt, userPrompt, messageHistory } = JSON.parse(event.body || "{}");

  const apiKey = process.env.OPENROUTER_API_KEY || process.env.VITE_OPENROUTER_API_KEY;

  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "OpenRouter API Key not configured on the server." }),
    };
  }

  const client = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: apiKey,
    defaultHeaders: {
      "HTTP-Referer": "https://peppy-brioche-9afdfe.netlify.app",
      "X-Title": "AtlasTech AI Solutions",
    },
  });

  // Construir el array de mensajes
  const messages: any[] = [];
  if (systemPrompt) {
    messages.push({ role: "system" as const, content: systemPrompt });
  }

  if (messageHistory && messageHistory.length > 0) {
    for (const msg of messageHistory) {
      messages.push({
        role: msg.role as "user" | "assistant" | "system",
        content: msg.content,
        ...(msg.reasoning_details ? { reasoning_details: msg.reasoning_details } : {}),
      });
    }
  }

  messages.push({ role: "user" as const, content: userPrompt });

  try {
    const modelsToTry = [
      "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
      "cognitivecomputations/dolphin-mistral-24b-venice-edition:free",
      "nvidia/nemotron-3-nano-30b-a3b:free",
    ];

    let assistantMessage: any = null;
    let lastError: any = null;

    for (const modelId of modelsToTry) {
      try {
        const payload: any = { model: modelId, messages };
        if (modelId.includes("reasoning")) {
          payload.reasoning = { enabled: true };
        }

        const apiResponse = await client.chat.completions.create(payload);
        assistantMessage = apiResponse.choices[0]?.message;

        if (assistantMessage && assistantMessage.content) {
          console.log(`[CortanaIA] Respuesta exitosa con: ${modelId}`);
          break;
        }
      } catch (err: any) {
        console.warn(`[CortanaIA] Fallo con ${modelId}:`, err.message);
        lastError = err;
      }
    }

    if (!assistantMessage || !assistantMessage.content) {
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: "No valid response from AI models. Last error: " + (lastError?.message || "Unknown"),
        }),
      };
    }

    let finalContent = assistantMessage.content;
    const imageTagMatch = finalContent.match(/\[GENERATE_IMAGE:\s*(.*?)\]/);

    if (imageTagMatch && imageTagMatch[1]) {
      const imagePrompt = imageTagMatch[1].trim();
      const hfKey = process.env.HUGGINGFACE_API_KEY || process.env.VITE_HUGGINGFACE_API_KEY;

      if (hfKey) {
        try {
          const hfResponse = await fetch(
            "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${hfKey}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ inputs: imagePrompt }),
            }
          );

          if (hfResponse.ok) {
            const arrayBuffer = await hfResponse.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const base64Image = buffer.toString("base64");
            finalContent = finalContent.replace(
              imageTagMatch[0],
              `\n\n![Imagen Generada](data:image/jpeg;base64,${base64Image})\n\n`
            );
          } else {
            finalContent = finalContent.replace(
              imageTagMatch[0],
              `\n\n*(Lo siento, el servicio de imágenes está saturado. Intenta de nuevo.)*\n\n`
            );
          }
        } catch {
          finalContent = finalContent.replace(
            imageTagMatch[0],
            `\n\n*(Hubo un error de red al generar la imagen solicitada)*\n\n`
          );
        }
      } else {
        finalContent = finalContent.replace(
          imageTagMatch[0],
          `\n\n*(La API Key de Hugging Face no está configurada)*\n\n`
        );
      }
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: finalContent,
        reasoning_details: assistantMessage.reasoning_details || null,
      }),
    };
  } catch (error: any) {
    console.error("AI Query Error:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message }),
    };
  }
};
