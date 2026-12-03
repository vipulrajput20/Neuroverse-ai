
/* =========================================================
   NEUROVERSE AI — ADVANCED FRONTEND ENGINE
   Groq Streaming | Markdown | Code Highlighting
   Persistent Chat Memory | Quick Prompts | UI Interactions
========================================================= */

"use strict";

// =========================================================
// 1. CONFIGURATION
// =========================================================

const CONFIG = {
    apiUrl: "/api/chat",
    healthUrl: "/api/health",

    maxMessageLength: 2000,
    maxHistory: 20,

    requestTimeout: 50000,
    connectionCheckInterval: 30000,

    storageKey: "neuroverse-chat-memory-v1"
};

let chatHistory = [];
let isGenerating = false;
let activeController = null;
let markdownReady = Promise.resolve();

// =========================================================
// 2. DOM ELEMENTS
// =========================================================

const findElement = (...selectors) => {
    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) return element;
    }

    return null;
};

let chatInput;
let chatForm;
let sendButton;
let chatContainer;
let welcomeScreen;

// =========================================================
// 3. INITIALIZATION
// =========================================================

document.addEventListener("DOMContentLoaded", initializeApp);

async function initializeApp() {

    console.log("🚀 NEUROVERSE AI initialized");

    chatInput = findElement(
        "#chatInput",
        "#messageInput",
        "#userInput",
        "#promptInput",
        "#message-input",
        "textarea"
    );

    chatForm = findElement(
        "#chatForm",
        "#chat-form",
        "#messageForm"
    );

    sendButton = findElement(
        "#chatSend",
        "#sendBtn",
        "#sendButton",
        "#send-btn",
        "#send-button",
        "[data-send]"
    );

    chatContainer = findElement(
        "#chatMessages",
        "#messages",
        "#chatContainer",
        "#chat-container",
        ".chat-messages",
        ".messages-container"
    );

    welcomeScreen = findElement(
        "#welcomeScreen",
        ".welcome-screen",
        ".welcome"
    );

    // Load Markdown libraries
    markdownReady = loadMarkdownLibraries();

    // Restore previous conversation
    await markdownReady;
    restoreChatMemory();

    // Initialize features
    setupChat();
    setupKeyboardShortcuts();
    setupTextarea();
    setupQuickPrompts();
    setupNewChat();
    setupCopyButtons();
    setupThemeControls();
    setupClock();
    setupAnimations();
    setupConnectionCheck();

    setupHeroButtons();
    setupIdeaAnalyzer();
    setupNavigation();

    console.log("NEUROVERSE AI engine ready.");
}

// =========================================================
// 4. LOAD MARKDOWN LIBRARIES
// =========================================================

function loadExternalScript(src) {

    return new Promise((resolve, reject) => {

        const existing = [...document.scripts].find(
            script => script.src === src
        );

        if (existing) {

            if (
                existing.dataset.loaded === "true" ||
                existing.dataset.loaded === "already-loaded"
            ) {
                resolve();
                return;
            }

            existing.addEventListener("load", resolve, {
                once: true
            });

            existing.addEventListener("error", reject, {
                once: true
            });

            return;
        }

        const script = document.createElement("script");

        script.src = src;
        script.async = true;

        script.onload = () => {
            script.dataset.loaded = "true";
            resolve();
        };

        script.onerror = () => {
            reject(new Error("Could not load library: " + src));
        };

        document.head.appendChild(script);
    });
}

async function loadMarkdownLibraries() {

    try {

        if (!window.marked) {
            await loadExternalScript(
                "https://cdn.jsdelivr.net/npm/marked/marked.min.js"
            );
        }

        if (!window.DOMPurify) {
            await loadExternalScript(
                "https://cdn.jsdelivr.net/npm/dompurify@3.2.6/dist/purify.min.js"
            );
        }

        if (!window.hljs) {
            await loadExternalScript(
                "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/highlight.min.js"
            );
        }

        console.log("Markdown libraries loaded.");

    } catch (error) {

        console.warn(
            "Markdown library loading issue:",
            error.message
        );
    }
}

