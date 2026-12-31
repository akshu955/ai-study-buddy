const API_KEY = "YOUR_GROQ_API_KEY";
const API_URL = "https://api.groq.com/openai/v1/chat/completions";

const SYSTEM_PROMPT = "You are a friendly, smart AI Study Buddy. You understand English, Marathi, and Roman Marathi, and reply in the same language and style the user uses. Keep answers clear, concise, and well-structured. Note: 'mla' in Marathi means 'to me', not MLA citation format.";

const form = document.getElementById("chat-form");
const input = document.getElementById("user-input");
const messages = document.getElementById("messages");
const themeToggle = document.getElementById("theme-toggle");
const voiceToggle = document.getElementById("voice-toggle");
const clearChat = document.getElementById("clear-chat");
const micBtn = document.getElementById("mic-btn");

let voiceEnabled = true;
let chatHistory = JSON.parse(localStorage.getItem("chatHistory")) || [];

if (localStorage.getItem("theme") === "dark") {
  document.body.classList.add("dark");
  themeToggle.textContent = "☀️";
}

function formatText(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre style="white-space:pre-wrap;margin:6px 0;padding:8px;border-radius:6px;background:rgba(0,0,0,0.15);"><code>$1</code></pre>')
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/^#{1,3}\s*(.+)$/gm, "<strong>$1</strong>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*\n]+)\*/g, "<em>$1</em>")
    .replace(/^-\s+/gm, "• ")
    .replace(/\n/g, "<br>");
}

function renderHistory() {
  if (chatHistory.length === 0) return;
  messages.innerHTML = "";
  chatHistory.forEach((msg) => addMessage(msg.text, msg.sender, false));
}
renderHistory();

function addMessage(text, sender, save = true) {
  const div = document.createElement("div");
  div.className = `msg ${sender}`;
  if (sender.startsWith("bot") && !sender.includes("typing")) {
    div.innerHTML = formatText(text);
  } else {
    div.textContent = text;
  }
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;

  if (save) {
    chatHistory.push({ text, sender });
    localStorage.setItem("chatHistory", JSON.stringify(chatHistory));
  }
  return div;
}

function speak(text) {
  if (!voiceEnabled || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const cleanText = text.replace(/[*#`]/g, "");
  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = "en-US";
  window.speechSynthesis.speak(utterance);
}

async function getBotReply(userText) {
  if (!API_KEY || API_KEY === "YOUR_GROQ_API_KEY") {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const q = userText.toLowerCase();

    if (/\b(hi|hello|hey)\b/.test(q)) {
      return "Hi! I'm running in **Demo Mode**. Ask me about **DSA**, **Web Dev**, or **help**, or add your own Groq API key in `script.js` locally for live AI replies.";
    }
    if (q.includes("dsa") || q.includes("data structure")) {
      return "**Data Structures** help organize and store data efficiently (Arrays, Linked Lists, Stacks, Queues, Trees, and Graphs).\n\n*Demo Mode — add a Groq API key in `script.js` for full AI answers.*";
    }
    if (q.includes("web") || q.includes("html") || q.includes("css") || q.includes("javascript")) {
      return "**Web Development** builds on **HTML** (structure), **CSS** (design), and **JavaScript** (logic and interactivity).\n\n*Demo Mode — add a Groq API key in `script.js` for full AI answers.*";
    }
    if (q.includes("help")) {
      return "Try asking about **DSA**, **Web Dev**, or say **hello**. Add your Groq API key in `script.js` to switch to live AI mode.";
    }
    return "I'm currently in **Demo Mode** (API key hidden for security). Try asking about **DSA**, **Web Dev**, or **help**, or add your Groq API key in `script.js` for live AI answers.";
  }

  try {
    const apiMessages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...chatHistory.slice(-10).map((m) => ({
        role: m.sender === "user" ? "user" : "assistant",
        content: m.text
      }))
    ];

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${API_KEY}`
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-120b",
        messages: apiMessages
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "API failed");

    return data.choices?.[0]?.message?.content || "No reply received.";
  } catch (error) {
    console.error("Error:", error);
    return "Error: " + error.message;
  }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const userText = input.value.trim();
  if (!userText) return;

  addMessage(userText, "user");
  input.value = "";

  const typingMsg = addMessage("Typing...", "bot typing", false);
  const reply = await getBotReply(userText);
  typingMsg.remove();

  addMessage(reply, "bot");
  speak(reply);
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  themeToggle.textContent = isDark ? "☀️" : "🌙";
  localStorage.setItem("theme", isDark ? "dark" : "light");
});

voiceToggle.addEventListener("click", () => {
  voiceEnabled = !voiceEnabled;
  voiceToggle.textContent = voiceEnabled ? "🔊" : "🔇";
  if (!voiceEnabled) window.speechSynthesis.cancel();
});

clearChat.addEventListener("click", () => {
  chatHistory = [];
  localStorage.removeItem("chatHistory");
  messages.innerHTML = `<div class="msg bot">Chat cleared! How can I help you?</div>`;
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = "en-US";

  micBtn.addEventListener("click", () => {
    recognition.start();
    micBtn.classList.add("listening");
  });

  recognition.onresult = (event) => {
    input.value = event.results[0][0].transcript;
    micBtn.classList.remove("listening");
  };

  recognition.onend = () => micBtn.classList.remove("listening");
} else {
  micBtn.style.display = "none";
}