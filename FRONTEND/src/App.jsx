
import { useState, useRef, useEffect } from "react";
import "./App.css";

function App() {
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [loading, setLoading] = useState(false);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, loading]);

  const sendMessage = async () => {
    if (!message.trim() || loading) return;

    const userMessage = message.trim();

    setChat((prev) => [
      ...prev,
      { role: "user", text: userMessage }
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: userMessage
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setChat((prev) => [
        ...prev,
        { role: "assistant", text: data.reply }
      ]);

    } catch (error) {
      setChat((prev) => [
        ...prev,
        { role: "assistant", text: `Error: ${error.message}` }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setChat([]);
  };

  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">✦</span>
          <h2>Local AI</h2>
        </div>

        <button className="new-chat" onClick={clearChat}>
          + New Chat
        </button>

        <div className="sidebar-info">
          <p>Powered by</p>
          <h3>Ollama + Llama 3.2</h3>
          <span>Local AI Assistant</span>
        </div>

        <div className="sidebar-footer">
          <span className="status-dot"></span>
          Ollama connection
        </div>
      </aside>

      {/* Main Chat */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <h3>AI Assistant</h3>
            <span>Ask anything, learn anything.</span>
          </div>

          <button className="clear-btn" onClick={clearChat}>
            Clear chat
          </button>
        </header>

        <section className="chat-area">

          {chat.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon">✦</div>
              <h1>How can I help you today?</h1>
              <p>
                I'm your local AI assistant powered by Ollama.
                Ask me anything!
              </p>

              <div className="suggestions">
                <button onClick={() => setMessage("What is Generative AI?")}>
                  What is Generative AI?
                </button>

                <button onClick={() => setMessage("Explain machine learning.")}>
                  Explain machine learning
                </button>

                <button onClick={() => setMessage("What is an LLM?")}>
                  What is an LLM?
                </button>
              </div>
            </div>
          ) : (
            <div className="messages">
              {chat.map((item, index) => (
                <div
                  key={index}
                  className={`message-row ${item.role}`}
                >
                  <div className="avatar">
                    {item.role === "user" ? "U" : "✦"}
                  </div>

                  <div className="message-content">
                    <strong>
                      {item.role === "user" ? "You" : "AI Assistant"}
                    </strong>
                    <p>{item.text}</p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="message-row assistant">
                  <div className="avatar">✦</div>
                  <div className="message-content">
                    <strong>AI Assistant</strong>
                    <p className="typing">Thinking...</p>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>
          )}

        </section>

        {/* Message Input */}
        <footer className="input-section">
          <div className="input-box">
            <textarea
              rows="1"
              value={message}
              placeholder="Message your AI assistant..."
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
            />

            <button
              className="send-btn"
              onClick={sendMessage}
              disabled={!message.trim() || loading}
            >
              ↑
            </button>
          </div>

          <p className="input-note">
            Local AI responses may not always be accurate.
          </p>
        </footer>

      </main>
    </div>
  );
}

export default App;
