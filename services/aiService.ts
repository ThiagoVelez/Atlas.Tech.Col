// services/aiService.ts

export interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoning_details?: string;
}

export interface AIResponse {
  content: string;
  reasoning_details?: string;
  error?: string;
}


/**
 * Función central para hacer llamadas a la IA de OpenRouter (Gemma 4 31B).
 * Soporta modo de "razonamiento" (reasoning) y preservación de historial.
 * 
 * @param systemPrompt - Instrucción base sobre cómo debe comportarse la IA (su "rol").
 * @param userPrompt - La entrada o contexto actual de la herramienta.
 * @param history - (Opcional) Mensajes previos para mantener el contexto.
 * @returns Un objeto con el 'content' generado y los 'reasoning_details' si el modelo los proporciona.
 */
export const queryAI = async (
  systemPrompt: string, 
  userPrompt: string, 
  messageHistory: {role: string, content: string, reasoning_details?: string}[] = []
): Promise<{ content: string; reasoning_details?: string; error?: string }> => {
  try {
    const response = await fetch('/api/ai/query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        systemPrompt,
        userPrompt,
        messageHistory
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || `Error en la API: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    
    if (data.error) {
      throw new Error(data.error);
    }

    return {
      content: data.content,
      reasoning_details: data.reasoning_details
    };
  } catch (error: any) {
    console.error('Error al consultar la IA:', error);
    return { 
      content: '', 
      error: error.message || 'Error de conexión con la IA' 
    };
  }
};
