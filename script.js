/* =====================================================
   NEUROVERSE AI — FUTURISTIC AI CHAT ENGINE
   Frontend JavaScript
===================================================== */

"use strict";

// =====================================================
// CONFIGURATION
// =====================================================

const CONFIG = {
    apiUrl: "/api/chat",
    maxMessageLength: 2000,
    maxHistory: 20
};

let chatHistory = [];
let isGenerating = false;

// =====================================================
// DOM ELEMENTS
// =====================================================

const findElement = (...selectors) => {
    for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element) return element;
    }
    return null;
};

const chatInput = findElement(
    "#messageInput",
    "#chatInput",
    "#userInput",
    "#promptInput",
    "#message-input",
    "textarea"
);

const chatForm = findElement(
    "#chatForm",
    "#chat-form",
    "#messageForm",
    "form"
);

const sendButton = findElement(
    "#sendBtn",
    "#sendButton",
    "#send-btn",
    "#send-button",
    "[data-send]"
);

const chatContainer = findElement(
    "#chatMessages",
    "#messages",
    "#chatContainer",
    "#chat-container",
    ".chat-messages",
    ".messages-container",
    ".chat-messages-container"
);

const welcomeScreen = findElement(
    "#welcomeScreen",
    ".welcome-screen",
    ".welcome"
);

const typingIndicator = findElement(
    "#typingIndicator",
    "#typing-indicator",
    ".typing-indicator"
);

// =====================================================
// INITIALIZATION
// =====================================================

document.addEventListener("DOMContentLoaded", initializeApp);

function initializeApp() {
    console.log("🚀 NEUROVERSE AI initialized");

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

    // Welcome message is handled by the existing HTML.
}

// =====================================================
// CHAT SETUP
// =====================================================

function setupChat() {
    if (chatForm) {
        chatForm.addEventListener("submit", function (event) {
            event.preventDefault();
            sendMessage();
        });
    }

    if (chatInput) {
        chatInput.addEventListener("keydown", function (event) {
            if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.isComposing
            ) {
                event.preventDefault();
                sendMessage();
            }
        });

        chatInput.addEventListener("input", updateSendButton);
    }

    if (sendButton && !chatForm) {
        sendButton.addEventListener("click", sendMessage);
    }

    updateSendButton();
}

function updateSendButton() {
    if (!sendButton || !chatInput) return;

    const hasText = chatInput.value.trim().length > 0;

    sendButton.disabled = !hasText || isGenerating;
    sendButton.style.opacity = hasText ? "1" : "0.65";
}

// =====================================================
// SEND MESSAGE
// =====================================================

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

    // Save current input and clear the field.
    chatInput.value = "";
    autoResizeTextarea();
    updateSendButton();

    hideWelcomeScreen();

    // Display user's message.
    addMessage("user", message);

    const previousHistory = chatHistory.slice(-CONFIG.maxHistory);

    chatHistory.push({
        role: "user",
        content: message
    });

    setGenerating(true);

    const typingBubble = showTypingIndicator();

    try {
        const response = await fetch(CONFIG.apiUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: message,
                history: previousHistory
            })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.error ||
                data.message ||
                `Server error (${response.status})`
            );
        }

        const answer =
            data.reply ||
            data.response ||
            data.message ||
            data.text;

        if (typeof answer !== "string" || !answer.trim()) {
            throw new Error("The AI returned an empty response.");
        }

        removeTypingIndicator(typingBubble);

        addMessage("assistant", answer);

        chatHistory.push({
            role: "assistant",
            content: answer
        });

        // Keep only the latest conversation turns.
        chatHistory = chatHistory.slice(-CONFIG.maxHistory);

    } catch (error) {
        removeTypingIndicator(typingBubble);

        console.error("NEUROVERSE AI error:", error);

        addMessage(
            "assistant",
            getFriendlyError(error)
        );

        showToast("AI connection failed.", "error");

    } finally {
        setGenerating(false);

        if (chatInput) {
            chatInput.focus();
        }
    }
}

// =====================================================
// FRIENDLY ERROR MESSAGES
// =====================================================

function getFriendlyError(error) {
    const message = String(error.message || "").toLowerCase();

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
            "3. Is your internet connection working?",
            "",
            "Check the VS Code terminal for server errors."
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
            "Check your API quota and try again later."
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
        error.message || "Unknown error",
        "",
        "Check your server terminal and try again."
    ].join("\n");
}

// =====================================================
// CREATE CHAT MESSAGE
// =====================================================

