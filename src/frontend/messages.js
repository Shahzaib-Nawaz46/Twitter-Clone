// Messages page functionality

let conversations = [];
let currentConversation = null;
let messages = [];
let lastMessageCount = 0;
let autoRefreshInterval = null;
let lastMessagesLength = 0;

// Lightweight fetch helper with timeout and one retry
async function apiFetch(url, options = {}, timeoutMs = 8000) {
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const controller = new AbortController();
            const id = setTimeout(() => controller.abort(), timeoutMs);
            const res = await fetch(url, { ...options, signal: controller.signal });
            clearTimeout(id);
            return res;
        } catch (e) {
            if (attempt === 1) throw e;
            await new Promise(r => setTimeout(r, 400));
        }
    }
}

// Check URL for conversation parameter
const urlParams = new URLSearchParams(window.location.search);
const conversationParam = urlParams.get('conversation');

// Format time ago
function getTimeAgo(date) {
    const now = new Date();
    const msgDate = new Date(date);
    const diffInSeconds = Math.floor((now - msgDate) / 1000);

    if (diffInSeconds < 60) return `${diffInSeconds}s`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d`;
    return `${Math.floor(diffInSeconds / 604800)}w`;
}

// Load conversations
async function loadConversations(showNotifications = false) {
    try {
        const res = await apiFetch("/messages/conversations", {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) {
            console.error("Failed to load conversations");
            return;
        }

        const data = await res.json();
        const oldConversations = conversations;
        conversations = data.conversations || [];
        
        // Check for new messages if showing notifications
        if (showNotifications && oldConversations.length > 0) {
            conversations.forEach(newConv => {
                const oldConv = oldConversations.find(c => c._id === newConv._id);
                if (oldConv && newConv.lastMessageAt && oldConv.lastMessageAt) {
                    const newTime = new Date(newConv.lastMessageAt).getTime();
                    const oldTime = new Date(oldConv.lastMessageAt).getTime();
                    if (newTime > oldTime && newConv.lastMessage && !newConv.lastMessage.read) {
                        // New unread message
                        if (!currentConversation || currentConversation._id !== newConv._id) {
                            showNewMessageNotification();
                        }
                    }
                }
            });
        }

        const container = document.getElementById("conversations-list");
        if (!container) return;

        if (conversations.length === 0) {
            container.innerHTML = `
                <div class="p-4 text-center text-sm text-muted dark:text-slate-400">
                    <p>No conversations yet</p>
                </div>
            `;
            return;
        }

        container.innerHTML = conversations.map(conv => {
            const isActive = currentConversation && conv._id === currentConversation._id;
            const lastMsgTime = conv.lastMessageAt ? getTimeAgo(conv.lastMessageAt) : '';
            const activeClass = isActive ? 'bg-x-blue/10 border-l-4 border-x-blue' : '';
            const hasUnread = conv.lastMessage && !conv.lastMessage.read;
            const unreadClass = hasUnread ? 'font-semibold' : '';
            
            return `
            <li class="conversation-item flex items-center gap-3 p-3 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition ${activeClass}" data-conversation-id="${conv._id}">
                <div class="relative">
                    <img src="${conv.otherUser.img || 'https://i.pravatar.cc/40'}" class="w-12 h-12 rounded-full object-cover border-2 border-slate-200 dark:border-slate-700"/>
                    ${hasUnread ? '<div class="absolute top-0 right-0 w-3 h-3 bg-x-blue rounded-full border-2 border-white dark:border-slate-800"></div>' : ''}
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between">
                        <div class="font-semibold text-sm truncate ${unreadClass}">${conv.otherUser.name}</div>
                        ${lastMsgTime ? `<span class="text-xs text-muted dark:text-slate-400">${lastMsgTime}</span>` : ''}
                    </div>
                    <div class="text-xs ${hasUnread ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-muted dark:text-slate-400'} truncate mt-0.5">${conv.lastMessage?.content?.substring(0, 40) || 'No messages yet'}${conv.lastMessage?.content?.length > 40 ? '...' : ''}</div>
                </div>
            </li>
        `;
        }).join("");

        // Attach click listeners
        document.querySelectorAll(".conversation-item").forEach(item => {
            item.addEventListener("click", async () => {
                const convId = item.getAttribute("data-conversation-id");
                await loadConversation(convId);
                // Reload conversations to update active state
                await loadConversations();
            });
        });

        // Load conversation from URL parameter or first conversation
        if (conversationParam) {
            const conv = conversations.find(c => c._id === conversationParam);
            if (conv) {
                await loadConversation(conversationParam);
            }
        } else if (conversations.length > 0 && !currentConversation) {
            await loadConversation(conversations[0]._id);
        }
    } catch (err) {
        console.error("Error loading conversations:", err);
    }
}

// Load conversation
async function loadConversation(conversationId) {
    try {
        currentConversation = conversations.find(c => c._id === conversationId);
        
        const res = await apiFetch(`/messages/conversation/${conversationId}/messages`, {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) {
            console.error("Failed to load messages");
            return;
        }

        const data = await res.json();
        const newMessages = data.messages || [];
        
        // Check if new messages arrived
        if (newMessages.length > lastMessagesLength && lastMessagesLength > 0) {
            // Show notification for new message
            showNewMessageNotification();
        }
        
        messages = newMessages;
        lastMessagesLength = messages.length;

        // Update UI
        updateConversationUI();
        updateMessagesUI();

        // Mark messages as read
        await apiFetch(`/messages/conversation/${conversationId}/read`, {
            method: "POST",
            credentials: "include"
        });
    } catch (err) {
        console.error("Error loading conversation:", err);
    }
}

// Update conversation UI
function updateConversationUI() {
    if (!currentConversation) return;

    const header = document.getElementById("conversation-header");
    const inputContainer = document.getElementById("message-input-container");
    
    if (header) {
        header.innerHTML = `
            <img src="${currentConversation.otherUser.img || 'https://i.pravatar.cc/40'}" class="w-12 h-12 rounded-full object-cover cursor-pointer hover:opacity-80 transition" onclick="window.location.href='user.html?username=${currentConversation.otherUser.username.replace('@', '')}'"/>
            <div class="flex-1">
                <div class="font-semibold cursor-pointer hover:underline" onclick="window.location.href='user.html?username=${currentConversation.otherUser.username.replace('@', '')}'">${currentConversation.otherUser.name}</div>
                <div class="text-sm text-muted dark:text-slate-400">${currentConversation.otherUser.username}</div>
            </div>
            <button class="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 text-muted">
                <i class="fa-solid fa-ellipsis"></i>
            </button>
        `;
    }
    
    if (inputContainer) {
        inputContainer.classList.remove("hidden");
    }
}

// Update messages UI
function updateMessagesUI() {
    const container = document.getElementById("messages-list");
    if (!container) return;

    if (messages.length === 0) {
        container.innerHTML = `
            <div class="text-center text-muted dark:text-slate-400 py-12">
                <i class="fa-regular fa-comment-dots text-3xl mb-2 opacity-50"></i>
                <p class="font-medium">No messages yet</p>
                <p class="text-sm mt-1">Start the conversation!</p>
            </div>
        `;
        return;
    }

    let lastDate = null;
    container.innerHTML = messages.map((msg, index) => {
        const msgDate = new Date(msg.createdAt);
        const msgDateStr = msgDate.toLocaleDateString();
        const showDate = lastDate !== msgDateStr;
        if (showDate) {
            lastDate = msgDateStr;
        }

        const timeStr = msgDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const messageClass = msg.isMine 
            ? 'bg-x-blue text-white rounded-2xl rounded-br-none shadow-md' 
            : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl rounded-bl-none shadow-sm border border-slate-200 dark:border-slate-700';

        return `
            ${showDate ? `
            <div class="flex justify-center my-4">
                <span class="text-xs text-muted dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">${msgDateStr}</span>
            </div>
            ` : ''}
            <div class="flex ${msg.isMine ? 'justify-end' : 'justify-start'} mb-2 group">
                <div class="flex items-end gap-2 max-w-[75%]">
                    ${!msg.isMine ? `<img src="${currentConversation.otherUser.img || 'https://i.pravatar.cc/32'}" class="w-6 h-6 rounded-full opacity-0 group-hover:opacity-100 transition" />` : ''}
                    <div class="${messageClass} p-3">
                        <p class="whitespace-pre-wrap break-words">${msg.content}</p>
                        ${msg.image ? `<img src="${msg.image}" class="mt-2 rounded-lg max-w-full" />` : ''}
                        <div class="flex items-center gap-1 mt-1.5 text-xs ${msg.isMine ? 'opacity-80 justify-end' : 'text-muted dark:text-slate-400'}">
                            <span>${timeStr}</span>
                            ${msg.isMine && msg.read ? '<i class="fa-solid fa-check-double text-blue-300"></i>' : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join("");

    // Scroll to bottom
    setTimeout(() => {
        container.scrollTop = container.scrollHeight;
    }, 100);
}

// Send message
async function sendMessage() {
    if (!currentConversation) {
        alert("Please select a conversation first");
        return;
    }

    const input = document.getElementById("message-input");
    if (!input) return;

    const content = input.value.trim();
    if (!content) {
        alert("Please type a message");
        return;
    }

    try {
        const res = await apiFetch(`/messages/conversation/${currentConversation._id}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ content })
        });

        if (!res.ok) {
            const error = await res.json();
            alert(error.message || "Failed to send message");
            return;
        }

        const data = await res.json();
        
        // Clear input
        input.value = "";

        // Clear input and resize
        input.value = "";
        input.style.height = "auto";

        // Reload messages
        await loadConversation(currentConversation._id);
        await loadConversations();
        
        // Focus back on input
        input.focus();
    } catch (err) {
        console.error("Error sending message:", err);
        alert("Failed to send message");
    }
}

// Search conversations
function searchConversations(query) {
    const items = document.querySelectorAll(".conversation-item");
    items.forEach(item => {
        const text = item.textContent.toLowerCase();
        if (text.includes(query.toLowerCase())) {
            item.style.display = "";
        } else {
            item.style.display = "none";
        }
    });
}

// Auto-refresh messages and conversations
async function startAutoRefresh() {
    // Stop any existing interval
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }

    // Refresh every 3 seconds
    autoRefreshInterval = setInterval(async () => {
        // Reload conversations list (with notifications)
        await loadConversations(true);
        
        // Reload current conversation messages if one is open
        if (currentConversation && currentConversation._id) {
            await loadConversation(currentConversation._id);
        }
        
        // Update unread count badge
        await updateUnreadCount();
    }, 3000);
}

// Stop auto-refresh
function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

// Show new message notification
function showNewMessageNotification() {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'fixed top-20 right-4 bg-x-blue text-white px-4 py-3 rounded-lg shadow-lg z-50 flex items-center gap-2 animate-slide-in';
    notification.innerHTML = `
        <i class="fa-solid fa-envelope"></i>
        <span>New message received!</span>
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slide-out 0.3s ease-out';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// Update unread message count badge
async function updateUnreadCount() {
    try {
        const res = await apiFetch("/messages/unread-count", {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) return;

        const data = await res.json();
        const count = data.count || 0;

        // Update badge in sidebar (messages link)
        const messagesLink = document.querySelector('a[href="messages.html"]');
        if (messagesLink) {
            let badge = messagesLink.querySelector('.message-badge');
            if (count > 0) {
                if (!badge) {
                    badge = document.createElement('span');
                    badge.className = 'message-badge bg-red-500 text-white text-xs rounded-full px-2 py-0.5 ml-auto';
                    messagesLink.appendChild(badge);
                }
                badge.textContent = count > 99 ? '99+' : count;
            } else if (badge) {
                badge.remove();
            }
        }
    } catch (err) {
        console.error("Error updating unread count:", err);
    }
}

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
    await loadConversations();
    await updateUnreadCount();
    
    // Start auto-refresh
    startAutoRefresh();

    // Send message button
    const sendBtn = document.getElementById("send-message-btn");
    if (sendBtn) {
        sendBtn.addEventListener("click", sendMessage);
    }

    // Message input auto-resize and Enter key
    const messageInput = document.getElementById("message-input");
    if (messageInput) {
        // Auto-resize textarea
        messageInput.addEventListener("input", (e) => {
            e.target.style.height = "auto";
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
        });

        // Enter to send, Shift+Enter for new line
        messageInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });
    }

    // Search conversations
    const searchInput = document.getElementById("search-dms");
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            searchConversations(e.target.value.trim());
        });
    }
    
    // Stop auto-refresh when page is hidden
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopAutoRefresh();
        } else {
            startAutoRefresh();
        }
    });
});