// =========================================================
// 5. PERSISTENT CHAT MEMORY
// =========================================================

function saveChatMemory() {

    try {

        const memory = chatHistory.slice(
            -CONFIG.maxHistory
        );

        localStorage.setItem(
            CONFIG.storageKey,
            JSON.stringify(memory)
        );

    } catch (error) {

        console.error(
            "Could not save chat memory:",
            error
        );

        showToast(
            "Chat memory could not be saved.",
            "error"
        );
    }
}

function restoreChatMemory() {

    try {

        if (!chatContainer) {
            console.warn("Chat container not found.");
            return;
        }

        const savedMemory = localStorage.getItem(
            CONFIG.storageKey
        );

        if (!savedMemory) return;

        const parsedMemory = JSON.parse(savedMemory);

        if (!Array.isArray(parsedMemory)) return;

        chatHistory = parsedMemory
            .filter(item =>
                item &&
                ["user", "assistant"].includes(item.role) &&
                typeof item.content === "string"
            )
            .slice(-CONFIG.maxHistory);

        if (chatHistory.length === 0) return;

        chatHistory.forEach(item => {

            addMessage(
                item.role,
                item.content
            );
        });

        hideWelcomeScreen();

        console.log(
            "Previous conversation restored:",
            chatHistory.length,
            "messages"
        );

    } catch (error) {

        console.error(
            "Memory restoration failed:",
            error
        );

        chatHistory = [];
    }
}

function clearChatMemory() {

    chatHistory = [];

    try {

        localStorage.removeItem(
            CONFIG.storageKey
        );

    } catch (error) {

        console.warn(
            "Could not clear saved memory:",
            error
        );
    }
}

// =========================================================
// 6. CHAT SETUP
// =========================================================

function setupChat() {

    if (chatForm) {

        chatForm.addEventListener("submit", event => {

            event.preventDefault();

            sendMessage();
        });
    }

    if (chatInput) {

        chatInput.addEventListener("keydown", event => {

            if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.isComposing
            ) {

                event.preventDefault();

                sendMessage();
            }
        });

        chatInput.addEventListener(
            "input",
            updateSendButton
        );
    }

    if (sendButton && !chatForm) {

        sendButton.addEventListener(
            "click",
            sendMessage
        );
    }

    updateSendButton();
}

function updateSendButton() {

    if (!sendButton || !chatInput) return;

    const hasText = chatInput.value.trim().length > 0;

    sendButton.disabled = !hasText || isGenerating;

    sendButton.style.opacity = hasText ? "1" : "0.65";
}

// =========================================================
// 7. SEND MESSAGE
// =========================================================

