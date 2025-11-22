const userNameEl = document.getElementById("user-name");
const userUsernameEl = document.getElementById("user-username");
const userImgEl = document.getElementById("user-img");
const userFollowersEl = document.getElementById("user-followers");
const userFollowingEl = document.getElementById("user-following");
const followBtn = document.getElementById("follow-btn");
const userPageTitle = document.getElementById("user-page-title");
const userPostsContainer = document.getElementById("user-posts");

const params = new URLSearchParams(window.location.search);
let viewedUsername = params.get("username");
if (viewedUsername && viewedUsername.startsWith("@")) {
  viewedUsername = viewedUsername.slice(1);
}

let isFollowing = false;

async function loadUserProfile() {
  if (!viewedUsername) return;

  try {
    const res = await fetch(`http://localhost:3000/profilechange/user/${encodeURIComponent(viewedUsername)}`, {
      method: "GET",
      credentials: "include",
    });

    const data = await res.json();
    if (!data.found) {
      if (userNameEl) userNameEl.textContent = "User not found";
      if (followBtn) followBtn.style.display = "none";
      return;
    }

    if (userNameEl && data.name) userNameEl.textContent = data.name;
    if (userUsernameEl && data.username) userUsernameEl.textContent = data.username.startsWith("@") ? data.username : `@${data.username}`;
    if (userImgEl && data.img) userImgEl.src = data.img;
    if (userFollowersEl) userFollowersEl.textContent = data.followersCount ?? 0;
    if (userFollowingEl) userFollowingEl.textContent = data.followingCount ?? 0;
    if (userPageTitle && data.name) userPageTitle.textContent = data.name;

    isFollowing = !!data.isFollowing;
    updateFollowButton();
  } catch (err) {
    console.log(err);
  }
}

// Render posts on the public user profile page
function renderUserPosts(posts) {
  if (!userPostsContainer) return;

  if (!Array.isArray(posts) || posts.length === 0) {
    userPostsContainer.innerHTML = `
      <article class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center">
        <p class="text-sm text-muted dark:text-slate-400">No posts yet.</p>
      </article>
    `;
    return;
  }

  userPostsContainer.innerHTML = posts
    .map(
      (post) => `
      <article class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div class="flex items-start gap-3">
          <img src="${post.author?.img || "https://i.pravatar.cc/48"}" class="w-10 h-10 rounded-full" />
          <div class="flex-1">
            <div class="flex items-center gap-2 text-sm text-muted dark:text-slate-400">
              <span class="font-semibold text-slate-800 dark:text-slate-100">${post.author?.name || "User"}</span>
              <span>${post.author?.username || ""}</span>
            </div>
            <p class="mt-2 text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap">${post.content}</p>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

// Load posts for the viewed user
async function loadUserPosts() {
  if (!userPostsContainer || !viewedUsername) return;

  try {
    const res = await fetch(
      `http://localhost:3000/home/user-posts/${encodeURIComponent(viewedUsername)}`,
      {
        method: "GET",
        credentials: "include",
      }
    );

    if (!res.ok) {
      renderUserPosts([]);
      return;
    }

    const data = await res.json();
    renderUserPosts(data.posts || []);
  } catch (err) {
    console.log(err);
    renderUserPosts([]);
  }
}

function updateFollowButton() {
  if (!followBtn) return;
  if (isFollowing) {
    followBtn.textContent = "Following";
    followBtn.className = "ml-auto px-4 py-1.5 rounded-full border border-slate-300 dark:border-slate-600 bg-transparent text-sm text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800";
  } else {
    followBtn.textContent = "Follow";
    followBtn.className = "ml-auto px-4 py-1.5 rounded-full bg-x-blue text-white font-semibold text-sm hover:brightness-95";
  }
}

async function toggleFollow() {
  if (!viewedUsername) return;

  try {
    const endpoint = isFollowing ? "unfollow" : "follow";
    const res = await fetch(`http://localhost:3000/profilechange/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ targetUsername: viewedUsername.startsWith("@") ? viewedUsername : `@${viewedUsername}` }),
    });

    if (!res.ok) return;

    const data = await res.json().catch(() => ({}));

    // Optimistically update UI
    isFollowing = !isFollowing;
    updateFollowButton();

    if (userFollowersEl) {
      let current = parseInt(userFollowersEl.textContent || "0", 10) || 0;
      current = isFollowing ? current + 1 : Math.max(0, current - 1);
      userFollowersEl.textContent = String(current);
    }
  } catch (err) {
    console.log(err);
  }
}

if (followBtn) {
  followBtn.addEventListener("click", toggleFollow);
}

// Message button functionality
const messageBtn = document.getElementById("message-btn");

async function startConversation() {
  if (!viewedUsername) return;

  try {
    // Get or create conversation with this user
    const res = await fetch(`http://localhost:3000/messages/conversation/${encodeURIComponent(viewedUsername)}`, {
      method: "GET",
      credentials: "include"
    });

    if (!res.ok) {
      alert("Failed to start conversation");
      return;
    }

    const data = await res.json();
    
    // Redirect to messages page with conversation ID
    window.location.href = `messages.html?conversation=${data.conversation._id}`;
  } catch (err) {
    console.error("Error starting conversation:", err);
    alert("Failed to start conversation");
  }
}

if (messageBtn) {
  messageBtn.addEventListener("click", startConversation);
}

loadUserProfile();
loadUserPosts();
