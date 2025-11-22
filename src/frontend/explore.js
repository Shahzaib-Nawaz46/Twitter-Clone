// Explore page functionality

let posts = [];
let suggestedUsers = [];

// Format time ago
function getTimeAgo(date) {
    const now = new Date();
    const postDate = new Date(date);
    const diffInSeconds = Math.floor((now - postDate) / 1000);

    if (diffInSeconds < 60) return `${diffInSeconds}s`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d`;
    return `${Math.floor(diffInSeconds / 604800)}w`;
}

// Create post HTML (same as home.js)
function createPostHTML(post) {
    const timeAgo = getTimeAgo(post.createdAt);
    const likeIcon = post.isLiked ? "fa-solid" : "fa-regular";
    const retweetIcon = post.isRetweeted ? "fa-solid" : "fa-regular";
    const retweetClass = post.isRetweeted ? "text-green-500" : "";
    const likeClass = post.isLiked ? "text-red-500" : "";

    return `
        <article class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 mb-6" data-post-id="${post._id}">
            <div class="flex gap-3">
                <img src="${post.author.img || 'https://i.pravatar.cc/48'}" class="rounded-full w-12 h-12 cursor-pointer" onclick="window.location.href='user.html?username=${post.author.username.replace('@', '')}'" />
                <div class="flex-1">
                    <div class="flex items-center gap-2">
                        <span class="font-semibold cursor-pointer hover:underline" onclick="window.location.href='user.html?username=${post.author.username.replace('@', '')}'">${post.author.name}</span>
                        <span class="text-sm text-muted dark:text-slate-400">${post.author.username} · ${timeAgo}</span>
                    </div>

                    <p class="mt-2 text-slate-800 dark:text-slate-100 whitespace-pre-wrap">${post.content}</p>

                    ${post.image ? `
                    <div class="mt-3 rounded-xl overflow-hidden border border-slate-100 dark:border-slate-700 max-h-[520px]">
                        <img src="${post.image}" alt="post image" class="w-full object-cover max-h-96"/>
                    </div>
                    ` : ''}

                    <!-- actions -->
                    <div class="mt-3 flex items-center justify-between text-sm text-muted dark:text-slate-400">
                        <div class="flex items-center gap-4">
                            <button class="comment-btn flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 p-2 rounded-full" data-post-id="${post._id}">
                                <i class="fa-regular fa-comment"></i> <span class="comment-count">${post.comments}</span>
                            </button>
                            <button class="retweet-btn flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 p-2 rounded-full ${retweetClass}" data-post-id="${post._id}">
                                <i class="${retweetIcon} fa-retweet"></i> <span class="retweet-count">${post.retweets}</span>
                            </button>
                            <button class="like-btn flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 p-2 rounded-full ${likeClass}" data-post-id="${post._id}">
                                <i class="${likeIcon} fa-heart"></i> <span class="like-count">${post.likes}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </article>
    `;
}

// Load explore posts
async function loadExplorePosts() {
    try {
        const res = await fetch("http://localhost:3000/explore/posts", {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) {
            console.error("Failed to load posts");
            return;
        }

        const data = await res.json();
        posts = data.posts || [];

        const container = document.getElementById("explore-posts-container");
        if (!container) return;

        if (posts.length === 0) {
            container.innerHTML = `
                <div class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
                    <p class="text-muted dark:text-slate-400">No posts yet. Be the first to post!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = posts.map(post => createPostHTML(post)).join("");
        attachPostEventListeners();
    } catch (err) {
        console.error("Error loading posts:", err);
    }
}