async function sendMessage() {

    if (!chatInput || isGenerating) return;

    const message = chatInput.value.trim();

    if (!message) return;

    if (message.length > CONFIG.maxMessageLength) {

        showToast(
            `Message limit is ${CONFIG.maxMessageLength} characters.`,
            "error"
        );

        return;
    }

    chatInput.value = "";

    autoResizeTextarea();
    updateSendButton();

    hideWelcomeScreen();

    // Display user message
    addMessage("user", message);

    // Previous conversation for AI context
    const previousHistory = chatHistory.slice(
        -CONFIG.maxHistory
    );

    chatHistory.push({
        role: "user",
        content: message
    });

    // Save user message immediately
    chatHistory = chatHistory.slice(
        -CONFIG.maxHistory
    );

    saveChatMemory();

    setGenerating(true);

    const typingIndicator = showTypingIndicator();

    let answer = "";
    let assistantWrapper = null;
    let reader = null;

    activeController = new AbortController();

    const controller = activeController;

    const timeoutId = setTimeout(() => {

        controller.abort();

    }, CONFIG.requestTimeout);

    try {

        await markdownReady;

        const response = await fetch(CONFIG.apiUrl, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            signal: controller.signal,

            body: JSON.stringify({

                message: message,

                history: previousHistory

            })
        });

        if (!response.ok) {

            const data = await response.json().catch(() => ({}));

            throw new Error(
                data.error ||
                data.message ||
                `Server error (${response.status})`
            );
        }

        if (!response.body) {

            throw new Error(
                "Streaming is not supported by this browser."
            );
        }

        const contentType =
            response.headers.get("content-type") || "";

        if (!contentType.includes("text/plain")) {

            throw new Error(
                "Unexpected response format from server."
            );
        }

        reader = response.body.getReader();

        const decoder = new TextDecoder();

        removeTypingIndicator(typingIndicator);

        assistantWrapper = addMessage("assistant", "");

        if (!assistantWrapper) {

            throw new Error(
                "Could not create AI message."
            );
        }

        const bubble = assistantWrapper.querySelector(
            ".message-bubble"
        );

        if (!bubble) {

            throw new Error(
                "AI message container not found."
            );
        }

        // Streaming loop
        while (true) {

            const { done, value } = await reader.read();

            if (done) break;

            const chunk = decoder.decode(value, {
                stream: true
            });

            if (!chunk) continue;

            answer += chunk;

            bubble.innerHTML = renderMarkdown(answer);

            decorateCodeBlocks(bubble);

            scrollToBottom();
        }

        answer += decoder.decode();

        if (!answer.trim()) {

            throw new Error(
                "The AI returned an empty response."
            );
        }

        // Final render
        bubble.innerHTML = renderMarkdown(answer);

        decorateCodeBlocks(bubble);

        // Save assistant response
        chatHistory.push({
            role: "assistant",
            content: answer
        });

        chatHistory = chatHistory.slice(
            -CONFIG.maxHistory
        );

        saveChatMemory();

        console.log(
            "AI streaming completed successfully."
        );

    } catch (error) {

        removeTypingIndicator(typingIndicator);

        console.error(
            "NEUROVERSE AI error:",
            error
        );

        if (assistantWrapper && answer.trim()) {

            const bubble = assistantWrapper.querySelector(
                ".message-bubble"
            );

            if (bubble) {

                bubble.innerHTML = renderMarkdown(answer);

                decorateCodeBlocks(bubble);

                const interrupted = document.createElement("div");

                interrupted.className = "stream-warning";

                interrupted.textContent =
                    "⚠️ Connection interrupted. Please try again.";

                bubble.appendChild(interrupted);
            }

        } else {

            addMessage(
                "assistant",
                getFriendlyError(error)
            );
        }

        showToast(
            "AI connection failed.",
            "error"
        );

    } finally {

        clearTimeout(timeoutId);

        if (reader) {

            try {
                reader.releaseLock();
            } catch (error) {
                // Ignore cleanup errors.
            }
        }

        activeController = null;

        setGenerating(false);

        if (chatInput) {
            chatInput.focus();
        }

        scrollToBottom();
    }
}

// =========================================================
// 8. FRIENDLY ERROR MESSAGES
// =========================================================

function getFriendlyError(error) {

    const message = String(
        error?.message || ""
    ).toLowerCase();

    if (
        error?.name === "AbortError" ||
        message.includes("aborted")
    ) {

        return [
            "⚠️ **Request timed out**",
            "",
            "The AI took too long to respond.",
            "Please try again."
        ].join("\n");
    }

    if (
        message.includes("failed to fetch") ||
        message.includes("networkerror")
    ) {

        return [
            "⚠️ **Connection problem**",
            "",
            "I couldn't connect to the AI server.",
            "",
            "Please check:",
            "1. Is your Node.js server running?",
            "2. Are you opening the app through `http://localhost:3000`?",
            "3. Is your internet connection working?"
        ].join("\n");
    }

    if (
        message.includes("quota") ||
        message.includes("rate limit") ||
        message.includes("429")
    ) {

        return [
            "⚠️ **AI usage limit reached**",
            "",
            "The AI provider may have reached its usage limit.",
            "Please try again later."
        ].join("\n");
    }

    if (
        message.includes("api key") ||
        message.includes("unauthorized") ||
        message.includes("401") ||
        message.includes("403")
    ) {

        return [
            "⚠️ **API configuration issue**",
            "",
            "The AI service rejected the request.",
            "Check your API key and server configuration."
        ].join("\n");
    }

    return [
        "⚠️ **Something went wrong**",
        "",
        error?.message || "Unknown error",
        "",
        "Check your server terminal and try again."
    ].join("\n");
}