function addMessage(role, content) {
    if (!chatContainer) {
        console.error(
            "Chat container not found. Check your HTML element IDs."
        );

        showToast(
            "Chat container not found. Check index.html.",
            "error"
        );

        return null;
    }

    const wrapper = document.createElement("div");

    wrapper.className =
        role === "user"
            ? "message user-message"
            : "message assistant-message";

    wrapper.dataset.role = role;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "U" : "✦";

    const contentWrapper = document.createElement("div");
    contentWrapper.className = "message-content";

    const label = document.createElement("div");
    label.className = "message-label";
    label.textContent =
        role === "user" ? "YOU" : "NEUROVERSE AI";

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    // Use textContent instead of innerHTML for safety.
    bubble.textContent = content;

    const actions = document.createElement("div");
    actions.className = "message-actions";

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "message-copy-btn";
    copyButton.textContent = "Copy";
    copyButton.setAttribute("aria-label", "Copy message");

    copyButton.addEventListener("click", async () => {
        try {
            await copyText(content);
            copyButton.textContent = "Copied!";
            showToast("Message copied!", "success");

            setTimeout(() => {
                copyButton.textContent = "Copy";
            }, 1500);
        } catch (error) {
            showToast("Unable to copy message.", "error");
        }
    });

    actions.appendChild(copyButton);

    contentWrapper.appendChild(label);
    contentWrapper.appendChild(bubble);
    contentWrapper.appendChild(actions);

    wrapper.appendChild(avatar);
    wrapper.appendChild(contentWrapper);

    chatContainer.appendChild(wrapper);

    scrollToBottom();

    return wrapper;
}

// =====================================================
// TYPING INDICATOR
// =====================================================

function showTypingIndicator() {
    if (typingIndicator) {
        typingIndicator.hidden = false;
        typingIndicator.style.display = "flex";

        scrollToBottom();

        return typingIndicator;
    }

    if (!chatContainer) return null;

    const indicator = document.createElement("div");

    indicator.className =
        "message assistant-message typing-indicator";

    indicator.innerHTML = `
        <div class="message-avatar">✦</div>
        <div class="message-content">
            <div class="message-label">NEUROVERSE AI</div>
            <div class="message-bubble typing-bubble"
                 aria-label="AI is thinking">
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
            </div>
        </div>
    `;

    chatContainer.appendChild(indicator);

    scrollToBottom();

    return indicator;
}

function removeTypingIndicator(indicator) {
    if (!indicator) return;

    if (indicator === typingIndicator) {
        indicator.hidden = true;
        indicator.style.display = "none";
        return;
    }

    indicator.remove();
}

// =====================================================
// GENERATING STATE
// =====================================================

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

// =====================================================
// WELCOME SCREEN
// =====================================================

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

// =====================================================
// QUICK PROMPTS
// =====================================================

