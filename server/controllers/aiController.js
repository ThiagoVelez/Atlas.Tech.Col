export const aiQuery = async (req, res) => {
  const { systemPrompt, userPrompt, messageHistory } = req.body;
  
  const apiKey = process.env.VITE_OPENROUTER_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: "OpenRouter API Key not configured on the server." });
  }

  // Construct messages array
  const messages = [];
  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }

  if (messageHistory && messageHistory.length > 0) {
    messages.push(...messageHistory);
  }

  messages.push({ role: "user", content: userPrompt });

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:3000",
        "X-Title": "AtlasTech AI Solutions"
      },
      body: JSON.stringify({
        model: "google/gemma-4-31b-it:free",
        messages: messages,
        reasoning: { enabled: true }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(response.status).json({ error: `API Error: ${response.status} ${errorText}` });
    }

    const data = await response.json();
    const assistantMessage = data.choices?.[0]?.message;

    if (!assistantMessage) {
      return res.status(500).json({ error: "No valid response from AI." });
    }

    return res.status(200).json({
      content: assistantMessage.content,
      reasoning_details: assistantMessage.reasoning_details || null
    });
  } catch (error) {
    console.error("AI Query Error:", error);
    return res.status(500).json({ error: error.message });
  }
};