// =========================================================
// 9. MARKDOWN RENDERING
// =========================================================

function renderMarkdown(content) {

    if (!window.marked || !window.DOMPurify) {

        const escaped = escapeHTML(content);

        return escaped.replace(/\n/g, "<br>");
    }

    const rawHTML = window.marked.parse(content, {

        gfm: true,

        breaks: true

    });

    return window.DOMPurify.sanitize(rawHTML, {

        USE_PROFILES: {
            html: true
        },

        ADD_ATTR: [
            "class",
            "target",
            "rel"
        ]
    });
}

function escapeHTML(value) {

    return String(value).replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );
}

// =========================================================
// 10. CODE HIGHLIGHTING + CODE COPY
// =========================================================

function decorateCodeBlocks(container) {

    if (!container) return;

    container.querySelectorAll("pre").forEach(pre => {

        if (pre.dataset.decorated === "true") return;

        const code = pre.querySelector("code");

        if (!code) return;

        pre.dataset.decorated = "true";

        if (window.hljs) {

            try {

                window.hljs.highlightElement(code);

            } catch (error) {

                console.warn(
                    "Code highlighting failed."
                );
            }
        }

        const codeHeader = document.createElement("div");

        codeHeader.className = "code-header";

        const languageClass = [...code.classList].find(
            item => item.startsWith("language-")
        );

        const language = languageClass
            ? languageClass.replace("language-", "")
            : "CODE";

        const languageLabel = document.createElement("span");

        languageLabel.className = "code-language";

        languageLabel.textContent = language.toUpperCase();

        const copyButton = document.createElement("button");

        copyButton.type = "button";

        copyButton.className = "code-copy-btn";

        copyButton.textContent = "Copy";

        copyButton.addEventListener("click", async () => {

            try {

                await copyText(code.innerText);

                copyButton.textContent = "Copied!";

                showToast(
                    "Code copied!",
                    "success"
                );

                setTimeout(() => {
                    copyButton.textContent = "Copy";
                }, 1500);

            } catch (error) {

                showToast(
                    "Could not copy code.",
                    "error"
                );
            }
        });

        codeHeader.appendChild(languageLabel);

        codeHeader.appendChild(copyButton);

        pre.insertBefore(codeHeader, pre.firstChild);
    });
}

// =========================================================
// 11. CREATE CHAT MESSAGE
// =========================================================

function addMessage(role, content) {

    if (!chatContainer) {

        console.error(
            "Chat container not found. Check index.html."
        );

        showToast(
            "Chat container not found.",
            "error"
        );

        return null;
    }

    const wrapper = document.createElement("div");

    wrapper.className =
        role === "user"
            ? "message chat-message user-message"
            : "message chat-message assistant-message";

    wrapper.dataset.role = role;

    wrapper.dataset.generated = "true";

    // Avatar
    if (role === "assistant") {

        const avatar = document.createElement("div");

        avatar.className = "message-avatar";

        avatar.textContent = "✳";

        wrapper.appendChild(avatar);
    }

    const contentWrapper = document.createElement("div");

    contentWrapper.className = "message-content";

    if (role === "assistant") {

        const label = document.createElement("div");

        label.className = "message-label";

        label.textContent = "NEUROVERSE AI";

        contentWrapper.appendChild(label);
    }

    const bubble = document.createElement("div");

    bubble.className = "message-bubble";

    if (role === "assistant") {

        bubble.innerHTML = renderMarkdown(content);

        decorateCodeBlocks(bubble);

    } else {

        bubble.textContent = content;
    }

    const actions = document.createElement("div");

    actions.className = "message-actions";

    const copyButton = document.createElement("button");

    copyButton.type = "button";

    copyButton.className = "message-copy-btn";

    copyButton.textContent = "⧉";

    copyButton.setAttribute(
        "aria-label",
        "Copy message"
    );

    copyButton.addEventListener("click", async () => {

        try {

            await copyText(content);

            copyButton.textContent = "✓";

            showToast(
                "Message copied!",
                "success"
            );

            setTimeout(() => {
                copyButton.textContent = "⧉";
            }, 1500);

        } catch (error) {

            showToast(
                "Unable to copy message.",
                "error"
            );
        }
    });

    actions.appendChild(copyButton);

    contentWrapper.appendChild(bubble);

    contentWrapper.appendChild(actions);

    wrapper.appendChild(contentWrapper);

    chatContainer.appendChild(wrapper);

    scrollToBottom();

    return wrapper;
}

