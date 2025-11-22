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



if(openBtn){

    openBtn.addEventListener("click", () => form.classList.remove("hidden"));
}

if(closeBtn){

    closeBtn.addEventListener("click", () => form.classList.add("hidden"));
}


//sign up req to backend 
async function SignUP(UserEmail,UserPassword,UserName,Username) {
    try {
        const res = await fetch("http://localhost:3000/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: UserEmail, password: UserPassword,name:UserName,username:Username })
        })
        const data = await res
        if(data.status==201){
                window.location.href = "./login.html";
        }
    } catch (err) {
        console.log(err)
    }
}



//sending req to backend to create a account for user
if(SignUpBtn){
    SignUpBtn.addEventListener("click",()=>{
      let UserEmail = email.value
      let UserPassword = password.value
      let Name = nam.value  //enter first and last of user 
      let USERNAME =UserName.value //actual username of user
      
      SignUP(UserEmail,UserPassword,Name,USERNAME)
      console.log("everything is good")
    })

}
//username conditions
if(UserName){
    UserName.addEventListener("input", () => {
      if (!UserName.value.startsWith("@")) {
        UserName.value = "@" + UserName.value.replace("@", "");
      }
    });

}

//checking user for login

async function logincheck(UserEmail, UserPassword) {
     try {
        const res = await fetch("http://localhost:3000/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: UserEmail, password: UserPassword }),
            credentials: "include"
        })
        const data = await res
        console.log(data.ok)
        if(data.ok){
           window.location.href = "home.html"
        }
       
        
    } catch (err) {
        console.log(err)
    }
}

if(loginbtn){
    loginbtn.addEventListener("click",()=>{
        let UserEmail = email.value
        let UserPassword = password.value
        
      logincheck(UserEmail,UserPassword)
      
    })

}


console.log(logout)

//log-out
if(logout){

    logout.addEventListener("click",async()=>{
        try{
            const res = await fetch("http://localhost:3000/logout",{
                method: "POST",
                credentials: "include" 
            })
            const data = await res
            if(data.ok){
                window.location.href = "login.html"
            }
            console.log(data)
        } catch(err){
            console.log(err)
        }
    })
}


async function searchUser(term) {
  if (!term) {
    if (searchResult) {
      searchResult.innerHTML = "";
      searchResult.classList.add("hidden");
    }
    return;
  }

  try {
    const res = await fetch("http://localhost:3000/profilechange/search", {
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
    const res = await fetch("http://localhost:3000/profilechange/me", {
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
      const res = await fetch("http://localhost:3000/messages/unread-count", {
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
    const res = await fetch("http://localhost:3000/usernamecheck",{
        method:"POST",
          headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ username })
    })
    const data = await res.json()
    const value = data.exists

    if(!value){                              //returning false its mean no user exists from this name
      console.log("username is ava")
      const resultText = document.getElementById("resultText")
      resultText.innerHTML = "Username is ava you can set this username"
      nextBtn.disabled = false;
      nextBtn.style.cursor = "pointer"

      console.log(data)
    } else {
        resultText.innerHTML = "Username is not ava try another"
        console.log("username is not ava")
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
