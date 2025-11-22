// Notifications page functionality

let notifications = [];

// Format time ago
function getTimeAgo(date) {
    const now = new Date();
    const notifDate = new Date(date);
    const diffInSeconds = Math.floor((now - notifDate) / 1000);

    if (diffInSeconds < 60) return `${diffInSeconds}s`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d`;
    return `${Math.floor(diffInSeconds / 604800)}w`;
}

// Get notification icon and text
function getNotificationInfo(type) {
    switch (type) {
        case 'like':
            return { icon: 'fa-regular fa-heart', color: 'text-red-500' };
        case 'comment':
            return { icon: 'fa-regular fa-comment', color: 'text-x-blue' };
        case 'retweet':
            return { icon: 'fa-solid fa-retweet', color: 'text-green-500' };
        case 'follow':
            return { icon: 'fa-solid fa-user-plus', color: 'text-x-blue' };
        default:
            return { icon: 'fa-regular fa-bell', color: 'text-x-blue' };
    }
}

// Get notification message
function getNotificationMessage(notif) {
    const name = notif.from.name;
    const username = notif.from.username;

    switch (notif.type) {
        case 'like':
            return `<span class="font-semibold cursor-pointer hover:underline" onclick="window.location.href='user.html?username=${username.replace('@', '')}'">${name}</span> liked your post`;
        case 'comment':
            return `<span class="font-semibold cursor-pointer hover:underline" onclick="window.location.href='user.html?username=${username.replace('@', '')}'">${name}</span> commented: "${notif.comment?.substring(0, 50)}${notif.comment?.length > 50 ? '...' : ''}"`;
        case 'retweet':
            return `<span class="font-semibold cursor-pointer hover:underline" onclick="window.location.href='user.html?username=${username.replace('@', '')}'">${name}</span> retweeted your post`;
        case 'follow':
            return `<span class="font-semibold cursor-pointer hover:underline" onclick="window.location.href='user.html?username=${username.replace('@', '')}'">${name}</span> started following you`;
        default:
            return `${name} ${notif.type}`;
    }
}

// Create notification HTML
function createNotificationHTML(notif) {
    const timeAgo = getTimeAgo(notif.createdAt);
    const info = getNotificationInfo(notif.type);
    const message = getNotificationMessage(notif);
    const unreadClass = !notif.read ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800' : '';

    const postPreview = notif.post ? `
        <div class="mt-2 p-2 bg-slate-50 dark:bg-slate-700 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-600" onclick="window.location.href='home.html'">
            <p class="text-sm text-slate-600 dark:text-slate-300">${notif.post.content ? (notif.post.content.substring(0, 100) + (notif.post.content.length > 100 ? '...' : '')) : 'View post'}</p>
        </div>
    ` : '';
    
    return `
        <article class="notification-item bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 ${unreadClass}" data-notification-id="${notif._id}">
            <div class="flex gap-3 items-start">
                <img src="${notif.from.img || 'https://i.pravatar.cc/48'}" class="w-12 h-12 rounded-full cursor-pointer" onclick="window.location.href='user.html?username=${notif.from.username.replace('@', '')}'" />
                <div class="flex-1">
                    <div class="flex items-start gap-2">
                        <i class="${info.icon} ${info.color} mt-1"></i>
                        <div class="flex-1">
                            <p class="text-slate-800 dark:text-slate-100">${message}</p>
                            ${postPreview}
                            <div class="text-xs text-muted dark:text-slate-400 mt-2">${timeAgo}</div>
                        </div>
                    </div>
                </div>
            </div>
        </article>
    `;
}

// Load notifications
async function loadNotifications() {
    try {
        const res = await fetch("http://localhost:3000/notifications", {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) {
            console.error("Failed to load notifications");
            return;
        }

        const data = await res.json();
        notifications = data.notifications || [];

        const container = document.getElementById("notifications-container");
        if (!container) return;

        if (notifications.length === 0) {
            container.innerHTML = `
                <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
                    <p class="text-muted dark:text-slate-400">No notifications yet</p>
                </div>
            `;
            return;
        }

        container.innerHTML = notifications.map(notif => createNotificationHTML(notif)).join("");

        // Attach click listeners to mark as read
        document.querySelectorAll(".notification-item").forEach(item => {
            item.addEventListener("click", async (e) => {
                // Don't mark as read if clicking on links
                if (e.target.closest('a') || e.target.closest('span[onclick]') || e.target.closest('img[onclick]')) {
                    return;
                }
                
                const notifId = item.getAttribute("data-notification-id");
                await markAsRead(notifId);
            });
        });
    } catch (err) {
        console.error("Error loading notifications:", err);
    }
}

// Mark notification as read
async function markAsRead(notifId) {
    try {
        const res = await fetch(`http://localhost:3000/notifications/${notifId}/read`, {
            method: "POST",
            credentials: "include"
        });

        if (res.ok) {
            const item = document.querySelector(`[data-notification-id="${notifId}"]`);
            if (item) {
                item.classList.remove('bg-blue-50', 'dark:bg-blue-900/20', 'border-blue-200', 'dark:border-blue-800');
            }
        }
    } catch (err) {
        console.error("Error marking notification as read:", err);
    }
}

// Mark all as read
async function markAllAsRead() {
    try {
        const res = await fetch("http://localhost:3000/notifications/read-all", {
            method: "POST",
            credentials: "include"
        });

        if (res.ok) {
            await loadNotifications();
        }
    } catch (err) {
        console.error("Error marking all as read:", err);
    }
}

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
    await loadNotifications();

    const markAllReadBtn = document.getElementById("mark-all-read");
    if (markAllReadBtn) {
        markAllReadBtn.addEventListener("click", markAllAsRead);
    }
});