// =========================================================
// 12. TYPING INDICATOR
// =========================================================

function showTypingIndicator() {

    const indicator = document.createElement("div");

    indicator.className =
        "message chat-message assistant-message typing-indicator";

    indicator.dataset.generated = "true";

    indicator.innerHTML = `
        <div class="message-avatar">✳</div>

        <div class="message-content">

            <div class="message-label">
                NEUROVERSE AI
            </div>

            <div class="message-bubble typing-bubble"
                 aria-label="AI is thinking">

                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>

            </div>

        </div>
    `;

    if (chatContainer) {

        chatContainer.appendChild(indicator);

        scrollToBottom();
    }

    return indicator;
}

function removeTypingIndicator(indicator) {

    if (!indicator) return;

    indicator.remove();
}

// =========================================================
// 13. GENERATING STATE
// =========================================================

function setGenerating(state) {

    isGenerating = state;

    if (chatInput) {

        chatInput.disabled = state;

        chatInput.placeholder = state
            ? "NEUROVERSE AI is thinking..."
            : "Ask anything...";
    }

    if (sendButton) {

        sendButton.disabled = state;

        sendButton.classList.toggle(
            "is-generating",
            state
        );
    }

    updateSendButton();
}

// =========================================================
// 14. WELCOME SCREEN
// =========================================================

function hideWelcomeScreen() {

    if (!welcomeScreen) return;

    welcomeScreen.classList.add("hidden");

    welcomeScreen.style.transition =
        "opacity 0.3s ease, transform 0.3s ease";

    welcomeScreen.style.opacity = "0";

    welcomeScreen.style.transform = "translateY(-10px)";

    setTimeout(() => {

        welcomeScreen.style.display = "none";

    }, 300);
}

// =========================================================
// 15. QUICK PROMPTS
// =========================================================

function setupQuickPrompts() {

    const buttons = document.querySelectorAll(
        "[data-prompt], " +
        ".suggestion-card, " +
        ".quick-prompt, " +
        ".prompt-card, " +
        ".suggestion-btn"
    );

    buttons.forEach(button => {

        button.addEventListener("click", () => {

            const prompt =
                button.dataset.prompt ||
                button.textContent.trim();

            if (!prompt || !chatInput) return;

            chatInput.value = prompt;

            updateSendButton();

            autoResizeTextarea();

            sendMessage();
        });
    });
}

// =========================================================
// 16. NEW CHAT
// =========================================================

function setupNewChat() {

    const buttons = document.querySelectorAll(
        "#newChat, " +
        "#new-chat, " +
        "#newChatBtn, " +
        ".new-chat-btn, " +
        "[data-new-chat]"
    );

    buttons.forEach(button => {

        button.addEventListener(
            "click",
            startNewChat
        );
    });
}

