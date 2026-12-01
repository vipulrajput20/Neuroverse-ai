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

    // Validate message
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

    // Conversation history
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

    // Groq API key
    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey || apiKey === "YAHAN_APNI_GROQ_API_KEY_DALO") {
        return res.status(503).json({
            error: "Groq API key missing. Please configure GROQ_API_KEY in .env."
        });
    }

    // AI Model
    const model =
        process.env.GROQ_MODEL || "openai/gpt-oss-20b";

    // Request timeout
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
                            content:
                                "You are Neuro AI, the friendly assistant inside NEUROVERSE AI. Reply in the language the user uses, including Hindi and Hinglish. Be helpful, accurate and practical. Explain programming concepts step by step for beginners. Format code using Markdown. Use the conversation history to understand follow-up questions. Do not claim to remember information that is not present in the conversation."
                        },

                        ...safeHistory,

                        {
                            role: "user",
                            content: message
                        }
                    ],

                    max_completion_tokens: 1000,
                    temperature: 0.7,
                    stream: false
                })
            }
        );

        // Read API response
        const payload = await apiResponse.json().catch(() => ({}));

        // API error handling
        if (!apiResponse.ok) {

            const providerMessage =
                payload?.error?.message ||
                `Groq API returned HTTP ${apiResponse.status}`;

            console.error(
                "Groq API error:",
                apiResponse.status,
                providerMessage
            );

            if (
                apiResponse.status === 401 ||
                apiResponse.status === 403
            ) {
                return res.status(502).json({
                    error: "Groq API key is invalid or does not have permission. Check your key."
                });
            }

            if (apiResponse.status === 429) {
                return res.status(429).json({
                    error: "Groq rate limit or quota reached. Check your Groq account limits."
                });
            }

            return res.status(502).json({
                error: `Groq API error (${apiResponse.status}): ${providerMessage}`
            });
        }

        // Get AI response
        const reply =
            payload?.choices?.[0]?.message?.content?.trim();

        if (!reply) {

            console.error(
                "Groq returned no text:",
                JSON.stringify(payload)
            );

            return res.status(502).json({
                error: "The AI returned an empty response. Please try again."
            });
        }

        console.log("AI response generated successfully.");

        return res.json({
            reply
        });

    } catch (error) {

        if (error.name === "AbortError") {
            return res.status(504).json({
                error: "The AI took too long to respond. Please try again."
            });
        }

        console.error(
            "Groq connection error:",
            error.message
        );

        return res.status(502).json({
            error: "Could not connect to Groq. Check your internet connection and try again."
        });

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