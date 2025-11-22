const profileName = document.getElementById("profile-name");
const profileUsername = document.getElementById("profile-username");
const profileImg = document.getElementById("profile-img");
const profileFollowersCount = document.getElementById("profile-followers-count");
const profileFollowingCount = document.getElementById("profile-following-count");
const profileJoined = document.getElementById("profile-joined");
const profilePostsContainer = document.getElementById("profile-posts");

const editBtn = document.getElementById("edit-profile-btn");
const editForm = document.getElementById("edit-profile-form");
const editNameInput = document.getElementById("edit-name");
const editUsernameInput = document.getElementById("edit-username");
const editImgInput = document.getElementById("edit-img");
const editImgFileInput = document.getElementById("edit-img-file");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const saveProfileBtn = document.getElementById("save-profile-btn");
const profileMessage = document.getElementById("profile-message");
const whoToFollowList = document.getElementById("who-to-follow-list");

function showMessage(text, isError = false) {
  if (!profileMessage) return;
  profileMessage.textContent = text;
  if (isError) {
    profileMessage.classList.add("text-red-500");
  } else {
    profileMessage.classList.remove("text-red-500");
  }
}

async function loadSuggestions() {
  if (!whoToFollowList) return;

  try {
    const res = await fetch("http://localhost:3000/profilechange/suggestions", {
      method: "GET",
      credentials: "include",
    });

     
    if (!res.ok) return;

    const users = await res.json();
    console.log(users.name)
    whoToFollowList.innerHTML = "";

    if (!Array.isArray(users) || users.length === 0) {
      whoToFollowList.innerHTML = '<div class="text-muted">No other users yet.</div>';
      return;
    }

    users.forEach((u) => {
      const name = u.name || "User";
      const username = u.username || "@user";
      const usernameText = username.startsWith("@") ? username : `@${username}`;
      const img = u.img || "https://i.pravatar.cc/32";

      const item = document.createElement("div");
      item.className = "flex items-center gap-3";
      item.innerHTML = `
        <img src="${img}" class="w-8 h-8 rounded-full"/>
        <div class="flex-1">
          <div class="font-medium text-sm">${name}</div>
          <div class="text-xs text-muted">${usernameText}</div>
        </div>
        <button class="bg-x-blue text-white px-3 py-1 rounded-full text-xs">View</button>
      `;

      const btn = item.querySelector("button");
      btn.addEventListener("click", () => {
        const clean = usernameText.startsWith("@") ? usernameText.substring(1) : usernameText;
        window.location.href = `user.html?username=${encodeURIComponent(clean)}`;
      });

      whoToFollowList.appendChild(item);
    });
  } catch (err) {
    console.log(err);
  }
}

async function uploadProfileImage(file) {
  if (!file) return;

  try {
    // Same logic as tests/index.html: convert file -> base64, then send to IMGBB
    const base64 = await toBase64(file);

    const formData = new FormData();
    formData.append("image", base64.split(",")[1]); // remove header part

    const res = await fetch("https://api.imgbb.com/1/upload?key=309a72d5d5191822efb1243f4a1c3141", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    // Expected shape based on your example
    const url = data?.data?.display_url || data?.data?.url || data?.data?.image?.url;
    if (!url) return;

    if (editImgInput) {
      editImgInput.value = url;
    }
    if (profileImg) {
      profileImg.src = url;
    }
  } catch (err) {
    console.log(err);
  }
}

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function loadProfile() {
  if (!profileName || !profileUsername || !profileImg) return;

  try {
    const res = await fetch("http://localhost:3000/profilechange/me", {
      method: "GET",
      credentials: "include",
    });

    if (!res.ok) {
      return;
    }

    const data = await res.json();

    if (data.name) {
      profileName.textContent = data.name;
    }

    if (data.username) {
      const value = data.username.startsWith("@") ? data.username : `@${data.username}`;
      profileUsername.textContent = value;
    }

    if (data.img) {
      profileImg.src = data.img;
    }

    if (profileFollowersCount && typeof data.followersCount === "number") {
      profileFollowersCount.textContent = String(data.followersCount);
    }

    if (profileFollowingCount && typeof data.followingCount === "number") {
      profileFollowingCount.textContent = String(data.followingCount);
    }

    if (profileJoined && data.joinedAt) {
      const d = new Date(data.joinedAt);
      if (!isNaN(d)) {
        const formatted = d.toLocaleString(undefined, { month: "long", year: "numeric" });
        profileJoined.textContent = formatted;
      }
    }
  } catch (err) {
    console.log(err);
  }
}

// Render posts on the profile page
function renderProfilePosts(posts) {
  if (!profilePostsContainer) return;

  if (!Array.isArray(posts) || posts.length === 0) {
    profilePostsContainer.innerHTML = `
      <article class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center">
        <p class="text-sm text-muted dark:text-slate-400">No posts yet.</p>
      </article>
    `;
    return;
  }

  profilePostsContainer.innerHTML = posts
    .map(
      (post) => `
      <article class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div class="flex items-start gap-3">
          <img src="${post.author?.img || "https://i.pravatar.cc/48"}" class="w-10 h-10 rounded-full" />
          <div class="flex-1">
            <div class="flex items-center gap-2 text-sm text-muted dark:text-slate-400">
              <span class="font-semibold text-slate-800 dark:text-slate-100">${post.author?.name || "You"}</span>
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

// Load posts for the logged-in user
async function loadMyPosts() {
  if (!profilePostsContainer) return;

  try {
    const res = await fetch("http://localhost:3000/home/my-posts", {
      method: "GET",
      credentials: "include",
    });

    if (!res.ok) {
      renderProfilePosts([]);
      return;
    }

    const data = await res.json();
    renderProfilePosts(data.posts || []);
  } catch (err) {
    console.log(err);
    renderProfilePosts([]);
  }
}

async function updateProfile(name, username, img) {
  try {
    const res = await fetch("http://localhost:3000/profilechange/update", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ name, username, img }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      showMessage(data?.message || "Failed to update profile", true);
      return;
    }

    showMessage("Profile updated successfully");
    await loadProfile();
  } catch (err) {
    console.log(err);
    showMessage("Something went wrong", true);
  }
}

if (editBtn && editForm && editNameInput && editUsernameInput && editImgInput) {
  editBtn.addEventListener("click", () => {
    editForm.classList.remove("hidden");

    if (profileName) {
      editNameInput.value = profileName.textContent || "";
    }
    if (profileUsername) {
      const text = profileUsername.textContent || "";
      editUsernameInput.value = text;
    }
    if (profileImg) {
      editImgInput.value = profileImg.src || "";
    }
  });
}

if (editImgFileInput) {
  editImgFileInput.addEventListener("change", () => {
    const file = editImgFileInput.files?.[0];
    if (file) {
      uploadProfileImage(file);
    }
  });
}

if (cancelEditBtn && editForm) {
  cancelEditBtn.addEventListener("click", () => {
    editForm.classList.add("hidden");
    showMessage("");
  });
}

if (saveProfileBtn && editForm) {
  saveProfileBtn.addEventListener("click", () => {
    const name = editNameInput.value.trim();
    let username = editUsernameInput.value.trim();
    const img = editImgInput.value.trim();

    if (!username.startsWith("@")) {
      username = "@" + username.replace("@", "");
    }

    updateProfile(name, username, img).then(() => {
      editForm.classList.add("hidden");
    });
  });
}

loadProfile();
loadSuggestions();
loadMyPosts();
