// Novox Chatbot - Simple UI JavaScript Logic
// Distraction-free minimalist workspace operations

const uploadArea = document.getElementById("uploadArea");
const uploadContent = document.getElementById("uploadContent");
const uploadStatus = document.getElementById("uploadStatus");
const uploadSuccess = document.getElementById("uploadSuccess");
const statusText = document.getElementById("statusText");
const fileInput = document.getElementById("fileInput");
const activeDocInfo = document.getElementById("activeDocInfo");
const uploadAnotherBtn = document.getElementById("uploadAnotherBtn");

const emptyState = document.getElementById("emptyState");
const chatSection = document.getElementById("chatSection");
const messages = document.getElementById("messages");
const chatForm = document.getElementById("chatForm");
const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");
const clearChatBtn = document.getElementById("clearChatBtn");

let isProcessing = false;

// Compact Markdown text formatter
function formatMarkdown(text) {
  if (!text) return "";
  
  // Escape tags
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Code blocks
  html = html.replace(/```(?:[a-zA-Z0-9]+)?\n([\s\S]*?)\n```/g, '<pre><code>$1</code></pre>');
  
  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  
  // Bold
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  
  // Italic
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  
  // Lists
  let lines = html.split('\n');
  let inList = false;
  let inNumList = false;
  let processedLines = [];

  for (let line of lines) {
    let bulletMatch = line.match(/^[\*\-]\s+(.*)/);
    let numMatch = line.match(/^\d+\.\s+(.*)/);

    if (bulletMatch) {
      if (!inList) {
        processedLines.push('<ul>');
        inList = true;
      }
      processedLines.push(`<li>${bulletMatch[1]}</li>`);
    } else if (numMatch) {
      if (!inNumList) {
        processedLines.push('<ol>');
        inNumList = true;
      }
      processedLines.push(`<li>${numMatch[1]}</li>`);
    } else {
      if (inList) {
        processedLines.push('</ul>');
        inList = false;
      }
      if (inNumList) {
        processedLines.push('</ol>');
        inNumList = false;
      }
      processedLines.push(line);
    }
  }
  
  if (inList) processedLines.push('</ul>');
  if (inNumList) processedLines.push('</ol>');
  
  html = processedLines.join('\n');

  // Paragraph blocks
  let paragraphs = html.split(/\n{2,}/);
  html = paragraphs.map(p => {
    p = p.trim();
    if (!p) return "";
    if (p.startsWith('<h') || p.startsWith('<pre') || p.startsWith('<ul') || p.startsWith('<ol') || p.startsWith('<li>')) {
      return p;
    }
    return `<p>${p.replace(/\n/g, '<br>')}</p>`;
  }).join('');

  return html;
}

function showUploadStatus() {
  uploadContent.classList.add("hidden");
  uploadSuccess.classList.add("hidden");
  uploadStatus.classList.remove("hidden");
}

function showUploadSuccess(fileName) {
  uploadContent.classList.add("hidden");
  uploadStatus.classList.add("hidden");
  uploadSuccess.classList.remove("hidden");
  
  activeDocInfo.textContent = `Active Document: ${fileName}`;
  
  // Transition workspace
  emptyState.classList.add("hidden");
  chatSection.classList.remove("hidden");
}

function showUploadContent() {
  uploadContent.classList.remove("hidden");
  uploadStatus.classList.add("hidden");
  uploadSuccess.classList.add("hidden");
  
  emptyState.classList.remove("hidden");
  chatSection.classList.add("hidden");
}

function addMessage(text, role) {
  const div = document.createElement("div");
  div.className = `simple-message ${role}`;

  const label = document.createElement("div");
  label.className = "message-label";
  label.textContent = role === "user" ? "You" : "Assistant";

  const bubble = document.createElement("div");
  bubble.className = "simple-bubble";
  
  if (role === "bot") {
    bubble.innerHTML = formatMarkdown(text);
  } else {
    bubble.textContent = text;
  }

  div.appendChild(label);
  div.appendChild(bubble);
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

function showTyping() {
  const div = document.createElement("div");
  div.className = "simple-message bot";
  div.id = "typingIndicator";

  const label = document.createElement("div");
  label.className = "message-label";
  label.textContent = "Assistant";

  const bubble = document.createElement("div");
  bubble.className = "simple-bubble";
  
  const indicator = document.createElement("div");
  indicator.className = "simple-typing-indicator";
  indicator.innerHTML = "<span></span><span></span><span></span>";

  bubble.appendChild(indicator);
  div.appendChild(label);
  div.appendChild(bubble);
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
}

function removeTyping() {
  const typing = document.getElementById("typingIndicator");
  if (typing) typing.remove();
}

async function uploadPdf(file) {
  if (isProcessing) return;
  isProcessing = true;

  showUploadStatus();

  const formData = new FormData();
  formData.append("file", file);

  try {
    const resp = await fetch("/upload", {
      method: "POST",
      body: formData,
    });

    if (!resp.ok) {
      const err = await resp.json();
      throw new Error(err.detail || "Upload failed");
    }

    showUploadSuccess(file.name);
    messages.innerHTML = "";
    addMessage("Document parsed successfully. Ask me anything about its content!", "bot");
  } catch (err) {
    showUploadContent();
    alert("Error uploading file: " + err.message);
  } finally {
    isProcessing = false;
  }
}

async function askQuestion(question) {
  if (!question.trim()) return;

  sendBtn.disabled = true;
  questionInput.disabled = true;
  addMessage(question, "user");
  showTyping();
  questionInput.value = "";

  try {
    const resp = await fetch("/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });

    removeTyping();

    if (!resp.ok) {
      const err = await resp.json();
      throw new Error(err.detail || "Failed to fetch response");
    }

    const data = await resp.json();
    addMessage(data.answer, "bot");
  } catch (err) {
    removeTyping();
    addMessage("Error: " + err.message, "bot");
  } finally {
    sendBtn.disabled = false;
    questionInput.disabled = false;
    questionInput.focus();
  }
}

// Upload box triggers
uploadArea.addEventListener("click", (e) => {
  if (e.target.id === "uploadAnotherBtn") return; // prevent duplicate clicks on input
  if (!uploadContent.classList.contains("hidden")) {
    fileInput.click();
  }
});

uploadArea.addEventListener("dragover", (e) => {
  e.preventDefault();
});

uploadArea.addEventListener("drop", (e) => {
  e.preventDefault();
  const files = e.dataTransfer.files;
  if (files.length > 0 && files[0].type === "application/pdf") {
    uploadPdf(files[0]);
  } else {
    alert("Please upload a valid PDF document.");
  }
});

fileInput.addEventListener("change", () => {
  if (fileInput.files.length > 0) {
    uploadPdf(fileInput.files[0]);
    fileInput.value = "";
  }
});

uploadAnotherBtn.addEventListener("click", (e) => {
  e.stopPropagation(); // prevent triggering parent file picker
  showUploadContent();
});

clearChatBtn.addEventListener("click", () => {
  if (confirm("Clear conversation history?")) {
    messages.innerHTML = "";
    addMessage("Chat history cleared. How can I help you?", "bot");
  }
});

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  askQuestion(questionInput.value);
});