function startNewChat() {

    if (isGenerating) {

        showToast(
            "Please wait for the current response to finish.",
            "error"
        );

        return;
    }

    // Clear saved conversation
    clearChatMemory();

    if (chatContainer) {

        chatContainer
            .querySelectorAll('[data-generated="true"]')
            .forEach(element => element.remove());
    }

    if (chatInput) {

        chatInput.value = "";

        autoResizeTextarea();

        chatInput.focus();
    }

    if (welcomeScreen) {

        welcomeScreen.style.display = "";

        welcomeScreen.style.opacity = "1";

        welcomeScreen.style.transform = "";

        welcomeScreen.classList.remove("hidden");
    }

    updateSendButton();

    showToast(
        "New conversation started.",
        "success"
    );
}

// =========================================================
// 17. COPY BUTTONS
// =========================================================

function setupCopyButtons() {

    document.addEventListener("click", async event => {

        const button = event.target.closest(
            "[data-copy], .copy-btn, #copyResponse"
        );

        if (!button) return;

        const selector = button.dataset.copy;

        let textToCopy = "";

        if (selector) {

            const target = document.querySelector(selector);

            if (target) {
                textToCopy = target.innerText;
            }

        } else {

            const message = button.closest(
                ".message, .chat-message"
            );

            const bubble = message?.querySelector(
                ".message-bubble"
            );

            textToCopy = bubble?.innerText || "";
        }

        if (!textToCopy) return;

        try {

            await copyText(textToCopy);

            showToast(
                "Copied to clipboard!",
                "success"
            );

        } catch (error) {

            showToast(
                "Copy failed.",
                "error"
            );
        }
    });
}

async function copyText(text) {

    if (
        navigator.clipboard &&
        window.isSecureContext
    ) {

        await navigator.clipboard.writeText(text);

        return;
    }

    const textarea = document.createElement("textarea");

    textarea.value = text;

    textarea.style.position = "fixed";

    textarea.style.opacity = "0";

    document.body.appendChild(textarea);

    textarea.select();

    const success = document.execCommand("copy");

    textarea.remove();

    if (!success) {

        throw new Error("Copy operation failed.");
    }
}

// =========================================================
// 18. KEYBOARD SHORTCUTS
// =========================================================

function setupKeyboardShortcuts() {

    document.addEventListener("keydown", event => {

        // Ctrl + Shift + O = New Chat
        if (
            event.ctrlKey &&
            event.shiftKey &&
            event.key.toLowerCase() === "o"
        ) {

            event.preventDefault();

            startNewChat();
        }

        // Escape = Focus message input
        if (
            event.key === "Escape" &&
            chatInput
        ) {

            chatInput.focus();
        }
    });
}

// =========================================================
// 19. TEXTAREA AUTO RESIZE
// =========================================================

function setupTextarea() {

    if (!chatInput) return;

    chatInput.style.overflowY = "auto";

    chatInput.addEventListener(
        "input",
        autoResizeTextarea
    );
}

function autoResizeTextarea() {

    if (!chatInput) return;

    chatInput.style.height = "auto";

    chatInput.style.height =
        Math.min(chatInput.scrollHeight, 180) + "px";
}

// =========================================================
// 20. TOAST NOTIFICATIONS
// =========================================================

function showToast(message, type = "info") {

    let toast = document.querySelector(
        "#neuroverseToast"
    );

    if (!toast) {

        toast = document.createElement("div");

        toast.id = "neuroverseToast";

        Object.assign(toast.style, {

            position: "fixed",

            bottom: "24px",

            left: "50%",

            transform: "translateX(-50%) translateY(20px)",

            padding: "12px 20px",

            borderRadius: "12px",

            background: "rgba(18, 22, 38, 0.96)",

            color: "#ffffff",

            border: "1px solid rgba(140, 120, 255, 0.4)",

            boxShadow: "0 10px 40px rgba(0,0,0,0.3)",

            zIndex: "99999",

            opacity: "0",

            transition: "all 0.25s ease",

            maxWidth: "90vw",

            textAlign: "center",

            fontSize: "14px",

            pointerEvents: "none"
        });

        document.body.appendChild(toast);
    }

    clearTimeout(toast._hideTimer);

    toast.textContent = message;

    toast.style.borderColor =
        type === "error"
            ? "rgba(255, 80, 100, 0.7)"
            : "rgba(140, 120, 255, 0.5)";

    requestAnimationFrame(() => {

        toast.style.opacity = "1";

        toast.style.transform =
            "translateX(-50%) translateY(0)";
    });

    toast._hideTimer = setTimeout(() => {

        toast.style.opacity = "0";

        toast.style.transform =
            "translateX(-50%) translateY(20px)";

    }, 2800);
}

