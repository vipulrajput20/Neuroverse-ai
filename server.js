import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";

const app = express();

// PORT configuration
const PORT = Number(process.env.PORT || 3000);

// Directory configuration
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(cors());
app.use(express.json({ limit: "100kb" }));

// Static files
app.use(express.static(path.join(__dirname, "public")));

// Home route
app.get("/", (_req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Health check
app.get("/api/health", (_req, res) => {
    res.json({
        ok: true,
        service: "NEUROVERSE AI",
        provider: "Groq",
        model: process.env.GROQ_MODEL || "openai/gpt-oss-20b"
    });
});

// AI Chat API


app.post("/api/chat", async (req, res) => {

    const message =
        typeof req.body?.message === "string"
            ? req.body.message.trim()
            : "";

    const history = Array.isArray(req.body?.history)
        ? req.body.history
        : [];

    if (!message) {
        return res.status(400).json({
            error: "Please enter a message."
        });
    }

    if (message.length > 2000) {
        return res.status(400).json({
            error: "Message is too long. Maximum 2000 characters."
        });
    }

    const safeHistory = history
        .filter(
            (item) =>
                item &&
                ["user", "assistant"].includes(item.role) &&
                typeof item.content === "string" &&
                item.content.trim().length > 0
        )
        .slice(-20)
        .map((item) => ({
            role: item.role,
            content: item.content.slice(0, 4000)
        }));

    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey || apiKey === "YAHAN_APNI_GROQ_API_KEY_DALO") {
        return res.status(503).json({
            error: "Groq API key missing. Configure GROQ_API_KEY."
        });
    }

    const model =
        process.env.GROQ_MODEL || "openai/gpt-oss-20b";

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, 45000);

    try {

        const apiResponse = await fetch(
            "https://api.groq.com/openai/v1/chat/completions",
            {
                method: "POST",
                signal: controller.signal,

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${apiKey}`
                },

                body: JSON.stringify({
                    model,

                    messages: [
                        {
                            role: "system",
                            content: `You are Neuro AI, a smart, friendly and conversational AI assistant.

Talk naturally in Hinglish using Roman English letters only.
Never use Devanagari unless explicitly requested.

Be friendly, intelligent, confident and helpful.
Use natural expressions like Bhai, Achha, Dekho and Bilkul when appropriate.

Keep simple answers short.
Explain complex topics step by step.
Use Markdown for programming code.
Maintain proper sequence in longer answers.
Avoid repetitive introductions and unnecessary explanations.`
                        },

                        ...safeHistory,

                        {
                            role: "user",
                            content: message
                        }
                    ],

                    max_completion_tokens: 1000,
                    temperature: 0.7,
                    stream: true
                })
            }
        );

        if (!apiResponse.ok) {

            const payload = await apiResponse.json().catch(() => ({}));

            const providerMessage =
                payload?.error?.message ||
                `Groq API returned HTTP ${apiResponse.status}`;

            console.error("Groq API error:", providerMessage);

            if (apiResponse.status === 429) {
                return res.status(429).json({
                    error: "Groq rate limit or quota reached."
                });
            }

            return res.status(502).json({
                error: providerMessage
            });
        }

        if (!apiResponse.body) {
            throw new Error("Groq response stream unavailable.");
        }

        // Start streaming response to frontend
        res.status(200);
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders?.();

        const reader = apiResponse.body.getReader();
        const decoder = new TextDecoder();

        let buffer = "";

        while (true) {

            const { done, value } = await reader.read();

            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            const lines = buffer.split("\n");

            buffer = lines.pop() || "";

            for (const line of lines) {

                const trimmed = line.trim();

                if (!trimmed.startsWith("data:")) continue;

                const data = trimmed.slice(5).trim();

                if (data === "[DONE]") continue;

                try {

                    const parsed = JSON.parse(data);

                    const token =
                        parsed.choices?.[0]?.delta?.content;

                    if (typeof token === "string" && token.length > 0) {
                        res.write(token);
                    }

                } catch (error) {
                    console.error("Stream parsing error:", error.message);
                }
            }
        }

        const remaining = decoder.decode();

        buffer += remaining;

        if (buffer.trim().startsWith("data:")) {
            const data = buffer.trim().slice(5).trim();

            if (data && data !== "[DONE]") {
                try {
                    const parsed = JSON.parse(data);
                    const token = parsed.choices?.[0]?.delta?.content;

                    if (typeof token === "string" && token.length > 0) {
                        res.write(token);
                    }
                } catch (error) {
                    console.error("Final stream parsing error:", error.message);
                }
            }
        }

        console.log("AI streaming completed successfully.");

        res.end();

    } catch (error) {

        console.error("Streaming error:", error.message);

        if (!res.headersSent) {

            if (error.name === "AbortError") {
                return res.status(504).json({
                    error: "The AI took too long to respond."
                });
            }

            return res.status(502).json({
                error: "Could not connect to Groq."
            });
        }

        res.destroy(error);

    } finally {

        clearTimeout(timeout);

    }

});

// Start server
app.listen(PORT, () => {

    console.log(
        `NEUROVERSE AI running at http://localhost:${PORT}`
    );

});

export default app;