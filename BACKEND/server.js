
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Configuration
const PORT = process.env.PORT || 5000;
const OLLAMA_URL = process.env.OLLAMA_URL || "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL || "llama3.2:1b";

// Test route
app.get("/", (req, res) => {
  res.send("AI Chatbot Backend is running!");
});

// Chat route
app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    console.log(message)
    // Validate user input
    if (!message || !message.trim()) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    // Send request to Ollama
    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: MODEL,
        prompt: message,
        stream: false
      })
    });

    const data = await response.json();
    console.log(data)

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error || "Ollama request failed"
      });
    }

    // Send AI response to React
    res.json({
      reply: data.response
    });

  } catch (error) {
    console.error("Chat error:", error);

    res.status(500).json({
      error: "Unable to connect to Ollama. Check whether Ollama is running."
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