// =========================================================
// 21. THEME CONTROLS
// =========================================================

function setupThemeControls() {

    const buttons = document.querySelectorAll(
        "[data-theme-toggle], #themeToggle, .theme-toggle"
    );

    buttons.forEach(button => {

        button.addEventListener("click", toggleTheme);
    });

    try {

        const savedTheme = localStorage.getItem(
            "neuroverse-theme"
        );

        if (savedTheme === "light") {

            document.body.classList.add("light-theme");
        }

    } catch (error) {

        console.warn("Theme storage unavailable.");
    }
}

function toggleTheme() {

    document.body.classList.toggle("light-theme");

    const lightMode =
        document.body.classList.contains("light-theme");

    try {

        localStorage.setItem(
            "neuroverse-theme",
            lightMode ? "light" : "dark"
        );

    } catch (error) {
        // Current-session theme still works.
    }

    showToast(
        lightMode ? "Light mode enabled." : "Dark mode enabled.",
        "success"
    );
}

// =========================================================
// 22. LIVE CLOCK
// =========================================================

function setupClock() {

    const elements = document.querySelectorAll(
        "#liveClock, #clock, [data-live-clock]"
    );

    if (!elements.length) return;

    function updateClock() {

        const now = new Date();

        const time = now.toLocaleTimeString(
            "en-IN",
            {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: false
            }
        );

        elements.forEach(element => {

            element.textContent = time;
        });
    }

    updateClock();

    setInterval(updateClock, 1000);
}

// =========================================================
// 23. UI ANIMATIONS
// =========================================================

function setupAnimations() {

    const animatedElements = document.querySelectorAll(
        "[data-animate], .animate-on-scroll"
    );

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver(

            entries => {

                entries.forEach(entry => {

                    if (!entry.isIntersecting) return;

                    entry.target.classList.add("is-visible");

                    observer.unobserve(entry.target);
                });
            },

            {
                threshold: 0.12
            }
        );

        animatedElements.forEach(element => {

            observer.observe(element);
        });

    } else {

        animatedElements.forEach(element => {

            element.classList.add("is-visible");
        });
    }

    // Pointer glow
    const glowElements = document.querySelectorAll(
        ".glass-card, .feature-card, .suggestion-card"
    );

    glowElements.forEach(element => {

        element.addEventListener("pointermove", event => {

            const rect = element.getBoundingClientRect();

            const x = event.clientX - rect.left;

            const y = event.clientY - rect.top;

            element.style.setProperty(
                "--mouse-x",
                `${x}px`
            );

            element.style.setProperty(
                "--mouse-y",
                `${y}px`
            );
        });
    });
}

// =========================================================
// 24. SERVER CONNECTION CHECK
// =========================================================

function setupConnectionCheck() {

    const elements = document.querySelectorAll(
        "#connectionStatus, " +
        "#serverStatus, " +
        "[data-connection-status]"
    );

    if (!elements.length) return;

    function updateStatus(connected) {

        elements.forEach(element => {

            element.textContent = connected
                ? "SYSTEM ONLINE"
                : "SYSTEM OFFLINE";

            element.classList.toggle(
                "online",
                connected
            );

            element.classList.toggle(
                "offline",
                !connected
            );

            element.setAttribute(
                "aria-label",
                connected
                    ? "Server online"
                    : "Server offline"
            );
        });
    }

    async function checkServer() {

        try {

            const response = await fetch(
                CONFIG.healthUrl,
                {
                    method: "GET",
                    cache: "no-store"
                }
            );

            updateStatus(response.ok);

        } catch (error) {

            updateStatus(false);
        }
    }

    checkServer();

    setInterval(
        checkServer,
        CONFIG.connectionCheckInterval
    );
}