function setupQuickPrompts() {
    const promptButtons = document.querySelectorAll(
        "[data-prompt], " +
        ".suggestion-card, " +
        ".quick-prompt, " +
        ".prompt-card, " +
        ".suggestion-btn"
    );

    promptButtons.forEach(button => {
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

// =====================================================
// NEW CHAT
// =====================================================

function setupNewChat() {
    const newChatButtons = document.querySelectorAll(
        "#newChat, " +
        "#new-chat, " +
        "#newChatBtn, " +
        ".new-chat-btn, " +
        "[data-new-chat]"
    );

    newChatButtons.forEach(button => {
        button.addEventListener("click", startNewChat);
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

    chatHistory = [];

    if (chatContainer) {
        chatContainer.replaceChildren();
    }

    if (chatInput) {
        chatInput.value = "";
        autoResizeTextarea();
        chatInput.focus();
    }

    const welcome = findElement(
        "#welcomeScreen",
        ".welcome-screen",
        ".welcome"
    );

    if (welcome) {
        welcome.style.display = "";
        welcome.style.opacity = "1";
        welcome.style.transform = "";
        welcome.classList.remove("hidden");
    }

    updateSendButton();

    showToast("New conversation started.", "success");
}

// =====================================================
// COPY BUTTONS
// =====================================================

function setupCopyButtons() {
    document.addEventListener("click", async event => {
        const button = event.target.closest(
            "[data-copy], .copy-btn, #copyResponse"
        );

        if (!button) return;

        const targetSelector = button.dataset.copy;

        let textToCopy = "";

        if (targetSelector) {
            const target = document.querySelector(targetSelector);

            if (target) {
                textToCopy = target.innerText;
            }
        } else {
            const message = button.closest(".message");

            if (message) {
                const bubble = message.querySelector(
                    ".message-bubble"
                );

                textToCopy = bubble
                    ? bubble.innerText
                    : message.innerText;
            }
        }

        if (!textToCopy) return;

        try {
            await copyText(textToCopy);
            showToast("Copied to clipboard!", "success");
        } catch (error) {
            showToast("Copy failed.", "error");
        }
    });
}

async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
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
        throw new Error("Copy operation failed");
    }
}

// =====================================================
// KEYBOARD SHORTCUTS
// =====================================================

function setupKeyboardShortcuts() {
    document.addEventListener("keydown", event => {
        // Ctrl + Shift + O: Start a new conversation.
        if (
            event.ctrlKey &&
            event.shiftKey &&
            event.key.toLowerCase() === "o"
        ) {
            event.preventDefault();
            startNewChat();
        }

        // Escape: Return focus to the message box.
        if (event.key === "Escape" && chatInput) {
            chatInput.focus();
        }
    });
}

// =====================================================
// TEXTAREA AUTO RESIZE
// =====================================================

function setupTextarea() {
    if (!chatInput) return;

    chatInput.style.overflowY = "auto";

    chatInput.addEventListener("input", autoResizeTextarea);
}

function autoResizeTextarea() {
    if (!chatInput) return;

    chatInput.style.height = "auto";

    chatInput.style.height =
        Math.min(chatInput.scrollHeight, 180) + "px";
}

// =====================================================
// TOAST NOTIFICATIONS
// =====================================================

function showToast(message, type = "info") {
    let toast = document.querySelector("#neuroverseToast");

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

// =====================================================
// THEME CONTROLS
// =====================================================

function setupThemeControls() {
    const themeButtons = document.querySelectorAll(
        "[data-theme-toggle], #themeToggle, .theme-toggle"
    );

    themeButtons.forEach(button => {
        button.addEventListener("click", () => {
            document.body.classList.toggle("light-theme");

            const lightMode =
                document.body.classList.contains("light-theme");

            try {
                localStorage.setItem(
                    "neuroverse-theme",
                    lightMode ? "light" : "dark"
                );
            } catch (error) {
                // Theme still works for the current session.
            }
        });
    });

    try {
        const savedTheme = localStorage.getItem(
            "neuroverse-theme"
        );

        if (savedTheme === "light") {
            document.body.classList.add("light-theme");
        }
    } catch (error) {
        // Ignore unavailable local storage.
    }
}

// =====================================================
// CLOCK
// =====================================================

function setupClock() {
    const clockElements = document.querySelectorAll(
        "#liveClock, #clock, [data-live-clock]"
    );

    if (!clockElements.length) return;

    function updateClock() {
        const now = new Date();

        const time = now.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false
        });

        clockElements.forEach(element => {
            element.textContent = time;
        });
    }

    updateClock();

    setInterval(updateClock, 1000);
}

// =====================================================
// FUTURISTIC UI ANIMATIONS
// =====================================================

function setupAnimations() {
    // Reveal elements as they enter the viewport.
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

    // Optional subtle pointer glow.
    const glowElements = document.querySelectorAll(
        ".glass-card, .feature-card, .suggestion-card"
    );

    glowElements.forEach(element => {
        element.addEventListener("pointermove", event => {
            const rect = element.getBoundingClientRect();

            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;

            element.style.setProperty("--mouse-x", `${x}px`);
            element.style.setProperty("--mouse-y", `${y}px`);
        });
    });
}

// =====================================================
// SERVER CONNECTION CHECK
// =====================================================

async function setupConnectionCheck() {
    const statusElements = document.querySelectorAll(
        "#connectionStatus, " +
        "#serverStatus, " +
        "[data-connection-status]"
    );

    if (!statusElements.length) return;

    function updateStatus(connected) {
        statusElements.forEach(element => {
            element.textContent = connected
                ? "SYSTEM ONLINE"
                : "SYSTEM OFFLINE";

            element.classList.toggle("online", connected);
            element.classList.toggle("offline", !connected);

            element.setAttribute(
                "aria-label",
                connected ? "Server online" : "Server offline"
            );
        });
    }

    async function checkServer() {
        try {
            const response = await fetch("/api/health", {
                method: "GET",
                cache: "no-store"
            });

            updateStatus(response.ok);
        } catch (error) {
            updateStatus(false);
        }
    }

    await checkServer();

    setInterval(checkServer, 30000);
}

// =====================================================
// SCROLL TO LATEST MESSAGE
// =====================================================

function scrollToBottom() {
    if (!chatContainer) return;

    requestAnimationFrame(() => {
        chatContainer.scrollTo({
            top: chatContainer.scrollHeight,
            behavior: "smooth"
        });
    });
}

// =====================================================
// DEBUG INFORMATION
// =====================================================

console.log(
    "%c NEUROVERSE AI ",
    "background:#17152f;color:#a99aff;padding:8px;border-radius:6px;font-weight:bold;"
);

console.log("Chat engine loaded successfully.");
console.log("API endpoint:", CONFIG.apiUrl);