// Home page functionality for posts, likes, comments, retweets

let currentUser = null;
let posts = [];

// Lightweight fetch helper with timeout and one retry
async function apiFetch(url, options = {}, timeoutMs = 8000) {
    const doFetch = () => fetch(url, options);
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

// Load current user profile
async function loadCurrentUser() {
    try {
        const res = await apiFetch("/profilechange/me", {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) return;

        const data = await res.json();
        currentUser = data;

        // Update sidebar and compose box
        const sidebarName = document.getElementById("sidebar-name");
        const sidebarUsername = document.getElementById("sidebar-username");
        const sidebarAvatar = document.getElementById("sidebar-avatar");
        const userAvatar = document.getElementById("user-avatar");

        if (sidebarName) sidebarName.textContent = data.name || "Your Name";
        if (sidebarUsername) sidebarUsername.textContent = data.username || "@username";
        if (sidebarAvatar) sidebarAvatar.src = data.img || "https://i.pravatar.cc/48";
        if (userAvatar) userAvatar.src = data.img || "https://i.pravatar.cc/40";
    } catch (err) {
        console.log(err);
    }
}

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

// Create post HTML
function createPostHTML(post) {
    const timeAgo = getTimeAgo(post.createdAt);
    const likeIcon = post.isLiked ? "fa-solid" : "fa-regular";
    const retweetIcon = post.isRetweeted ? "fa-solid" : "fa-regular";
    const retweetClass = post.isRetweeted ? "text-green-500" : "";
    const likeClass = post.isLiked ? "text-red-500" : "";

    return `
        <article class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 mb-6" data-post-id="${post._id}">
            <div class="flex gap-3">
                <img src="${post.author.img || 'https://i.pravatar.cc/48'}" class="rounded-full w-12 h-12 cursor-pointer" onclick="window.location.href='user.html?username=${(post.author.username || '').replace('@', '')}'" />
                <div class="flex-1">
                    <div class="flex items-center gap-2">
                        <span class="font-semibold cursor-pointer hover:underline" onclick="window.location.href='user.html?username=${(post.author.username || '').replace('@', '')}'">${post.author.name}</span>
                        <span class="text-sm text-muted dark:text-slate-400">${post.author.username} · ${timeAgo}</span>
                        <div class="ml-auto text-muted dark:text-slate-400"><i class="fa-solid fa-ellipsis"></i></div>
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

                        <div class="flex items-center gap-3">
                            <button class="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"><i class="fa-solid fa-share-nodes"></i></button>
                        </div>
                    </div>

                    <!-- Comments section -->
                    <div id="comments-${post._id}" class="mt-4 hidden">
                        <div class="border-t border-slate-200 dark:border-slate-700 pt-4">
                            <div class="flex gap-3 mb-4">
                                <img src="${currentUser?.img || 'https://i.pravatar.cc/40'}" class="rounded-full w-10 h-10" />
                                <div class="flex-1">
                                    <textarea class="comment-input w-full resize-none bg-transparent border border-slate-200 dark:border-slate-700 rounded-lg p-2 focus:outline-none" placeholder="Write a comment..." rows="2" data-post-id="${post._id}"></textarea>
                                    <button class="post-comment-btn mt-2 bg-x-blue text-white px-4 py-1.5 rounded-full font-semibold hover:brightness-95 text-sm" data-post-id="${post._id}">Comment</button>
                                </div>
                            </div>
                            <div class="comments-list" data-post-id="${post._id}">
                                <!-- Comments will be loaded here -->
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </article>
    `;
}

// Load all posts
async function loadPosts() {
    try {
        const res = await apiFetch("/home/posts", {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) {
            console.error("Failed to load posts");
            return;
        }

        const data = await res.json();
        posts = data.posts || [];

        const container = document.getElementById("posts-container");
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

        // Attach event listeners
        attachPostEventListeners();

        // Populate Today's News with compact items from posts
        renderNewsList(posts);
    } catch (err) {
        console.error("Error loading posts:", err);
    }
}

// Render Today's News list (compact view of latest posts)
function renderNewsList(allPosts) {
    const newsList = document.getElementById("news-list");
    if (!newsList) return;

    if (!allPosts || allPosts.length === 0) {
        newsList.innerHTML = '<li class="text-sm text-muted dark:text-slate-400">No news yet.</li>';
        return;
    }

    const items = allPosts.slice(0, 6).map(p => {
        const timeAgo = getTimeAgo(p.createdAt);
        const title = (p.content || '').split('\n')[0];
        const truncated = title.length > 70 ? title.slice(0, 67) + '…' : title;
        return `
            <li class="flex gap-3">
                <img src="${p.author.img || 'https://i.pravatar.cc/40'}" alt="avatar" class="w-10 h-10 rounded-md object-cover cursor-pointer" onclick="window.location.href='user.html?username=${(p.author.username || '').replace('@', '')}'"/>
                <div class="flex-1 cursor-pointer" onclick="window.location.href='user.html?username=${(p.author.username || '').replace('@', '')}'">
                    <div class="font-medium text-sm">${truncated || 'New post'}</div>
                    <div class="text-xs text-muted dark:text-slate-400 mt-1">${p.author.username} · ${timeAgo}</div>
                </div>
            </li>
        `;
    }).join("");

    newsList.innerHTML = items;
}

// Create a new post
async function createPost() {
    const contentInput = document.getElementById("post-content");
    if (!contentInput) return;

    const content = contentInput.value.trim();
    if (!content) {
        alert("Please write something to post!");
        return;
    }

    try {
        const res = await apiFetch("/home/posts", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({ content })
        });

        if (!res.ok) {
            const error = await res.json();
            alert(error.message || "Failed to create post");
            return;
        }

        const data = await res.json();
        
        // Clear input
        contentInput.value = "";

        // Reload posts
        await loadPosts();
    } catch (err) {
        console.error("Error creating post:", err);
        alert("Failed to create post");
    }
}

// Like/Unlike a post
async function toggleLike(postId) {
    try {
        const res = await apiFetch(`/home/posts/${postId}/like`, {
            method: "POST",
            credentials: "include"
        });

        if (!res.ok) {
            console.error("Failed to like post");
            return;
        }

        const data = await res.json();

        // Update UI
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

// Retweet/Unretweet a post
async function toggleRetweet(postId) {
    try {
        const res = await apiFetch(`/home/posts/${postId}/retweet`, {
            method: "POST",
            credentials: "include"
        });

        if (!res.ok) {
            console.error("Failed to retweet post");
            return;
        }

        const data = await res.json();

        // Update UI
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

        // Update is done in UI, no need to reload
    } catch (err) {
        console.error("Error retweeting post:", err);
    }
}

// Toggle comments section
function toggleComments(postId) {
    const commentsSection = document.getElementById(`comments-${postId}`);
    if (!commentsSection) return;

    if (commentsSection.classList.contains("hidden")) {
        commentsSection.classList.remove("hidden");
        loadComments(postId);
    } else {
        commentsSection.classList.add("hidden");
    }
}

// Load comments for a post
async function loadComments(postId) {
    try {
        const res = await apiFetch(`/home/posts/${postId}/comments`, {
            method: "GET",
            credentials: "include"
        });

        if (!res.ok) return;

        const data = await res.json();
        const commentsList = document.querySelector(`.comments-list[data-post-id="${postId}"]`);
        if (!commentsList) return;

        if (data.comments.length === 0) {
            commentsList.innerHTML = '<p class="text-sm text-muted dark:text-slate-400">No comments yet.</p>';
            return;
        }

        commentsList.innerHTML = data.comments.map(comment => {
            const timeAgo = getTimeAgo(comment.createdAt);
            return `
                <div class="flex gap-3 mb-4">
                    <img src="${comment.user.img || 'https://i.pravatar.cc/32'}" class="rounded-full w-8 h-8" />
                    <div class="flex-1">
                        <div class="flex items-center gap-2">
                            <span class="font-semibold text-sm">${comment.user.name}</span>
                            <span class="text-xs text-muted dark:text-slate-400">${comment.user.username} · ${timeAgo}</span>
                        </div>
                        <p class="mt-1 text-sm text-slate-800 dark:text-slate-100">${comment.content}</p>
                    </div>
                </div>
            `;
        }).join("");
    } catch (err) {
        console.error("Error loading comments:", err);
    }
}

// Add a comment
async function addComment(postId) {
    const commentInput = document.querySelector(`.comment-input[data-post-id="${postId}"]`);
    if (!commentInput) return;

    const content = commentInput.value.trim();
    if (!content) {
        alert("Please write a comment!");
        return;
    }

    try {
        const res = await apiFetch(`/home/posts/${postId}/comment`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({ content })
        });

        if (!res.ok) {
            const error = await res.json();
            alert(error.message || "Failed to add comment");
            return;
        }

        const data = await res.json();

        // Clear input
        commentInput.value = "";

        // Update comment count
        const commentBtn = document.querySelector(`.comment-btn[data-post-id="${postId}"]`);
        const commentCount = commentBtn?.querySelector(".comment-count");
        if (commentCount) {
            commentCount.textContent = data.commentsCount;
        }

        // Reload comments
        await loadComments(postId);
    } catch (err) {
        console.error("Error adding comment:", err);
        alert("Failed to add comment");
    }
}

// Attach event listeners to posts
function attachPostEventListeners() {
    // Like buttons
    document.querySelectorAll(".like-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const postId = btn.getAttribute("data-post-id");
            toggleLike(postId);
        });
    });

    // Retweet buttons
    document.querySelectorAll(".retweet-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const postId = btn.getAttribute("data-post-id");
            toggleRetweet(postId);
        });
    });

    // Comment buttons
    document.querySelectorAll(".comment-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const postId = btn.getAttribute("data-post-id");
            toggleComments(postId);
        });
    });

    // Post comment buttons
    document.querySelectorAll(".post-comment-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const postId = btn.getAttribute("data-post-id");
            addComment(postId);
        });
    });

    // Comment input Enter key
    document.querySelectorAll(".comment-input").forEach(input => {
        input.addEventListener("keypress", (e) => {
            if (e.key === "Enter" && e.ctrlKey) {
                const postId = input.getAttribute("data-post-id");
                addComment(postId);
            }
        });
    });
}

// Initialize on page load
document.addEventListener("DOMContentLoaded", async () => {
    await loadCurrentUser();
    await loadPosts();

    // Create post button
    const createPostBtn = document.getElementById("create-post-btn");
    if (createPostBtn) {
        createPostBtn.addEventListener("click", createPost);
    }

    // Post content Enter key (Ctrl+Enter to post)
    const postContent = document.getElementById("post-content");
    if (postContent) {
        postContent.addEventListener("keypress", (e) => {
            if (e.key === "Enter" && e.ctrlKey) {
                createPost();
            }
        });
    }

    // Sidebar Post button - focus on textarea
    const sidebarPostBtn = document.getElementById("sidebar-post-btn");
    if (sidebarPostBtn && postContent) {
        sidebarPostBtn.addEventListener("click", () => {
            postContent.focus();
            postContent.scrollIntoView({ behavior: "smooth", block: "center" });
        });
    }
});