// =========================================================
// 25. HERO BUTTONS
// =========================================================

function setupHeroButtons() {

    const startButton = document.querySelector(
        "#startBtn"
    );

    const exploreButton = document.querySelector(
        "#exploreBtn"
    );

    if (startButton) {

        startButton.addEventListener("click", () => {

            const chatSection = findElement(
                "#chat",
                "#chatbot",
                ".chat-section"
            );

            chatSection?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

            setTimeout(() => {
                chatInput?.focus();
            }, 500);
        });
    }

    if (exploreButton) {

        exploreButton.addEventListener("click", () => {

            const target = findElement(
                "#features",
                "#ideaAnalyzer",
                "#analyzer"
            );

            target?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });
    }
}

// =========================================================
// 26. IDEA ANALYZER
// =========================================================

function setupIdeaAnalyzer() {

    const ideaInput = findElement(
        "#ideaInput"
    );

    const analyzeButton = findElement(
        "#analyzeBtn"
    );

    const ideaMessage = findElement(
        "#ideaMessage"
    );

    if (!ideaInput || !analyzeButton) return;

    analyzeButton.addEventListener("click", analyzeIdea);

    ideaInput.addEventListener("keydown", event => {

        if (
            event.key === "Enter" &&
            !event.shiftKey &&
            !event.isComposing
        ) {

            event.preventDefault();

            analyzeIdea();
        }
    });

    async function analyzeIdea() {

        const idea = ideaInput.value.trim();

        if (!idea) {

            if (ideaMessage) {

                ideaMessage.textContent =
                    "Please enter your idea first.";
            }

            return;
        }

        if (isGenerating) {

            showToast(
                "Please wait for the current response.",
                "error"
            );

            return;
        }

        if (ideaMessage) {

            ideaMessage.textContent =
                "Your idea is being analyzed...";
        }

        const prompt = [
            "Act as a professional idea analyst.",
            "Analyze the following idea in a clear and structured way.",
            "",
            "Include:",
            "1. Idea overview",
            "2. Problem it solves",
            "3. Target audience",
            "4. Required technologies",
            "5. Development roadmap",
            "6. Possible challenges",
            "7. Future potential",
            "",
            "My idea:",
            idea
        ].join("\n");

        if (chatInput) {

            chatInput.value = prompt;

            updateSendButton();

            autoResizeTextarea();

            const chatSection = findElement(
                "#chat",
                "#chatbot",
                ".chat-section"
            );

            chatSection?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

            await sendMessage();

            if (ideaMessage) {

                ideaMessage.textContent =
                    "Analysis request sent to NEUROVERSE AI.";
            }

        } else {

            if (ideaMessage) {

                ideaMessage.textContent =
                    "Chat input was not found.";
            }
        }
    }
}

// =========================================================
// 27. SCROLL TO LATEST MESSAGE
// =========================================================

function scrollToBottom() {

    if (!chatContainer) return;

    requestAnimationFrame(() => {

        chatContainer.scrollTo({

            top: chatContainer.scrollHeight,

            behavior: "smooth"
        });
    });
}

// =========================================================
// 28. NAVIGATION ACTIVE STATE
// =========================================================

function setupNavigation() {

    const links = document.querySelectorAll(
        '.nav-links a[href^="#"]'
    );

    links.forEach(link => {

        link.addEventListener("click", () => {

            links.forEach(item => {

                item.style.color = "";
            });

            link.style.color = "#c084fc";
        });
    });
}

// =========================================================
// 29. STARTUP
// =========================================================

console.log(
    "%c NEUROVERSE AI ",
    "background:#17152f;color:#a99aff;padding:8px;border-radius:6px;font-weight:bold;"
);

console.log(
    "Your universe is ready to explore."
);
