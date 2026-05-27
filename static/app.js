// Novox Chatbot - Premium JavaScript Logic
// Handles file upload, drag-and-drop animations, dual-pane layouts, and client-side markdown formatting.

const uploadArea = document.getElementById("uploadArea");
const uploadContent = document.getElementById("uploadContent");
const uploadStatus = document.getElementById("uploadStatus");
const uploadSuccess = document.getElementById("uploadSuccess");
const statusText = document.getElementById("statusText");
const successText = document.getElementById("successText");
const fileInput = document.getElementById("fileInput");
const chatSection = document.getElementById("chatSection");
const messages = document.getElementById("messages");
const chatForm = document.getElementById("chatForm");
const questionInput = document.getElementById("questionInput");
const sendBtn = document.getElementById("sendBtn");
const uploadAnotherBtn = document.getElementById("uploadAnotherBtn");

// New dynamic design elements
const welcomeScreen = document.getElementById("welcomeScreen");
const fileDetailsCard = document.getElementById("fileDetailsCard");
const activeFileName = document.getElementById("activeFileName");
const activeFileSize = document.getElementById("activeFileSize");
const controlCard = document.getElementById("controlCard");
const clearChatBtn = document.getElementById("clearChatBtn");

let isProcessing = false;

// Format file sizes into human-readable versions
function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Client-side markdown formatter for highly-readable bot bubbles
function formatMarkdown(text) {
  if (!text) return "";
  
  // Escape HTML tags to prevent arbitrary code execution / markup injection
  let html = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // 1. Code blocks: ```language ... ```
  html = html.replace(/```(?:[a-zA-Z0-9]+)?\n([\s\S]*?)\n```/g, '<pre><code>$1</code></pre>');
  
  // 2. Inline code: `code`
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  
  // 3. Bold: **text**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  
  // 4. Italic: *text* or _text_
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(/_([^_]+)_/g, '<em>$1</em>');

  // 5. Headers: ### H3, ## H2, # H1
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // 6. Lists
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

  // 7. Paragraph blocks split by double newlines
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

function showUploadStatus(text) {
  uploadContent.classList.add("hidden");
  uploadSuccess.classList.add("hidden");
  uploadStatus.classList.remove("hidden");
  statusText.textContent = text;
}

function showUploadSuccess(text, fileName, fileSize) {
  uploadContent.classList.add("hidden");
  uploadStatus.classList.add("hidden");
  uploadSuccess.classList.remove("hidden");
  successText.textContent = text;
  
  // Update details card
  activeFileName.textContent = fileName;
  activeFileSize.textContent = formatFileSize(fileSize);
  
  // Transition workspace views
  welcomeScreen.classList.add("hidden");
  chatSection.classList.remove("hidden");
  fileDetailsCard.classList.remove("hidden");
  controlCard.classList.remove("hidden");
}

function showUploadContent() {
  uploadContent.classList.remove("hidden");
  uploadStatus.classList.add("hidden");
  uploadSuccess.classList.add("hidden");
  fileDetailsCard.classList.add("hidden");
  controlCard.classList.add("hidden");
}

function addMessage(text, role) {
  const div = document.createElement("div");
  div.className = `message ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "U" : "R";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  
  if (role === "bot") {
    // Format LLM outputs to support rich formatted markdown HTML
    bubble.innerHTML = formatMarkdown(text);
  } else {
    bubble.textContent = text;
  }

  div.appendChild(avatar);
  div.appendChild(bubble);
  messages.appendChild(div);
  messages.scrollTop = messages.scrollHeight;
  return div;
}

function showTyping() {
  const div = document.createElement("div");
  div.className = "message bot typing";
  div.id = "typingIndicator";

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = "R";

  const bubble = document.createElement("div");
  bubble.className = "bubble";
  
  const dots = document.createElement("div");
  dots.className = "typing-dots";
  dots.innerHTML = "<span></span><span></span><span></span>";

  bubble.appendChild(dots);
  div.appendChild(avatar);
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

  showUploadStatus("Uploading document...");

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

    showUploadSuccess("PDF indexed successfully!", file.name, file.size);
    messages.innerHTML = "";
    addMessage("Document parsed & RAG pipeline prepared! Ask me anything about its contents.", "bot");
  } catch (err) {
    showUploadContent();
    alert("Error indexing document: " + err.message);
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
      throw new Error(err.detail || "Failed to get answer");
    }

    const data = await resp.json();
    addMessage(data.answer, "bot");
  } catch (err) {
    removeTyping();
    addMessage("Error getting answer: " + err.message, "bot");
  } finally {
    sendBtn.disabled = false;
    questionInput.disabled = false;
    questionInput.focus();
  }
}

// Event Listeners for Upload Interaction
uploadArea.addEventListener("click", () => {
  if (!uploadContent.classList.contains("hidden")) {
    fileInput.click();
  }
});

uploadArea.addEventListener("dragover", (e) => {
  e.preventDefault();
  uploadArea.classList.add("dragover");
});

uploadArea.addEventListener("dragleave", () => {
  uploadArea.classList.remove("dragover");
});

uploadArea.addEventListener("drop", (e) => {
  e.preventDefault();
  uploadArea.classList.remove("dragover");
  const files = e.dataTransfer.files;
  if (files.length > 0 && files[0].type === "application/pdf") {
    uploadPdf(files[0]);
  } else {
    alert("Invalid file format. Please drop a valid PDF document.");
  }
});

fileInput.addEventListener("change", () => {
  if (fileInput.files.length > 0) {
    uploadPdf(fileInput.files[0]);
    fileInput.value = "";
  }
});

// Re-upload and Control Buttons
uploadAnotherBtn.addEventListener("click", () => {
  showUploadContent();
  chatSection.classList.add("hidden");
  welcomeScreen.classList.remove("hidden");
});

clearChatBtn.addEventListener("click", () => {
  if (confirm("Are you sure you want to clear this conversation history?")) {
    messages.innerHTML = "";
    addMessage("Chat history cleared. How can I help you with this document?", "bot");
  }
});

chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  askQuestion(questionInput.value);
});
