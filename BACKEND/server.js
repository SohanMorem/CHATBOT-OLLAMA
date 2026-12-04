
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(",").map(origin => origin.trim())
        : "http://localhost:5173"
}));

app.use(express.json());

// Configuration
const PORT = process.env.PORT || 5000;

const OLLAMA_URL = process.env.OLLAMA_URL;
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3.2:1b";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const USE_OLLAMA = process.env.USE_OLLAMA !== "false";

// Gemini client
let geminiClient;

async function getGeminiClient() {
    if (!GEMINI_API_KEY) {
        throw new Error("Gemini API key is missing");
    }

    if (!geminiClient) {
        const { GoogleGenAI } = await import("@google/genai");

        geminiClient = new GoogleGenAI({
            apiKey: GEMINI_API_KEY
        });
    }

    return geminiClient;
}

// Primary LLM: Ollama
async function getOllamaResponse(message) {

    if (!OLLAMA_URL) {
        throw new Error("OLLAMA_URL is missing");
    }

    const response = await fetch(
        `${OLLAMA_URL}/api/generate`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: OLLAMA_MODEL,
                prompt: message,
                stream: false
            }),
            signal: AbortSignal.timeout(8000)
        }
    );

    if (!response.ok) {
        throw new Error(`Ollama error: ${response.status}`);
    }

    const data = await response.json();

    if (!data.response) {
        throw new Error("Empty Ollama response");
    }

    return data.response;
}

// Fallback LLM: Gemini
async function getGeminiResponse(message) {

    const ai = await getGeminiClient();

    const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: message
    });

    if (!response.text) {
        throw new Error("Empty Gemini response");
    }

    return response.text;
}

// Home route
app.get("/", (req, res) => {
    res.send("AI Chatbot Backend is running!");
});

// Chat route
app.post("/chat", async (req, res) => {

    try {
        const { message } = req.body;

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Message is required"
            });
        }

        const userMessage = message.trim();

        // Try Ollama first, if enabled
        if (USE_OLLAMA) {

            try {
                console.log("Trying Ollama...");

                const reply = await getOllamaResponse(userMessage);

                console.log("Ollama response successful");

                return res.json({
                    reply,
                    provider: "ollama"
                });

            } catch (ollamaError) {
                console.log("Ollama unavailable:", ollamaError.message);
                console.log("Switching to Gemini...");
            }
        }

        // Gemini fallback
        try {
            console.log("Trying Gemini...");

            const reply = await getGeminiResponse(userMessage);

            console.log("Gemini response successful");

            return res.json({
                reply,
                provider: "gemini"
            });

        } catch (geminiError) {
            console.error("Gemini error:", geminiError.message);

            return res.status(503).json({
                error: "Gemini API is unavailable. Please try again later."
            });
        }

    } catch (error) {
        console.error("Chat error:", error);

        return res.status(500).json({
            error: "Internal server error"
        });
    }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Backend running on port ${PORT}`);
});