// Load suggested users
async function loadSuggestedUsers() {
    try {
        const res = await fetch("http://localhost:3000/explore/suggestions", {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) return;

        const data = await res.json();
        suggestedUsers = data.users || [];

        const container = document.getElementById("suggested-users-list");
        if (!container) return;

        if (suggestedUsers.length === 0) {
            container.innerHTML = '<p class="text-sm text-muted dark:text-slate-400">No suggestions available</p>';
            return;
        }

        container.innerHTML = suggestedUsers.map(user => `
            <div class="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700">
                <img src="${user.img || 'https://i.pravatar.cc/48'}" class="w-10 h-10 rounded-full cursor-pointer" onclick="window.location.href='user.html?username=${user.username.replace('@', '')}'" />
                <div class="flex-1">
                    <div class="font-semibold cursor-pointer hover:underline" onclick="window.location.href='user.html?username=${user.username.replace('@', '')}'">${user.name}</div>
                    <div class="text-sm text-muted dark:text-slate-400">${user.username} · ${user.followersCount} followers</div>
                </div>
                <button class="follow-btn bg-x-blue text-white px-4 py-1.5 rounded-full font-semibold hover:brightness-95 text-sm" data-username="${user.username}">Follow</button>
            </div>
        `).join("");

        // Attach follow button listeners
        document.querySelectorAll(".follow-btn").forEach(btn => {
            btn.addEventListener("click", async (e) => {
                const username = btn.getAttribute("data-username");
                await followUser(username);
            });
        });
    } catch (err) {
        console.error("Error loading suggested users:", err);
    }
}

// Follow user
async function followUser(username) {
    try {
        const res = await fetch("http://localhost:3000/profilechange/follow", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ targetUsername: username })
        });

        if (res.ok) {
            await loadSuggestedUsers();
        }
    } catch (err) {
        console.error("Error following user:", err);
    }
}

// Search posts
async function searchPosts(query) {
    if (!query || query.trim() === "") {
        await loadExplorePosts();
        return;
    }

    try {
        const res = await fetch(`http://localhost:3000/explore/search?q=${encodeURIComponent(query)}`, {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) return;

        const data = await res.json();
        posts = data.posts || [];

        const container = document.getElementById("explore-posts-container");
        if (!container) return;

        container.innerHTML = posts.map(post => createPostHTML(post)).join("");
        attachPostEventListeners();
    } catch (err) {
        console.error("Error searching posts:", err);
    }
}

// Attach event listeners to posts
function attachPostEventListeners() {
    document.querySelectorAll(".like-btn").forEach(btn => {
        btn.addEventListener("click", async (e) => {
            const postId = btn.getAttribute("data-post-id");
            await toggleLike(postId);
        });
    });

    document.querySelectorAll(".retweet-btn").forEach(btn => {
        btn.addEventListener("click", async (e) => {
            const postId = btn.getAttribute("data-post-id");
            await toggleRetweet(postId);
        });
    });
}

// Toggle like
async function toggleLike(postId) {
    try {
        const res = await fetch(`http://localhost:3000/home/posts/${postId}/like`, {
            method: "POST",
            credentials: "include"
        });

        if (!res.ok) return;

        const data = await res.json();
        const likeBtn = document.querySelector(`.like-btn[data-post-id="${postId}"]`);
        const likeCount = likeBtn?.querySelector(".like-count");
        const likeIcon = likeBtn?.querySelector("i");

        if (likeBtn && likeCount && likeIcon) {
            likeCount.textContent = data.likes;
            if (data.isLiked) {
                likeIcon.className = "fa-solid fa-heart";
                likeBtn.classList.add("text-red-500");
            } else {
                likeIcon.className = "fa-regular fa-heart";
                likeBtn.classList.remove("text-red-500");
            }
        }
    } catch (err) {
        console.error("Error liking post:", err);
    }
}

// Toggle retweet
async function toggleRetweet(postId) {
    try {
        const res = await fetch(`http://localhost:3000/home/posts/${postId}/retweet`, {
            method: "POST",
            credentials: "include"
        });

        if (!res.ok) return;

        const data = await res.json();
        const retweetBtn = document.querySelector(`.retweet-btn[data-post-id="${postId}"]`);
        const retweetCount = retweetBtn?.querySelector(".retweet-count");
        const retweetIcon = retweetBtn?.querySelector("i");

        if (retweetBtn && retweetCount && retweetIcon) {
            retweetCount.textContent = data.retweets;
            if (data.isRetweeted) {
                retweetIcon.className = "fa-solid fa-retweet";
                retweetBtn.classList.add("text-green-500");
            } else {
                retweetIcon.className = "fa-regular fa-retweet";
                retweetBtn.classList.remove("text-green-500");
            }
        }
    } catch (err) {
        console.error("Error retweeting post:", err);
    }
}

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
    await loadExplorePosts();
    await loadSuggestedUsers();

    // Search functionality
    const searchInput = document.getElementById("explore-search");
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener("input", (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                searchPosts(e.target.value.trim());
            }, 500);
        });

        searchInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") {
                clearTimeout(searchTimeout);
                searchPosts(e.target.value.trim());
            }
        });
    }
});

