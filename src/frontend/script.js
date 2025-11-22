const openBtn = document.getElementById("openFormBtn");
const closeBtn = document.getElementById("closeFormBtn");
const form = document.getElementById("signUpForm");

const email = document.getElementById("email")
const password = document.getElementById("password")
const nam = document.getElementById("name")
const UserName = document.getElementById("username")  //username that in signup page
const checkBtn = document.getElementById("checkBtn"); //username check btn
const SignUpBtn = document.getElementById("sign-up-Btn")
const loginbtn = document.getElementById("login-btn")
const usernameInput = document.getElementById("usernameInput") //username input that in username page
const nextBtn = document.getElementById("nextBtn") //inserting username on username page

const logout = document.getElementById("log-out")

const searchInput = document.getElementById("search-input");
const searchResult = document.getElementById("search-result");
const searchBtn = document.getElementById("search-btn");

let currentUsernameClean = null;

// helpers for inline errors
function ensureErrorEl(forEl) {
  if (!forEl) return null;
  let el = forEl.parentElement?.querySelector?.('.form-error');
  if (!el) {
    el = document.createElement('div');
    el.className = 'form-error text-red-600 text-sm mt-1';
    forEl.parentElement?.appendChild?.(el);
  }
  return el;
}

function showError(forEl, message) {
  const el = ensureErrorEl(forEl);
  if (el) el.textContent = message || '';
  if (forEl) forEl.classList.add('border-red-500');
}

function clearError(forEl) {
  const el = forEl?.parentElement?.querySelector?.('.form-error');
  if (el) el.textContent = '';
  if (forEl) forEl.classList.remove('border-red-500');
}

function isValidEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
}

// simple debounce
function debounce(fn, delay = 400) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}



if(openBtn){

    openBtn.addEventListener("click", () => form.classList.remove("hidden"));
}

if(closeBtn){

    closeBtn.addEventListener("click", () => form.classList.add("hidden"));
}


//sign up req to backend 
async function SignUP(UserEmail,UserPassword,UserName,Username) {
    try {
        const res = await fetch("/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: UserEmail, password: UserPassword,name:UserName,username:Username })
        })
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          if (err?.message?.toLowerCase().includes('email')) showError(email, err.message);
          else if (err?.message?.toLowerCase().includes('username')) showError(UserName, err.message);
          else showError(SignUpBtn, err.message || 'Failed to sign up');
          return;
        }
        window.location.href = "./login.html";
    } catch (err) {
        showError(SignUpBtn, 'Network error. Please try again.');
    }
}



//sending req to backend to create a account for user
if(SignUpBtn){
    SignUpBtn.addEventListener("click",(e)=>{
      e.preventDefault();
      clearError(email); clearError(password); clearError(UserName); clearError(nam);

      const UserEmail = email?.value?.trim();
      const UserPassword = password?.value || '';
      const Name = nam?.value?.trim();  //enter first and last of user 
      const USERNAME = UserName?.value?.trim(); //actual username of user

      let invalid = false;
      if (!Name) { showError(nam, 'Name is required'); invalid = true; }
      if (!isValidEmail(UserEmail)) { showError(email, 'Enter a valid email'); invalid = true; }
      if (!UserPassword || UserPassword.length < 6) { showError(password, 'Password must be at least 6 characters'); invalid = true; }
      if (!USERNAME) { showError(UserName, 'Username is required'); invalid = true; }
      if (USERNAME && !USERNAME.startsWith('@')) { showError(UserName, 'Username must start with @'); invalid = true; }
      if (invalid) return;

      SignUP(UserEmail,UserPassword,Name,USERNAME)
    })

}

if(loginbtn){
    loginbtn.addEventListener("click",(e)=>{
        e.preventDefault();
        clearError(loginbtn); clearError(email); clearError(password);
        const UserEmail = email?.value?.trim();
        const UserPassword = password?.value || '';
        if (!isValidEmail(UserEmail)) { showError(email, 'Enter a valid email'); return; }
        if (!UserPassword) { showError(password, 'Password is required'); return; }
        logincheck(UserEmail,UserPassword)
        
    })

}

if(UserName){
    const checkUsername = debounce(async () => {
      const raw = UserName.value.trim();
      if (!raw) { clearError(UserName); return; }
      let toCheck = raw.startsWith('@') ? raw : `@${raw}`;
      if (!toCheck.startsWith('@')) toCheck = '@' + toCheck;
      // keep field normalized
      if (UserName.value !== toCheck) UserName.value = toCheck;

      // require at least 2 chars after @
      const naked = toCheck.substring(1);
      if (naked.length < 2) { clearError(UserName); return; }

      try {
        const res = await fetch('/usernamecheck', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: toCheck })
        });
        const data = await res.json();
        if (data.exists) {
          showError(UserName, 'Username is not available');
        } else {
          const el = ensureErrorEl(UserName);
          if (el) { el.textContent = 'Username is available'; el.classList.remove('text-red-600'); el.classList.add('text-green-600'); }
          UserName.classList.remove('border-red-500');
        }
      } catch(e) {
        // silent failure
      }
    }, 500);

    UserName.addEventListener('input', () => {
      if (!UserName.value.startsWith('@')) {
        UserName.value = '@' + UserName.value.replace('@', '');
      }
      const el = ensureErrorEl(UserName);
      if (el) { el.classList.remove('text-green-600'); el.classList.add('text-red-600'); }
      checkUsername();
    });
}

