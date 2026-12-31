const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: cors, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers: cors, body: JSON.stringify({ error: "Method not allowed" }) };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { statusCode: 500, headers: cors, body: JSON.stringify({ error: "Gemini API key is not configured. Add GEMINI_API_KEY in Netlify environment variables and redeploy." }) };

  try {
    const input = JSON.parse(event.body || "{}");
    const topic = String(input.topic || "").trim().slice(0, 1200);
    const count = Math.min(100, Math.max(1, Number(input.count) || 30));
    const language = String(input.language || "Bangla").slice(0, 30);
    const country = String(input.country || "Bangladesh").slice(0, 60);
    const intent = String(input.intent || "All intents").slice(0, 40);
    const types = Array.isArray(input.types) ? input.types.slice(0, 8).map(x => String(x).slice(0, 50)) : ["Primary keywords", "Long-tail keywords", "Question keywords", "Related keywords"];
    if (!topic) return { statusCode: 400, headers: cors, body: JSON.stringify({ error: "Please enter a post topic." }) };

    const prompt = `You are an expert SEO keyword strategist. Generate exactly ${count} distinct, useful keyword ideas for a blog post.
Topic: ${topic}
Target country: ${country}
Keyword language: ${language}
Search intent preference: ${intent}
Required keyword types: ${types.join(", ")}

Requirements:
- Prioritize natural phrases real users might search, topical relevance, specificity, and varied search intent.
- Avoid duplicates, keyword stuffing, awkward translations, and claims that a keyword has verified search volume or low competition.
- Mix head terms with specific long-tail and question phrases when requested.
- If language is Bangla, write natural Bangladesh Bangla. "Both" means a useful mix of Bangla and English phrases.
- Priority is an editorial suggestion (High, Medium, or Low), NOT a measured keyword difficulty score.
- Return only valid JSON in this exact shape:
{"keywords":[{"keyword":"...","type":"Primary","intent":"Informational","priority":"High","reason":"Short reason"}]}
No markdown fences, no extra commentary.`;

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.65, responseMimeType: "application/json" }
      })
    });
    const payload = await response.json();
    if (!response.ok) {
      const detail = payload?.error?.message || "Gemini API request failed.";
      const status = response.status === 429 ? 429 : 502;
      return { statusCode: status, headers: cors, body: JSON.stringify({ error: detail }) };
    }
    const raw = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch { const match = raw.match(/\{[\s\S]*\}/); if (match) parsed = JSON.parse(match[0]); }
    const keywords = Array.isArray(parsed?.keywords) ? parsed.keywords.slice(0, count).map(k => ({
      keyword: String(k.keyword || "").trim(),
      type: String(k.type || "Related").trim(),
      intent: String(k.intent || "Informational").trim(),
      priority: ["High", "Medium", "Low"].includes(k.priority) ? k.priority : "Medium",
      reason: String(k.reason || "").trim()
    })).filter(k => k.keyword) : [];
    if (!keywords.length) throw new Error("Gemini returned an unexpected response. Please try again.");
    return { statusCode: 200, headers: { ...cors, "Content-Type": "application/json" }, body: JSON.stringify({ keywords }) };
  } catch (err) {
    return { statusCode: 500, headers: cors, body: JSON.stringify({ error: err.message || "Unexpected server error." }) };
  }
};