// live email availability check on signup
if (email && SignUpBtn) {
  const checkEmail = debounce(async () => {
    const v = email.value.trim();
    if (!isValidEmail(v)) { showError(email, 'Enter a valid email'); return; }
    try {
      const res = await fetch('/emailcheck', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: v })
      });
      const data = await res.json();
      if (data.exists) {
        showError(email, 'Email already exists');
      } else {
        clearError(email);
      }
    } catch(e) {
      // ignore
    }
  }, 500);
  email.addEventListener('input', checkEmail);
}

//log-out
if(logout){

    logout.addEventListener("click",async()=>{
        try{
            const res = await fetch("/logout",{
                method: "POST",
                credentials: "include" 
            })
            if(res.ok){
                window.location.href = "login.html"
            }
            console.log(res)
        } catch(err){
            console.log(err)
        }
    })
}

//search functionality
async function searchUser(term) {
  if (!term) {
    if (searchResult) {
      searchResult.innerHTML = "";
      searchResult.classList.add("hidden");
    }
    return;
  }

  try {
    const res = await fetch("/profilechange/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ searchTerm: term }),
    });

    const data = await res.json();

    if (!searchResult) return;

    if (!data.found) {
      searchResult.innerHTML = `<div class="px-4 py-2 text-muted">No user found</div>`;
      searchResult.classList.remove("hidden");
      return;
    }

    const usernameText = data.username?.startsWith("@") ? data.username : `@${data.username}`;

    searchResult.innerHTML = `
      <button
        id="search-user-item"
        type="button"
        class="w-full text-left px-4 py-2 flex items-center gap-3 hover:bg-slate-100 dark:hover:bg-slate-700">
        <img src="${data.img || "https://i.pravatar.cc/32"}" class="w-8 h-8 rounded-full"/>
        <div class="flex-1">
          <div class="font-medium">${data.name || "User"}</div>
          <div class="text-xs text-muted">${usernameText}</div>
        </div>
      </button>
    `;
    searchResult.classList.remove("hidden");
  } catch (err) {
    console.log(err);
  }
}

if (searchInput && searchResult) {
  searchInput.addEventListener("keyup", (e) => {
    const term = searchInput.value.trim();
    if (e.key === "Enter") {
      searchUser(term);
    } else if (term === "") {
      searchResult.innerHTML = "";
      searchResult.classList.add("hidden");
    }
  });
}

if (searchBtn && searchInput && searchResult) {
  searchBtn.addEventListener("click", () => {
    const term = searchInput.value.trim();
    searchUser(term);
  });
}

if (searchResult) {
  searchResult.addEventListener("click", (e) => {
    const btn = e.target.closest("#search-user-item");
    if (!btn) return;

    const text = btn.querySelector("div .text-xs")?.textContent || "";
    const username = text.trim();

    if (username) {
      const clean = username.startsWith("@") ? username.substring(1) : username;

      if (currentUsernameClean && clean.toLowerCase() === currentUsernameClean.toLowerCase()) {
        window.location.href = "profile.html";
      } else {
        window.location.href = `user.html?username=${encodeURIComponent(clean)}`;
      }
    }
  });
}

async function loadCurrentUser() {
  try {
    const res = await fetch("/profilechange/me", {
      method: "GET",
      credentials: "include",
    });

    if (!res.ok) return;

    const data = await res.json();
    if (!data.username) return;

    const u = data.username;
    currentUsernameClean = u.startsWith("@") ? u.substring(1) : u;
  } catch (err) {
    console.log(err);
  }
}

if (searchInput) {
  loadCurrentUser();
}

// Update unread message count badge (for all pages except messages.html)
if (!window.location.pathname.includes('messages.html')) {
  async function updateMessageBadge() {
    try {
      const res = await fetch("/messages/unread-count", {
        method: "GET",
        credentials: "include"
      });

      if (!res.ok) return;

      const data = await res.json();
      const count = data.count || 0;

      // Update badge in sidebar (messages link)
      const messagesLink = document.querySelector('a[href="messages.html"], a[href*="messages.html"]');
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
      console.error("Error updating message badge:", err);
    }
  }

  // Update badge on load and every 5 seconds
  updateMessageBadge();
  setInterval(updateMessageBadge, 5000);
}


//username check for google user
async function usernamecheck(params) {
    const usernameinput = document.getElementById("usernameInput");
    const username = usernameinput.value
    const res = await fetch("/usernamecheck",{
        method:"POST",
          headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ username })
    })
    const data = await res.json()
    const value = data.exists

    if(!value){                              //returning false its mean no user exists from this name
      const resultText = document.getElementById("resultText")
      resultText.innerHTML = "Username is ava you can set this username"
      nextBtn.disabled = false;
      nextBtn.style.cursor = "pointer"
    } else {
        resultText.innerHTML = "Username is not ava try another"
    }
}

if(checkBtn){
    checkBtn.addEventListener("click",()=>{
        usernamecheck()
    })
}

//inserting username 
async function usernameinsert(Username) {
    const res =  await fetch("/usernameinsert", {
  method: "POST",
  headers: {
    "Content-Type": "application/json"
  },
  body: JSON.stringify({
    id: "691079ea5e577985d5b75414",
    username: Username
  })
});

    const data = await res.json()
    console.log(data)
}
if(nextBtn){
    nextBtn.addEventListener("click",()=>{
        const value = usernameInput.value
        
        usernameinsert(value)
        window.location.href = "home.html"
        
    })
}
