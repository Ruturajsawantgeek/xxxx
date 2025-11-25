// PS! Replace this with your own channel ID
// If you use this channel ID your app will stop working in the future
const CLIENT_ID = "F8gtyuZRnheyQ5oT";

// ========== LANDING MODAL SYSTEM ==========
let rulesAccepted = localStorage.getItem("rulesAccepted") === "true";

function enterChat() {
  const agreeRules = document.getElementById('agreeRules');
  const agreeAge = document.getElementById('agreeAge');
  const errorEl = document.getElementById('landingError');

  if (!agreeRules.checked || !agreeAge.checked) {
    errorEl.style.display = 'block';
    return;
  }

  rulesAccepted = true;
  localStorage.setItem("rulesAccepted", "true");
  const modalEl = document.getElementById('landingModal');
  if (modalEl) modalEl.style.display = 'none';
  if (errorEl) errorEl.style.display = 'none';
  addSystemMessage("✨ Welcome to owo! / チャットルームへようこそ！");
}

window.enterChat = enterChat;

// Show landing modal on page load for new users
window.addEventListener('load', function() {
  if (!rulesAccepted) {
    setTimeout(function() {
      const landingModal = document.getElementById('landingModal');
      if (landingModal) {
        landingModal.style.display = 'block';
      }
    }, 500);
  }
});

// Load all GIF files from gif folder
let availableGifs = [];

// Function to get a random GIF
function getRandomGif() {
  if (availableGifs.length === 0) return "🗨";
  return availableGifs[Math.floor(Math.random() * availableGifs.length)];
}

// User profile data
let userProfile = {
  name: getRandomName(),
  pfp: null,
  color: "#000000",
  messageIcon: "🗨", // Will be replaced with random GIF after loading
  nameTheme: "default", // default, rainbow, or color
  status: "online", // online, away, dnd, idle
};

// Encryption settings
let encryptionSettings = {
  password: "",
  encryptEnabled: false,
};

// BBCode parsing functions
function parseBBCode(text) {
  // Quote/Reply - Parse "> text" syntax
  text = text.replace(/^&gt;\s*(.+)$/gm, '<div class="quote-line"><span class="quote-marker">&gt;</span> <span class="quoted-text">$1</span></div>');
  text = text.replace(/^>\s*(.+)$/gm, '<div class="quote-line"><span class="quote-marker">&gt;</span> <span class="quoted-text">$1</span></div>');

  // Bold
  text = text.replace(/\[b\](.*?)\[\/b\]/gi, "<b>$1</b>");
  // Italic - fixed to use <em> for better compatibility
  text = text.replace(
    /\[i\](.*?)\[\/i\]/gi,
    '<em style="font-style: italic;">$1</em>',
  );
  // Underline
  text = text.replace(/\[u\](.*?)\[\/u\]/gi, "<u>$1</u>");
  // Strike
  text = text.replace(/\[s\](.*?)\[\/s\]/gi, "<s>$1</s>");
  // Color
  text = text.replace(
    /\[color=(#[0-9a-f]{6}|[a-z]+)\](.*?)\[\/color\]/gi,
    '<span style="color: $1">$2</span>',
  );
  // URL
  text = text.replace(
    /\[url=(.*?)\](.*?)\[\/url\]/gi,
    '<a href="$1" target="_blank" style="color: #0000ff; text-decoration: underline;">$2</a>',
  );
  text = text.replace(
    /\[url\](.*?)\[\/url\]/gi,
    '<a href="$1" target="_blank" style="color: #0000ff; text-decoration: underline;">$1</a>',
  );

  // Mentions - @everyone (special case)
  text = text.replace(
    /@everyone/g,
    '<span class="mention mention-everyone" style="background: #ff6b6b; color: #fff; padding: 2px 4px; border-radius: 3px; font-weight: bold;">@everyone</span>',
  );

  // Mentions - @username
  text = text.replace(
    /@([a-zA-Z0-9_\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]+)/g,
    '<span class="mention" style="background: #e1f5fe; color: #0277bd; padding: 2px 4px; border-radius: 3px; font-weight: bold;">@$1</span>',
  );

  return text;
}

// Simple encryption/decryption functions
function simpleEncrypt(text, password) {
  if (!password) return text;
  let result = "";
  for (let i = 0; i < text.length; i++) {
    const charCode =
      text.charCodeAt(i) ^ password.charCodeAt(i % password.length);
    result += String.fromCharCode(charCode);
  }
  return btoa(result); // Base64 encode
}

function simpleDecrypt(encrypted, password) {
  if (!password) return encrypted;
  try {
    const decoded = atob(encrypted);
    let result = "";
    for (let i = 0; i < decoded.length; i++) {
      const charCode =
        decoded.charCodeAt(i) ^ password.charCodeAt(i % password.length);
      result += String.fromCharCode(charCode);
    }
    return result;
  } catch (e) {
    return encrypted; // Return as-is if decryption fails
  }
}

// Load saved profile from localStorage
if (localStorage.getItem("fuwaUserName")) {
  userProfile.name = localStorage.getItem("fuwaUserName");
}
if (localStorage.getItem("fuwaUserPfp")) {
  userProfile.pfp = localStorage.getItem("fuwaUserPfp");
  document.getElementById("profilePic").src = userProfile.pfp;
}
if (localStorage.getItem("fuwaMessageIcon")) {
  userProfile.messageIcon = localStorage.getItem("fuwaMessageIcon");
}
if (localStorage.getItem("fuwaNameTheme")) {
  userProfile.nameTheme = localStorage.getItem("fuwaNameTheme");
}
if (localStorage.getItem("fuwaEncryptionPassword")) {
  encryptionSettings.password = localStorage.getItem("fuwaEncryptionPassword");
}
if (localStorage.getItem("fuwaEncryptEnabled")) {
  encryptionSettings.encryptEnabled =
    localStorage.getItem("fuwaEncryptEnabled") === "true";
}
if (localStorage.getItem("fuwaUserStatus")) {
  userProfile.status = localStorage.getItem("fuwaUserStatus");
}

// Function to check if username is taken
function isUsernameTaken(username) {
  return members.some(
    (member) =>
      (member.clientData.name || "名無しさん").toLowerCase() ===
      username.toLowerCase(),
  );
}

const drone = new ScaleDrone(CLIENT_ID, {
  data: {
    name: userProfile.name,
    color: userProfile.color,
    pfp: userProfile.pfp,
    messageIcon: userProfile.messageIcon,
    nameTheme: userProfile.nameTheme,
    status: userProfile.status,
  },
});

let members = [];
let room = null;
let isTyping = false;
let typingTimeout = null;
const typingUsers = new Set();

// Shared chat history system
let sharedChatHistory = [];

// Load message history from localStorage
function loadMessageHistory() {
  const history = localStorage.getItem("fuwaMessageHistory");
  if (history) {
    try {
      const messages = JSON.parse(history);
      sharedChatHistory = messages;
      messages.forEach((msg) => {
        addMessageToListDOM(msg.text, msg.member, msg.timestamp);
      });
    } catch (e) {
      console.error("Failed to load message history:", e);
    }
  }

  // Load messages for search
  loadMessagesForSearch();
}

// Save message to history and broadcast to all users
function saveMessageToHistory(text, member, timestamp) {
  let history = [];
  const stored = localStorage.getItem("fuwaMessageHistory");
  if (stored) {
    try {
      history = JSON.parse(stored);
    } catch (e) {
      console.error("Failed to parse message history:", e);
    }
  }

  history.push({ text, member, timestamp });

  // Keep only last 100 messages
  if (history.length > 100) {
    history = history.slice(-100);
  }

  localStorage.setItem("fuwaMessageHistory", JSON.stringify(history));
  sharedChatHistory = history;

  // Broadcast history update to all users
  broadcastHistoryUpdate();

  // Store for search
  storeMessageForSearch(text, member, timestamp);
}

// Broadcast history to all connected users
function broadcastHistoryUpdate() {
  drone.publish({
    room: "observable-room",
    message: JSON.stringify({
      type: "historySync",
      history: sharedChatHistory,
      timestamp: Date.now(),
    }),
  });
}

// Sync history from other users
function syncHistoryFromBroadcast(receivedHistory) {
  if (!receivedHistory || receivedHistory.length === 0) return;

  // Merge with existing history
  const existingHistory = sharedChatHistory;
  const mergedHistory = [...existingHistory];

  receivedHistory.forEach((newMsg) => {
    const exists = mergedHistory.some(
      (msg) =>
        msg.timestamp === newMsg.timestamp &&
        msg.member.id === newMsg.member.id,
    );
    if (!exists) {
      mergedHistory.push(newMsg);
    }
  });

  // Sort by timestamp
  mergedHistory.sort((a, b) => a.timestamp - b.timestamp);

  // Keep only last 100
  if (mergedHistory.length > 100) {
    mergedHistory.splice(0, mergedHistory.length - 100);
  }

  // Update localStorage
  localStorage.setItem("fuwaMessageHistory", JSON.stringify(mergedHistory));
  sharedChatHistory = mergedHistory;

  // Reload messages display
  DOM.messages.innerHTML = "";
  mergedHistory.forEach((msg) => {
    addMessageToListDOM(msg.text, msg.member, msg.timestamp);
  });

  // Reload search
  allMessages = [];
  mergedHistory.forEach((msg) => {
    storeMessageForSearch(msg.text, msg.member, msg.timestamp);
  });
}

drone.on("close", (event) => {
  console.log("Connection was closed", event);
});

drone.on("error", (error) => {
  console.error(error);
});

function getRandomName() {
  const names = ["名無しさん", "通りすがり", "ひきこもり", "ゲスト"];
  return names[Math.floor(Math.random() * names.length)];
}

//------------- DOM STUFF

const DOM = {
  userCount: document.getElementById("userCount"),
  topMemberCount: document.getElementById("topMemberCount"),
  onlineMembersList: document.getElementById("onlineMembersList"),
  offlineMembersList: document.getElementById("offlineMembersList"),
  membersList: document.getElementById("membersList"),
  messages: document.getElementById("messages"),
  input: document.getElementById("messageInput"),
  sendButton: document.getElementById("sendButton"),
  nameInput: document.getElementById("nameInput"),
  profilePic: document.getElementById("profilePic"),
};

// Set current user name display
DOM.nameInput.value = userProfile.name;

// Member tracking
const memberJoinTimes = {};
const memberOnlineTimes = {};
const offlineMembers = new Map(); // Store offline members with their data

// Update online times every minute
setInterval(() => {
  const now = Date.now();
  Object.keys(memberJoinTimes).forEach((memberId) => {
    if (!memberOnlineTimes[memberId]) {
      memberOnlineTimes[memberId] = 0;
    }
    memberOnlineTimes[memberId] = Math.floor(
      (now - memberJoinTimes[memberId]) / 1000,
    );
  });
  updateMembersDOM();
}, 60000);

// WYSIWYG formatting state
const activeFormats = new Set();

// Update active state visual
function updateFormatButtons() {
  document.querySelectorAll('.wysiwyg-btn').forEach(btn => {
    const tag = btn.dataset.tag;
    if (activeFormats.has(tag)) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

// Formatting toolbar
document.querySelectorAll(".format-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tag = btn.dataset.tag;

    // Skip if no tag (e.g., emoji picker button)
    if (!tag) {
      return;
    }

    const textarea = DOM.input;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);

    let replacement = "";

    if (tag === "color") {
      const color = prompt(
        "Enter color (hex code like #ff0000 or name like red):",
      );
      if (color) {
        replacement = `[color=${color}]${selectedText || "text"}[/color]`;
      }
    } else if (tag === "url") {
      const url = prompt("Enter URL:");
      if (url) {
        replacement = `[url=${url}]${selectedText || "link"}[/url]`;
      }
    } else {
      // WYSIWYG mode - toggle format state
      if (btn.classList.contains('wysiwyg-btn')) {
        if (activeFormats.has(tag)) {
          activeFormats.delete(tag);
        } else {
          activeFormats.add(tag);
        }
        updateFormatButtons();

        // If text is selected, wrap it
        if (selectedText) {
          replacement = `[${tag}]${selectedText}[/${tag}]`;
        } else {
          // Just toggle the format for future typing
          textarea.focus();
          return;
        }
      } else {
        replacement = `[${tag}]${selectedText || "text"}[/${tag}]`;
      }
    }

    if (replacement) {
      textarea.value =
        textarea.value.substring(0, start) +
        replacement +
        textarea.value.substring(end);
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd =
        start + replacement.length;
    }
  });
});

// Apply active formats when typing
DOM.input.addEventListener('input', (e) => {
  if (activeFormats.size > 0 && e.inputType === 'insertText') {
    const textarea = DOM.input;
    const cursorPos = textarea.selectionStart;
    const textBefore = textarea.value.substring(0, cursorPos - 1);
    const lastChar = textarea.value.charAt(cursorPos - 1);
    const textAfter = textarea.value.substring(cursorPos);

    // Wrap the last typed character in active formats
    let wrappedChar = lastChar;
    activeFormats.forEach(tag => {
      wrappedChar = `[${tag}]${wrappedChar}[/${tag}]`;
    });

    textarea.value = textBefore + wrappedChar + textAfter;
    textarea.selectionStart = textarea.selectionEnd = cursorPos + wrappedChar.length - 1;
  }
});

// Clear active formats when message is sent
const originalSendMessage = sendMessage;
sendMessage = function() {
  activeFormats.clear();
  updateFormatButtons();
  originalSendMessage.apply(this, arguments);
};

DOM.sendButton.addEventListener("click", sendMessage);
DOM.input.addEventListener("keypress", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

DOM.nameInput.addEventListener("change", () => {
  const newName = DOM.nameInput.value.trim() || getRandomName();

  // Check if username is already taken
  if (isUsernameTaken(newName) && newName !== userProfile.name) {
    alert("⚠️ This username is already taken! Please choose another one.");
    DOM.nameInput.value = userProfile.name;
    return;
  }

  userProfile.name = newName;
  localStorage.setItem("fuwaUserName", userProfile.name);

  // Update the drone data
  drone.close();
  location.reload();
});

// Profile picture click handler
DOM.profilePic.addEventListener("click", () => {
  openSettingsModal();
});

// Settings modal functions
function openSettingsModal() {
  const modal = document.getElementById("settingsModal");
  const customPfpUrl = document.getElementById("customPfpUrl");
  const customMessageIcon = document.getElementById("customMessageIcon");
  const nameThemeSelect = document.getElementById("nameThemeSelect");
  const encryptionWord = document.getElementById("encryptionWord");
  const encryptMessages = document.getElementById("encryptMessages");

  // Load current settings
  customPfpUrl.value = userProfile.pfp || "";
  customMessageIcon.value = userProfile.messageIcon || "☘️";
  nameThemeSelect.value = userProfile.nameTheme || "default";
  encryptionWord.value = encryptionSettings.password || "";
  encryptMessages.checked = encryptionSettings.encryptEnabled;

  modal.style.display = "block";
}

function closeSettingsModal() {
  document.getElementById("settingsModal").style.display = "none";
}

// Function to toggle collapse for settings modal
window.toggleSettingsCollapse = function () {
  const modalWindow = document.getElementById("settingsModalWindow");
  const modalBody = document.getElementById("settingsModalBody");
  const collapseBtn = document.getElementById("settingsCollapseBtn");

  if (modalWindow.classList.contains("collapsed")) {
    modalWindow.classList.remove("collapsed");
    modalBody.style.display = "block";
    collapseBtn.textContent = "_";
    modalWindow.style.alignItems = "center"; // Re-center if collapsed
    modalWindow.style.justifyContent = "center";
  } else {
    modalWindow.classList.add("collapsed");
    modalBody.style.display = "none";
    collapseBtn.textContent = "[]"; // Or any other icon for expanded
    modalWindow.style.alignItems = "flex-start"; // Align to top when collapsed
    modalWindow.style.justifyContent = "flex-start";
  }
};

// Make settings modal draggable
let isDraggingSettings = false;
let settingsOffset = { x: 0, y: 0 };

const settingsModalHeader = document.getElementById("settingsModalHeader");
if (settingsModalHeader) {
  settingsModalHeader.addEventListener("mousedown", (e) => {
    isDraggingSettings = true;
    const modalWindow = document.getElementById("settingsModalWindow");
    if (modalWindow) {
      settingsOffset = {
        x: e.clientX - modalWindow.getBoundingClientRect().left,
        y: e.clientY - modalWindow.getBoundingClientRect().top,
      };
      modalWindow.style.cursor = "grabbing";
    }
  });

  document.addEventListener("mousemove", (e) => {
    if (!isDraggingSettings) return;
    const modalWindow = document.getElementById("settingsModalWindow");
    if (modalWindow) {
      modalWindow.style.left = `${e.clientX - settingsOffset.x}px`;
      modalWindow.style.top = `${e.clientY - settingsOffset.y}px`;
      modalWindow.style.transform = "none"; // Disable transform for dragging
    }
  });

  document.addEventListener("mouseup", () => {
    isDraggingSettings = false;
    const modalWindow = document.getElementById("settingsModalWindow");
    if (modalWindow) {
      modalWindow.style.cursor = "grab";
    }
  });
}

function saveSettings() {
  const customPfpUrl = document.getElementById("customPfpUrl").value.trim();
  const customMessageIcon = document
    .getElementById("customMessageIcon")
    .value.trim();
  const nameThemeInput = document
    .getElementById("nameThemeSelect")
    .value.trim();
  const encryptionWord = document.getElementById("encryptionWord").value;
  const encryptMessages = document.getElementById("encryptMessages").checked;

  // Save profile picture
  if (customPfpUrl) {
    userProfile.pfp = customPfpUrl;
    localStorage.setItem("fuwaUserPfp", customPfpUrl);
    document.getElementById("profilePic").src = customPfpUrl;
  }

  // Save message icon
  if (customMessageIcon) {
    userProfile.messageIcon = customMessageIcon;
    localStorage.setItem("fuwaMessageIcon", customMessageIcon);
  }

  // Save name theme (can be 'rainbow', 'default', hex code, or color name)
  const nameTheme = nameThemeInput || "default";
  userProfile.nameTheme = nameTheme;
  localStorage.setItem("fuwaNameTheme", nameTheme);

  // Save encryption settings
  encryptionSettings.password = encryptionWord;
  encryptionSettings.encryptEnabled = encryptMessages;
  localStorage.setItem("fuwaEncryptionPassword", encryptionWord);
  localStorage.setItem("fuwaEncryptEnabled", encryptMessages.toString());

  closeSettingsModal();
}

// Close modal on background click
document.getElementById("settingsModal").addEventListener("click", (e) => {
  if (e.target.id === "settingsModal") {
    closeSettingsModal();
  }
});

function getDefaultPfp(name) {
  const defaultPfps = [
    "default.webp",
  ];
  return defaultPfps[Math.floor(Math.random() * defaultPfps.length)];
}

// Command system
const commands = {
  "/help": function () {
    const helpText = [
 "[color=#ff0000]&nbsp;&nbsp; _____      _____[/color]<br>",
 "[color=#ff0000]&nbsp;/ _ \ \ /\ / / _ \<br>[/color]",
 "[color=#ff0000]| (_) \ V  V | (_) |<br>[/color]",
 "[color=#ff0000]&nbsp;&nbsp;\___/ \_/\_/ \___/<br>[/color]",

      "[color=#ff0000]₊˚⊹ ᰔ[/color][color=#ff7f00]₊˚⊹ ᰔ[/color][color=#ffff00]₊˚⊹ ᰔ[/color][color=#00ff00]₊˚⊹ ᰔ[/color][color=#0000ff]₊˚⊹ ᰔ[/color][color=#4b0082]₊˚⊹ ᰔ[/color][color=#8b00ff]₊˚⊹ ᰔ[/color]",
      "[b][color=purple]         ☘️ AVAILABLE COMMANDS[/color][/b]",
      "[color=#ff0000]₊˚⊹ ᰔ[/color][color=#ff7f00]₊˚⊹ ᰔ[/color][color=#ffff00]₊˚⊹ ᰔ[/color][color=#00ff00]₊˚⊹ ᰔ[/color][color=#0000ff]₊˚⊹ ᰔ[/color][color=#4b0082]₊˚⊹ ᰔ[/color][color=#8b00ff]₊˚⊹ ᰔ[/color]<br>",
      "",
      "[b][color=#7fff00] 🎲 GAMES & FUN [/color][/b]",
      "<br>",
      "[b][color=#9933ff]/roll[/color][/b]",
      "  [color=#00aa00]➜[/color] roll a dice (default: 6 sides)",
      "  [color=red]###example### :[/color] [i]/roll 20[/i]",
      "<br>",
      "[b][color=#9933ff]/grow[/color][/b]",
      "  [color=#00aa00]➜[/color] test your luck with random sizes!",
      "  [color=red]###example### :[/color] [i]/grow[/i]",
      "<br>",
      "[b][color=#9933ff]/rps[/color][/b] [i][color=purple]<rock|paper|scissors>[/color][/i]",
      "  [color=#00aa00]➜[/color] play rock paper scissors vs bot",
      "  [color=red]###example### :[/color] [i]/rps rock[/i]<br>",
      "",
      "[b][color=#9933ff]/ttt[/color][/b] [i][color=purple]<1-9>[/color][/i]",
      "  [color=#00aa00]➜[/color] play tic-tac-toe (positions 1-9)",
      "  [color=red]###example### :[/color] [i]/ttt 5[/i]<br>",
      "",
      "[b][color=#9933ff]/flip[/color][/b]",
      "  [color=#00aa00]➜[/color] flip a coin (heads or tails)",
      "  [color=red]###example### :[/color] [i]/flip[/i]",
      "<br>",
      "[b][color=#9933ff]/8ball[/color][/b] [i][color=purple]<question>[/color][/i]",
      "  [color=#00aa00]➜[/color] ask the Magic 8-Ball anything",
      "  [color=red]###example### :[/color] [i]/8ball Will I win?[/i]",
      "<br>",
      "[b][color=#9933ff]/slots[/color][/b]",
      "  [color=#00aa00]➜[/color] try your luck on the slot machine!",
      "  [color=red]###example### :[/color] [i]/slots[/i]",
      "<br>",
      "[b][color=#7fff00]🔧 UTILITIES [/color][/b]",
      "<br>",
      "[b][color=#9933ff]/roll[/color][/b] [i][color=purple]<min> <max>[/color][/i]",
      "  [color=#00aa00]➜[/color] generate random number in range",
      "  [color=red]###example### :[/color] [i]/random 1 100[/i]",
      "<br>",
      "[b][color=#9933ff]/time[/color][/b]",
      "  [color=#00aa00]➜[/color] Display current date and time",
      "  [color=red]###example### :[/color] [i]/time[/i]",
      "<br>",
      "[b][color=#9933ff]/calc[/color][/b] [i][color=purple]<expression>[/color][/i]",
      "  [color=#00aa00]➜[/color] calculate mathematical expressions",
      "  [color=red]###example### :[/color] [i]/calc 5 + 3 * 2[/i]",
      "<br>",
      "[b][color=#9933ff]/ascii[/color][/b]",
      "  [color=#00aa00]➜[/color] toggle ASCII character animations",
      "  [color=red]###example### :[/color] [i]/ascii[/i]",
      "<br>",
      "[b][color=#9933ff]/status[/color][/b] [i][color=purple]<online|away|dnd|idle>[/color][/i]",
      "  [color=#00aa00]➜[/color] set your online status mode",
      "  [color=red]###example### :[/color] [i]/status away[/i]",
      "<br>",
      "[b][color=#9933ff]/shrug[/color][/b]",
      "  [color=#00aa00]➜[/color] send the classic shrug emoticon",
      "  [color=red]###example### :[/color] [i]/shrug[/i]",
      "<br>",
      "[b][color=#9933ff]/tableflip[/color][/b]",
      "  [color=#00aa00]➜[/color] express your frustration dramatically",
      "  [color=red]###example### :[/color] [i]/tableflip[/i]",
      "<br>",
      "[b][color=#9933ff]/veesays[/color][/b] [i][color=purple]<message>[/color][/i]",
      "  [color=#00aa00]➜[/color] cute ASCII character says your message",
      "  [color=red]###example### :[/color] [i]/veesays Hello everyone![/i]",
      "<br>",
      "[b][color=#7fff00]ℹ️ INFO & HELP [/color][/b]",
      "<br>",
      "[b][color=#9933ff]/help[/color][/b]",
      "  [color=#00aa00]➜[/color] show this help menu",
      "  [color=red]###example### :[/color] [i]/help[/i]",
      "<br>",
      "[b][color=#9933ff]/about[/color][/b]",
      "  [color=#00aa00]➜[/color] learn about owo chatroom",
      "  [color=red]###example### :[/color] [i]/about[/i]",
      "<br><br>",
      "[color=#0066cc]<hr style='border: 0; border-top: 2px dashed hotpink;'><br>[/color]",
      "///operator//////////////////////////////////////<br>",
      "//&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;//<br>",
      "//  [ vee - owner     &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;]&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; //<br>",
      "//  [ email - vee@child.pizza] &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; //<br>",
      "//  [&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;]&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; //<br>",
      "//  [&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;BQ84r2TbaFwctH5sK7SJ1weTJG2qQRF ]&nbsp;&nbsp; //<br>",
      "//&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;//<br>",
      "///donate////////////////////////////////////////<br>",
      "//&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;//<br>",
      "//  [ darkpassenger ] [ alien ] [ Atlantis ] &nbsp;&nbsp; //<br>",
      "//  [ diego ] [ kb ] [ ninja ] [ DruG ]      &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; //<br>",
      "//&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;//<br>",
      "/////////////////////////////////////////////////<br> ",
      "[i][color=white]<span style='background:linear-gradient(90deg, red, orange, yellow, green, blue, indigo, violet)'>Tip: Commands are case-insensitive!</span>[/color][/i]"
    ];
    return helpText.join('\n');
  },
  "/roll": function (args) {
    const sides = parseInt(args[0]) || 6;
    const result = Math.floor(Math.random() * sides) + 1;
    return (
      "[i][color=#ff6600]Rolled a " +
      sides +
      "-sided dice: " +
      result +
      "[/color][/i]"
    );
  },
  "/grow": function () {
    const sizes = [
      "tiny",
      "small",
      "average",
      "above average",
      "large",
      "huge",
      "MASSIVE",
    ];
    const result = sizes[Math.floor(Math.random() * sizes.length)];
    return "[i][color=#ff1493]Your size is: " + result + "[/color][/i]";
  },
  "/rps": function (args) {
    const choices = ["rock", "paper", "scissors"];
    const userChoice = (args[0] || "").toLowerCase();

    if (!choices.includes(userChoice)) {
      return "[i][color=#ff0000]Invalid choice! Use: /rps <rock|paper|scissors>[/color][/i]";
    }

    const botChoice = choices[Math.floor(Math.random() * 3)];
    let result = "";

    if (userChoice === botChoice) {
      result = "It's a tie!";
    } else if (
      (userChoice === "rock" && botChoice === "scissors") ||
      (userChoice === "paper" && botChoice === "rock") ||
      (userChoice === "scissors" && botChoice === "paper")
    ) {
      result = "You win!";
    } else {
      result = "You lose!";
    }

    return (
      "[i][color=#9933ff]" +
      userChoice +
      " vs " +
      botChoice +
      " - " +
      result +
      "[/color][/i]"
    );
  },
  "/ttt": function (args) {
    const pos = parseInt(args[0]);
    if (!pos || pos < 1 || pos > 9) {
      return (
        "[i][color=#ff0000]Invalid position! Use /ttt <1-9>\n" +
        "1 | 2 | 3\n" +
        "4 | 5 | 6\n" +
        "7 | 8 | 9[/color][/i]"
      );
    }

    const board = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
    board[pos - 1] = "X";

    const available = [];
    for (let i = 0; i < 9; i++) {
      if (board[i] !== "X" && board[i] !== "O") {
        available.push(i);
      }
    }

    if (available.length > 0) {
      const botMove = available[Math.floor(Math.random() * available.length)];
      board[botMove] = "O";
    }

    return (
      "[i][color=#00aa00]Tic-Tac-Toe:\n" +
      board[0] +
      " | " +
      board[1] +
      " | " +
      board[2] +
      "\n" +
      board[3] +
      " | " +
      board[4] +
      " | " +
      board[5] +
      "\n" +
      board[6] +
      " | " +
      board[7] +
      " | " +
      board[8] +
      "[/color][/i]"
    );
  },
  "/flip": function () {
    const result = Math.random() < 0.5 ? "Heads" : "Tails";
    return "[i][color=#ffa500]Coin flip: " + result + "[/color][/i]";
  },
  "/8ball": function (args) {
    if (args.length === 0) {
      return "[i][color=#ff0000]Ask a question! Use: /8ball <question>[/color][/i]";
    }

    const responses = [
      "It is certain",
      "It is decidedly so",
      "Without a doubt",
      "Yes definitely",
      "You may rely on it",
      "As I see it, yes",
      "Most likely",
      "Outlook good",
      "Yes",
      "Signs point to yes",
      "Reply hazy, try again",
      "Ask again later",
      "Better not tell you now",
      "Cannot predict now",
      "Concentrate and ask again",
      "Don't count on it",
      "My reply is no",
      "My sources say no",
      "Outlook not so good",
      "Very doubtful",
    ];

    const result = responses[Math.floor(Math.random() * responses.length)];
    return "[i][color=#9370db]Magic 8-Ball says: " + result + "[/color][/i]";
  },
  "/slots": function () {
    const symbols = ["🍒", "🍋", "🍊", "🍇", "💎", "7️⃣"];
    const reel1 = symbols[Math.floor(Math.random() * symbols.length)];
    const reel2 = symbols[Math.floor(Math.random() * symbols.length)];
    const reel3 = symbols[Math.floor(Math.random() * symbols.length)];

    let result = "";
    if (reel1 === reel2 && reel2 === reel3) {
      result = "JACKPOT! You won big!";
    } else if (reel1 === reel2 || reel2 === reel3 || reel1 === reel3) {
      result = "Small win!";
    } else {
      result = "No match, try again!";
    }

    return (
      "[i][color=#ff69b4]" +
      reel1 +
      " | " +
      reel2 +
      " | " +
      reel3 +
      "\n" +
      result +
      "[/color][/i]"
    );
  },
  "/random": function (args) {
    const min = parseInt(args[0]) || 1;
    const max = parseInt(args[1]) || 100;

    if (min >= max) {
      return "[i][color=#ff0000]Invalid range! Use: /random <min> <max>[/color][/i]";
    }

    const result = Math.floor(Math.random() * (max - min + 1)) + min;
    return (
      "[i][color=#00ced1]Random number between " +
      min +
      " and " +
      max +
      ": " +
      result +
      "[/color][/i]"
    );
  },
  "/search": function (args) {
    if (args.length === 0) {
      return "[i][color=#ff0000]Enter a search query! Use: /search <query>[/color][/i]";
    }

    const query = args.join(" ");
    const searchUrl =
      "https://www.google.com/search?q=" + encodeURIComponent(query);

    return (
      "[i][color=#4285f4]Searching for: [/color][/i]" +
      query +
      "\n" +
      "[url]" +
      searchUrl +
      "[/url]\n" +
      "[i][color=#4285f4]click[/color][/i]"
    );
  },
  "/ascii": function () {
    if (window.asciiAnimation) {
      window.asciiAnimation.toggle();
      return "[i][color=#9370db]ASCII animation toggled[/color][/i]";
    }
    return "[i][color=#ff0000]ASCII animation not loaded[/color][/i]";
  },
  "/status": function (args) {
    const validStatuses = ["online", "away", "dnd", "idle"];
    const newStatus = (args[0] || "").toLowerCase();

    if (!validStatuses.includes(newStatus)) {
      return "[i][color=#ff0000]Invalid status! Use: /status <online|away|dnd|idle>[/color][/i]";
    }

    userProfile.status = newStatus;
    localStorage.setItem("fuwaUserStatus", newStatus);

    drone.updateClientData({
      name: userProfile.name,
      color: userProfile.color,
      pfp: userProfile.pfp,
      messageIcon: userProfile.messageIcon,
      nameTheme: userProfile.nameTheme,
      status: userProfile.status,
    });

    updateMembersDOM();

    const statusColors = {
      online: "green",
      away: "yellow",
      dnd: "red",
      idle: "purple"
    };

    return "[i][color=" + statusColors[newStatus] + "]Status changed to: " + newStatus.toUpperCase() + "[/color][/i]";
  },
  "/time": function () {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    return "[i][color=#0066cc]🕐 Current Time:\n" + dateStr + "\n" + timeStr + "[/color][/i]";
  },
  "/calc": function (args) {
    if (args.length === 0) {
      return "[i][color=#ff0000]Usage: /calc <expression>\n###example### : /calc 5 + 3 * 2[/color][/i]";
    }

    try {
      const expression = args.join(" ");
      // Only allow numbers, operators, and parentheses for safety
      if (!/^[\d\s+\-*/.()]+$/.test(expression)) {
        return "[i][color=#ff0000]Error: Only numbers and operators (+, -, *, /, parentheses) allowed[/color][/i]";
      }

      const result = eval(expression);
      return "📟[i][color=#00aa00] " + expression + " = " + result + "[/color][/i]";
    } catch (e) {
      return "[i][color=#ff0000]Error: Invalid expression[/color][/i]";
    }
  },
  "/shrug": function () {
    return "¯\\_(ツ)_/¯";
  },
  "/smile": function () {
    return "<img src='smilies/sm1.gif'>";
  },
  "/tableflip": function () {
    return "(╯°□°）╯︵ ┻━┻";
  },
  "/about": function () {
    return (
      "<img src='come-in.gif'><br>"+
      "[b][color=#FF77B4] welcome to owo![/color][/b]\n\n<br>" +
      "\n\n<br>" +
      "[b]rmbr:[/b]\n<br>" +
      "you know those chat apps with too many features?<br>"+
      "ye this isnt one of them.<br>"+
      "this app does basically one thing:<br>"+
      "lets u talk to people.<br>"+
      "kewl people.<br>"+
      "just pure old-school chatting with a sprinkle of chaos.<br>"+
      "enjoy. or dont.idc im not ur mom.\n<br>" +
      "[i]Type /help to see all available commands![/i]<br>"
    );
  },
  "/veesays": function (args) {
    if (args.length === 0) {
      return "[i][color=#ff0000]Usage: /veesays <message>\n###example### : /veesays Hello everyone![/color][/i]";
    }

    const message = args.join(" ");
    const asciiArt = `
⣇⣿⠘⣿⣿⣿⡿⡿⣟⣟⢟⢟⢝⠵⡝⣿⡿⢂⣼⣿⣷⣌⠩⡫⡻⣝⠹⢿⣿⣷<br>
⡆⣿⣆⠱⣝⡵⣝⢅⠙⣿⢕⢕⢕⢕⢝⣥⢒⠅⣿⣿⣿⡿⣳⣌⠪⡪⣡⢑⢝⣇<br>
⡆⣿⣿⣦⠹⣳⣳⣕⢅⠈⢗⢕⢕⢕⢕⢕⢈⢆⠟⠋⠉⠁⠉⠉⠁⠈⠼⢐⢕⢽<br>
⡗⢰⣶⣶⣦⣝⢝⢕⢕⠅⡆⢕⢕⢕⢕⢕⣴⠏⣠⡶⠛⡉⡉⡛⢶⣦⡀⠐⣕⢕<br>
⡝⡄⢻⢟⣿⣿⣷⣕⣕⣅⣿⣔⣕⣵⣵⣿⣿⢠⣿⢠⣮⡈⣌⠨⠅⠹⣷⡀⢱⢕<br>
⡝⡵⠟⠈⢀⣀⣀⡀⠉⢿⣿⣿⣿⣿⣿⣿⣿⣼⣿⢈⡋⠴⢿⡟⣡⡇⣿⡇⡀⢕    ${message}  <br>
⡝⠁⣠⣾⠟⡉⡉⡉⠻⣦⣻⣿⣿⣿⣿⣿⣿⣿⣿⣧⠸⣿⣦⣥⣿⡇⡿⣰⢗⢄<br>
⠁⢰⣿⡏⣴⣌⠈⣌⠡⠈⢻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣬⣉⣉⣁⣄⢖⢕⢕⢕<br>
⡀⢻⣿⡇⢙⠁⠴⢿⡟⣡⡆⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣷⣵⣵⣿<br>
⡻⣄⣻⣿⣌⠘⢿⣷⣥⣿⠇⣿⣿⣿⣿⣿⣿⠛⠻⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿<br>
⣷⢄⠻⣿⣟⠿⠦⠍⠉⣡⣾⣿⣿⣿⣿⣿⣿⢸⣿⣦⠙⣿⣿⣿⣿⣿⣿⣿⣿⠟<br>
⡕⡑⣑⣈⣻⢗⢟⢞⢝⣻⣿⣿⣿⣿⣿⣿⣿⠸⣿⠿⠃⣿⣿⣿⣿⣿⣿⡿⠁⣠<br>
⡝⡵⡈⢟⢕⢕⢕⢕⣵⣿⣿⣿⣿⣿⣿⣿⣿⣿⣶⣶⣿⣿⣿⣿⣿⠿⠋⣀⣈⠙<br>
⡝⡵⡕⡀⠑⠳⠿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⣿⠿⠛⢉⡠⡲⡫⡪⡪⡣ `;

    return "" + asciiArt + "";
  },
};

function sendMessage() {
  // Block sending messages until rules are accepted
  if (!rulesAccepted) {
    alert(" pls accept the rules first.");
    return;
  }

  const value = DOM.input.value.trim();
  if (value === "") {
    return;
  }
  DOM.input.value = "";

  // Check for commands
  if (value.startsWith("/")) {
    const parts = value.split(" ");
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1);

    if (commands[cmd]) {
      const result = commands[cmd](args);

      // Send command result as a system message
      drone.publish({
        room: "observable-room",
        message: JSON.stringify({
          text: result,
          encrypted: false,
          timestamp: Date.now(),
        }),
      });
      return;
    }
  }

  let messageToSend = value;
  let isEncrypted = false;

  // Encrypt message if encryption is enabled and password is set
  if (encryptionSettings.encryptEnabled && encryptionSettings.password) {
    messageToSend = simpleEncrypt(value, encryptionSettings.password);
    isEncrypted = true;
  }

  drone.publish({
    room: "observable-room",
    message: JSON.stringify({
      text: messageToSend,
      encrypted: isEncrypted,
      timestamp: Date.now(),
    }),
  });
}

function createMemberElement(member, isOffline = false) {
  const { name, pfp, status } = member.clientData || member;
  const memberId = member.id;

  // Track join time
  if (!memberJoinTimes[memberId]) {
    memberJoinTimes[memberId] = Date.now();
    memberOnlineTimes[memberId] = 0;
  }

  const el = document.createElement("div");
  el.className = "member-item" + (isOffline ? " offline" : "");
  el.onclick = () => openProfileModal(member);

  const pfpImg = document.createElement("img");
  pfpImg.className = "member-pfp";
  pfpImg.src = pfp || getDefaultPfp();
  pfpImg.onerror = () => {
    pfpImg.src = getDefaultPfp();
  };

  const infoDiv = document.createElement("div");
  infoDiv.className = "member-info";

  const nameEl = document.createElement("div");
  nameEl.className = "member-name";

  const statusDot = document.createElement("span");
  statusDot.className = "status-dot";
  const userStatus = status || "online";

  const statusColors = {
    online: "#00ff00",
    away: "#ffff00",
    dnd: "#ff0000",
    idle: "#9370db"
  };

  statusDot.style.backgroundColor = statusColors[userStatus] || statusColors.online;
  statusDot.style.boxShadow = `0 0 5px ${statusColors[userStatus] || statusColors.online}`;

  nameEl.appendChild(statusDot);
  nameEl.appendChild(document.createTextNode(name || "名無しさん"));

  const timeEl = document.createElement("div");
  timeEl.className = "member-time";

  if (isOffline) {
    const offlineTime = member.lastSeen
      ? Math.floor((Date.now() - member.lastSeen) / 1000)
      : 0;
    const hours = Math.floor(offlineTime / 3600);
    const minutes = Math.floor((offlineTime % 3600) / 60);
    timeEl.textContent = `Offline: ${hours}h ${minutes}m ago`;
  } else {
    const onlineSeconds = memberOnlineTimes[memberId] || 0;
    const hours = Math.floor(onlineSeconds / 3600);
    const minutes = Math.floor((onlineSeconds % 3600) / 60);
    timeEl.textContent = `Online: ${hours}h ${minutes}m`;
  }

  infoDiv.appendChild(nameEl);
  infoDiv.appendChild(timeEl);
  el.appendChild(pfpImg);
  el.appendChild(infoDiv);

  return el;
}

function updateMembersDOM() {
  DOM.userCount.textContent = `${members.length}人`;
  DOM.topMemberCount.textContent = members.length;
  DOM.onlineMembersList.innerHTML = "";
  DOM.offlineMembersList.innerHTML = "";
  members.forEach((member) =>
    DOM.onlineMembersList.appendChild(createMemberElement(member, false)),
  );
  Array.from(offlineMembers.values()).forEach((member) =>
    DOM.offlineMembersList.appendChild(createMemberElement(member, true)),
  );
}

function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `[${year}/${month}/${day} ${hours}:${minutes}:${seconds}]`;
}

function isImageURL(url) {
  return /\.(jpg|jpeg|png|gif|webp|bmp|svg|ico|tiff|tif|apng|avif)$/i.test(url);
}

function isVideoURL(url) {
  return /\.(mp4|webm|ogg|ogv|mov|avi|mkv|flv|wmv|m4v|3gp|mpg|mpeg)$/i.test(
    url,
  );
}

function isAudioURL(url) {
  return /\.(mp3|wav|ogg|oga|m4a|aac|flac|wma|opus|aiff)$/i.test(url);
}

function isPDFURL(url) {
  return /\.pdf$/i.test(url);
}

function shortenURL(url) {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;
    const filename = pathname.split('/').pop();

    if (filename) {
      return `.../${filename}`;
    }
    return url;
  } catch (e) {
    return url;
  }
}

function detectAndRenderMedia(text, isEncrypted) {
  // Try to decrypt if encrypted and we have a password
  if (isEncrypted && encryptionSettings.password) {
    const decrypted = simpleDecrypt(text, encryptionSettings.password);
    // If decryption seems successful (produces readable text), use it
    if (decrypted !== text && !decrypted.includes("")) {
      text = decrypted;
      isEncrypted = false;
    }
  }

  // If still encrypted (no password or wrong password), show as encrypted
  if (isEncrypted) {
    const encryptedNode = document.createElement("span");
    encryptedNode.textContent = "૮₍ • ˕ - ₎♡ [encrypted Message]";
    encryptedNode.style.color = "red";
    encryptedNode.style.fontStyle = "italic";
    return [encryptedNode];
  }

  // Parse BBCode first
  text = parseBBCode(text);

  const urlRegex = /(https?:\/\/[^\s<]+)/g;
  const urls = text.match(urlRegex);

  if (!urls) {
    const textNode = document.createElement("span");
    textNode.innerHTML = text;
    return [textNode];
  }

  const elements = [];
  let lastIndex = 0;

  urls.forEach((url) => {
    const urlIndex = text.indexOf(url, lastIndex);

    // Add text before URL
    if (urlIndex > lastIndex) {
      const textNode = document.createElement("span");
      textNode.innerHTML = text.substring(lastIndex, urlIndex);
      elements.push(textNode);
    }

    // Add the URL as link with shortened display text
    const link = document.createElement("a");
    link.href = url;
    link.textContent = shortenURL(url);
    link.target = "_blank";
    link.style.color = "#0000ff";
    link.style.textDecoration = "underline";
    link.title = url; // Show full URL on hover
    elements.push(link);

    // Add media if it's an image, video, audio, or PDF
    if (isImageURL(url)) {
      const img = document.createElement("img");
      img.src = url;
      img.style.maxWidth = "300px";
      img.style.maxHeight = "300px";
      img.style.display = "block";
      img.style.marginTop = "5px";
      img.style.border = "1px solid #808080";
      elements.push(document.createElement("br"));
      elements.push(img);
    } else if (isVideoURL(url)) {
      const video = document.createElement("video");
      video.src = url;
      video.controls = true;
      video.style.maxWidth = "400px";
      video.style.maxHeight = "300px";
      video.style.display = "block";
      video.style.marginTop = "5px";
      video.style.border = "1px solid #808080";
      elements.push(document.createElement("br"));
      elements.push(video);
    } else if (isAudioURL(url)) {
      const audio = document.createElement("audio");
      audio.src = url;
      audio.controls = true;
      audio.style.display = "block";
      audio.style.marginTop = "5px";
      audio.style.maxWidth = "300px";
      elements.push(document.createElement("br"));
      elements.push(audio);
    } else if (isPDFURL(url)) {
      const embed = document.createElement("embed");
      embed.src = url;
      embed.type = "application/pdf";
      embed.style.width = "400px";
      embed.style.height = "300px";
      embed.style.display = "block";
      embed.style.marginTop = "5px";
      embed.style.border = "1px solid #808080";
      elements.push(document.createElement("br"));
      elements.push(embed);
    }

    lastIndex = urlIndex + url.length;
  });

  // Add remaining text after last URL
  if (lastIndex < text.length) {
    const textNode = document.createElement("span");
    textNode.innerHTML = text.substring(lastIndex);
    elements.push(textNode);
  }

  return elements;
}

function createMessageElement(text, member, timestamp) {
  const { name, messageIcon, nameTheme } = member.clientData;

  const el = document.createElement("div");
  el.className = "message";

  // Generate deterministic message ID shared across all clients
  const messageId = `msg_${member.id}_${timestamp}`;
  el.dataset.messageId = messageId;

  const timeEl = document.createElement("span");
  timeEl.className = "message-time";
  timeEl.textContent = formatTimestamp(timestamp || Date.now());

  const iconEl = document.createElement("span");
  iconEl.className = "message-icon";

  // Use custom icon if it's an image URL or local path, otherwise use emoji/text
  const iconContent = messageIcon || "🗨";
  if (
    iconContent.startsWith("http://") ||
    iconContent.startsWith("https://") ||
    iconContent.startsWith("gif/")
  ) {
    const iconImg = document.createElement("img");
    iconImg.src = iconContent;
    iconImg.style.width = "16px";
    iconImg.style.height = "16px";
    iconImg.style.objectFit = "cover";
    iconImg.style.verticalAlign = "middle";
    iconEl.appendChild(iconImg);
  } else {
    iconEl.textContent = iconContent;
  }

  const nameEl = document.createElement("span");
  nameEl.className = "message-name";
  const displayName = (name || "名無しさん") + "さん";
  nameEl.textContent = displayName;

  // Apply name theme
  const theme = nameTheme || "default";
  if (theme === "rainbow") {
    nameEl.style.background =
      "linear-gradient(to right, red, orange, yellow, green, blue, indigo, violet)";
    nameEl.style.webkitBackgroundClip = "text";
    nameEl.style.backgroundClip = "text";
    nameEl.style.webkitTextFillColor = "transparent";
    nameEl.style.fontWeight = "bold";
  } else if (theme !== "default") {
    nameEl.style.color = theme;
  }

  const separator = document.createElement("span");
  separator.textContent = ": ";

  const messageText = document.createElement("span");
  messageText.className = "message-text";

  // Parse message if it's JSON (new format with encryption info)
  let actualText = text;
  let isEncrypted = false;
  try {
    const parsed = JSON.parse(text);
    if (parsed.text !== undefined) {
      actualText = parsed.text;
      isEncrypted = parsed.encrypted || false;
    }
  } catch (e) {
    // Not JSON, use as-is
  }

  // Render media content
  const mediaElements = detectAndRenderMedia(actualText, isEncrypted);
  mediaElements.forEach((element) => {
    messageText.appendChild(element);
  });

  el.appendChild(timeEl);
  el.appendChild(iconEl);
  el.appendChild(nameEl);
  el.appendChild(separator);
  el.appendChild(messageText);

  return el;
}

function addMessageToListDOM(text, member, timestamp) {
  const el = DOM.messages;
  const wasBottom = el.scrollHeight - el.scrollTop === el.clientHeight;
  el.appendChild(createMessageElement(text, member, timestamp));
  if (wasBottom) {
    el.scrollTop = el.scrollHeight;
  }
}

// Add system notification (join/leave messages)
function addSystemNotification(text, color) {
  const el = DOM.messages;
  const wasBottom = el.scrollHeight - el.scrollTop === el.clientHeight;

  const notificationEl = document.createElement("div");
  notificationEl.className = "message system-notification";
  notificationEl.style.fontStyle = "italic";
  notificationEl.style.color = color;
  notificationEl.style.marginBottom = "2px";
  notificationEl.textContent = text;

  el.appendChild(notificationEl);

  if (wasBottom) {
    el.scrollTop = el.scrollHeight;
  }
}

// Profile modal functions
function openProfileModal(member) {
  const modal = document.getElementById("profileModal");
  const overlay = document.getElementById("profileOverlay");
  const { name, pfp } = member.clientData;
  const memberId = member.id;

  document.getElementById("profileModalTitle").textContent =
    name || "名無しさん";
  document.getElementById("profileUsername").textContent = name || "名無しさん";

  const pfpElement = document.getElementById("profileMainPic");
  pfpElement.src = pfp || getDefaultPfp();
  pfpElement.onerror = () => {
    pfpElement.src = getDefaultPfp();
  };

  const onlineSeconds = memberOnlineTimes[memberId] || 0;
  const hours = Math.floor(onlineSeconds / 3600);
  const minutes = Math.floor((onlineSeconds % 3600) / 60);
  document.getElementById("profileOnlineTime").textContent =
    `Online: ${hours}h ${minutes}m`;

  const joinDate = memberJoinTimes[memberId]
    ? new Date(memberJoinTimes[memberId]).toLocaleString()
    : "Just now";
  document.getElementById("profileJoinTime").textContent =
    `Joined: ${joinDate}`;

  modal.style.display = "block";
  overlay.style.display = "block";
}

function closeProfileModal() {
  document.getElementById("profileModal").style.display = "none";
  document.getElementById("profileOverlay").style.display = "none";
}

// Close modal when clicking overlay
document
  .getElementById("profileOverlay")
  .addEventListener("click", closeProfileModal);

// ============== NEW FEATURES ==============

// Settings for new features
let appSettings = {
  darkMode: localStorage.getItem("fuwaDarkMode") === "true",
  soundEnabled: localStorage.getItem("fuwaSoundEnabled") === "true",
  userSearchQuery: "",
  userSortMode: "name",
};

// Dark mode and sound settings removed

// ========== GIF PICKER (EMOJI REPLACEMENT) ==========
const emojiPickerEl = document.getElementById("emojiPicker");
const emojiPickerBtn = document.getElementById("emojiPickerBtn");

// Function to load GIFs from the gif folder
async function loadGifs() {
  try {
    const response = await fetch("gifs.json");
    const gifs = await response.json();

    availableGifs = gifs.filter((g) => g); // Remove empty strings

    console.log(`🎨 Loaded ${availableGifs.length} GIFs from folder!`);

    // Set random GIF as default message icon if not already set from localStorage
    if (
      !localStorage.getItem("fuwaMessageIcon") ||
      userProfile.messageIcon === "🗨"
    ) {
      userProfile.messageIcon = getRandomGif();
      localStorage.setItem("fuwaMessageIcon", userProfile.messageIcon);
      console.log(
        `✨ Set random GIF as message icon: ${userProfile.messageIcon}`,
      );
    }

    // Populate GIF picker with first 200 GIFs (for performance)
    populateGifPicker();
  } catch (error) {
    console.error("Failed to load GIFs:", error);
    // Fallback: use a predefined list of some GIFs
    availableGifs = ["gif/012FX6N.gif", "gif/02KxL7R.gif", "gif/03BmmOg.gif"];
    populateGifPicker();
  }
}

// Populate GIF picker with images
function populateGifPicker() {
  emojiPickerEl.innerHTML = "";
  const gifsToShow = availableGifs.slice(0, 200); // Show first 200 for performance

  gifsToShow.forEach((gifPath) => {
    const img = document.createElement("img");
    img.src = gifPath;
    img.style.width = "32px";
    img.style.height = "32px";
    img.style.objectFit = "cover";
    img.style.cursor = "pointer";
    img.style.border = "1px solid transparent";
    img.onclick = () => {
      const textarea = DOM.input;
      const cursorPos = textarea.selectionStart;
      const textBefore = textarea.value.substring(0, cursorPos);
      const textAfter = textarea.value.substring(textarea.selectionEnd);
      // Insert the GIF as a relative path
      textarea.value = textBefore + gifPath + " " + textAfter;
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd =
        cursorPos + gifPath.length + 1;
      emojiPickerEl.style.display = "none";
    };
    img.onmouseover = () => {
      img.style.border = "1px solid #808080";
      img.style.background = "#e0e0e0";
    };
    img.onmouseout = () => {
      img.style.border = "1px solid transparent";
      img.style.background = "transparent";
    };
    emojiPickerEl.appendChild(img);
  });
}

// Load GIFs on page load
loadGifs();

// Toggle emoji picker
emojiPickerBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  e.preventDefault(); // Prevent default button behavior if any
  const isVisible = emojiPickerEl.style.display === "block";
  emojiPickerEl.style.display = isVisible ? "none" : "block";
});

// Close emoji picker when clicking outside
document.addEventListener("click", (e) => {
  if (emojiPickerEl && emojiPickerEl.style.display === "block" && !emojiPickerEl.contains(e.target) && e.target !== emojiPickerBtn) {
    emojiPickerEl.style.display = "none";
  }
});

// ========== USER SEARCH & SORT ==========
const userSearchInput = document.getElementById("userSearch");
const userSortSelect = document.getElementById("userSort");

userSearchInput.addEventListener("input", (e) => {
  appSettings.userSearchQuery = e.target.value.toLowerCase();
  updateMembersDOM();
});

userSortSelect.addEventListener("change", (e) => {
  appSettings.userSortMode = e.target.value;
  updateMembersDOM();
});

// Override updateMembersDOM to include search and sort
const originalUpdateMembersDOM = updateMembersDOM;
updateMembersDOM = function () {
  let filteredMembers = [...members];
  let filteredOffline = Array.from(offlineMembers.values());

  // Apply search filter
  if (appSettings.userSearchQuery) {
    filteredMembers = filteredMembers.filter((member) => {
      const name = (member.clientData.name || "名無しさん").toLowerCase();
      return name.includes(appSettings.userSearchQuery);
    });

    filteredOffline = filteredOffline.filter((member) => {
      const name = (member.name || "名無しさん").toLowerCase();
      return name.includes(appSettings.userSearchQuery);
    });
  }

  // Apply sorting
  const sortFunction = (a, b) => {
    if (appSettings.userSortMode === "name") {
      const nameA = ((a.clientData || a).name || "名無しさん").toLowerCase();
      const nameB = ((b.clientData || b).name || "名無しさん").toLowerCase();
      return nameA.localeCompare(nameB);
    } else if (appSettings.userSortMode === "time") {
      const timeA = memberJoinTimes[a.id] || 0;
      const timeB = memberJoinTimes[b.id] || 0;
      return timeB - timeA;
    } else if (appSettings.userSortMode === "online") {
      const timeA = memberOnlineTimes[a.id] || 0;
      const timeB = memberOnlineTimes[b.id] || 0;
      return timeB - timeA;
    }
    return 0;
  };

  filteredMembers.sort(sortFunction);
  filteredOffline.sort((a, b) => {
    if (appSettings.userSortMode === "name") {
      const nameA = (a.name || "名無しさん").toLowerCase();
      const nameB = (b.name || "名無しさん").toLowerCase();
      return nameA.localeCompare(nameB);
    }
    return (b.lastSeen || 0) - (a.lastSeen || 0);
  });

  const totalUsers = filteredMembers.length + filteredOffline.length;
  DOM.userCount.textContent = `${filteredMembers.length}/${totalUsers}人`;
  DOM.topMemberCount.textContent = filteredMembers.length;

  // Render online members
  DOM.onlineMembersList.innerHTML = "";
  filteredMembers.forEach((member) =>
    DOM.onlineMembersList.appendChild(createMemberElement(member, false)),
  );

  // Render offline members
  DOM.offlineMembersList.innerHTML = "";
  filteredOffline.forEach((member) =>
    DOM.offlineMembersList.appendChild(createMemberElement(member, true)),
  );
};

// ========== CLEAR CHAT ==========
const clearChatBtn = document.getElementById("clearChatBtn");
if (clearChatBtn) {
  clearChatBtn.addEventListener("click", () => {
    if (confirm("Clear all chat history? This cannot be undone.")) {
      localStorage.removeItem("fuwaMessageHistory");
      DOM.messages.innerHTML = "";
    }
  });
}

function playNotificationSound() {
  if (!appSettings.soundEnabled) return;

  // Create a simple beep sound using Web Audio API
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.frequency.value = 800;
  oscillator.type = "sine";

  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(
    0.01,
    audioContext.currentTime + 0.1,
  );

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.1);
}

function playMentionSound() {
  const audio = new Audio('https://cdn.uppbeat.io/audio-files/13a6d3c9e914de5ab3fb451786993718/df2087dc001a9ba0c1098bd2a1c60e37/44aef6035d8b56d1b78033d610b4f1b7/STREAMING-alert-positive-chime-smartsound-fx-1-00-01.mp3');
  audio.volume = 0.5;
  audio.play().catch(err => console.log('Audio playback failed:', err));
}

// Show mention notification
function showMentionNotification(senderName, messageText) {
  // Create notification element
  const notification = document.createElement("div");
  notification.style.position = "fixed";
  notification.style.top = "20px";
  notification.style.right = "20px";
  notification.style.background =
    "linear-gradient(to bottom,rgb(255, 187, 244),rgb(255, 97, 194))";
  notification.style.color = "#fff";
  notification.style.padding = "15px 20px";
  notification.style.borderRadius = "8px";
  notification.style.border = "2px solid #fff";
  notification.style.boxShadow = "4px 4px 12px rgba(0, 0, 0, 0.4)";
  notification.style.zIndex = "10001";
  notification.style.maxWidth = "300px";
  notification.style.fontSize = "12px";
  notification.style.fontFamily = '"MS UI Gothic", sans-serif';
  notification.style.cursor = "pointer";
  notification.style.animation = "slideIn 0.3s ease-out";

  // Extract mention text (first 100 chars)
  const displayText =
    messageText.length > 100
      ? messageText.substring(0, 100) + "..."
      : messageText;

  notification.innerHTML = `
    <div style="font-weight: bold; margin-bottom: 5px;">:3 ${senderName} mentioned you!</div>
    <div style="font-size: 11px; opacity: 0.9;">${displayText.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</div>
  `;

  // Click to dismiss
  notification.onclick = () => {
    notification.remove();
  };

  document.body.appendChild(notification);

  // Auto-remove after 5 seconds
  setTimeout(() => {
    if (notification.parentNode) {
      notification.style.animation = "slideOut 0.3s ease-out";
      setTimeout(() => notification.remove(), 300);
    }
  }, 5000);
}

// ========== TYPING INDICATORS ==========
const typingIndicatorEl = document.getElementById("typingIndicator");

DOM.input.addEventListener("input", () => {
  if (!isTyping) {
    isTyping = true;
    drone.publish({
      room: "observable-room",
      message: JSON.stringify({
        type: "typing",
        userId: drone.clientId,
      }),
    });
  }

  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => {
    isTyping = false;
    drone.publish({
      room: "observable-room",
      message: JSON.stringify({
        type: "stopTyping",
        userId: drone.clientId,
      }),
    });
  }, 2000);
});

// Update typing indicator display
function updateTypingIndicator() {
  const typingArray = Array.from(typingUsers);
  if (typingArray.length === 0) {
    typingIndicatorEl.textContent = "";
  } else if (typingArray.length === 1) {
    typingIndicatorEl.textContent = `${typingArray[0]} is typing...`;
  } else if (typingArray.length === 2) {
    typingIndicatorEl.textContent = `${typingArray[0]} and ${typingArray[1]} are typing...`;
  } else {
    typingIndicatorEl.textContent = `${typingArray[0]} and ${typingArray.length - 1} others are typing...`;
  }
}

// Handle typing events and enhanced room connection
drone.on("open", (error) => {
  if (error) {
    return console.error(error);
  }
  console.log("Successfully connected to StolenServer");

  room = drone.subscribe("observable-room");
  room.on("open", (error) => {
    if (error) {
      return console.error(error);
    }
    console.log("Successfully joined the Stolen-room");
    loadMessageHistory();
  });

  room.on("members", (m) => {
    members = m;
    updateMembersDOM();
  });

  room.on("member_join", (member) => {
    members.push(member);
    updateMembersDOM();

    // Show join notification
    const userName = member.clientData.name || "名無しさん";
    addSystemNotification(`*** ${userName} has joined the chat.`, "#00aa00");
  });

  room.on("member_leave", ({ id }) => {
    const index = members.findIndex((member) => member.id === id);
    if (index !== -1) {
      const member = members[index];
      const userName = member.clientData.name || "名無しさん";

      // Store as offline member
      offlineMembers.set(id, {
        id: id,
        name: member.clientData.name,
        pfp: member.clientData.pfp,
        messageIcon: member.clientData.messageIcon,
        nameTheme: member.clientData.nameTheme,
        lastSeen: Date.now(),
        clientData: member.clientData,
      });

      typingUsers.delete(userName);
      updateTypingIndicator();
      members.splice(index, 1);
      updateMembersDOM();

      // Show leave notification
      addSystemNotification(`*** ${userName} has left the chat.`, "#aa00aa");
    }
  });

  room.on("data", (text, member) => {
    if (member) {
      try {
        const data = JSON.parse(text);

        if (data.type === "typing" && data.userId !== drone.clientId) {
          const userName = member.clientData.name || "名無しさん";
          typingUsers.add(userName);
          updateTypingIndicator();
        } else if (
          data.type === "stopTyping" &&
          data.userId !== drone.clientId
        ) {
          const userName = member.clientData.name || "名無しさん";
          typingUsers.delete(userName);
          updateTypingIndicator();
        } else if (
          data.type === "historySync" &&
          data.history &&
          member.id !== drone.clientId
        ) {
          // Sync history from other users
          syncHistoryFromBroadcast(data.history);
        } else if (data.text !== undefined) {
          // Regular message with canonical timestamp
          const timestamp = data.timestamp || Date.now();
          addMessageToListDOM(text, member, timestamp);
          saveMessageToHistory(text, member, timestamp);

          // Check if current user is mentioned or @everyone is used
          const currentUserName = userProfile.name || "名無しさん";
          const messageText = data.text || text;
          const mentionRegex = new RegExp(
            `@${currentUserName}(?![a-zA-Z0-9_])`,
            "i",
          );
          const isMentioned = mentionRegex.test(messageText);
          const isEveryoneMention = /@everyone/.test(messageText);

          // Play sound for new messages (not from self)
          if (member.id !== drone.clientId) {
            playNotificationSound();

            // Show notification and play sound if mentioned or @everyone
            if (isMentioned || isEveryoneMention) {
              const notificationText = isEveryoneMention 
                ? "@everyone - " + messageText 
                : messageText;
              showMentionNotification(
                member.clientData.name || "名無しさん",
                notificationText,
              );
              playMentionSound(); // Play mention sound
            }
          }

          // Remove typing indicator for this user
          const userName = member.clientData.name || "名無しさん";
          typingUsers.delete(userName);
          updateTypingIndicator();
        }
      } catch (e) {
        // Not JSON, treat as regular message (legacy format)
        const timestamp = Date.now();
        addMessageToListDOM(text, member, timestamp);
        saveMessageToHistory(text, member, timestamp);

        if (member.id !== drone.clientId) {
          playNotificationSound();
        }
      }
    }
  });
});

// ========== MESSAGE SEARCH ==========
const searchPanel = document.getElementById("searchPanel");
const searchToggleBtn = document.getElementById("searchToggleBtn");
const closeSearchBtn = document.getElementById("closeSearchBtn");
const messageSearchInput = document.getElementById("messageSearchInput");
const searchFromUser = document.getElementById("searchFromUser");
const searchUserName = document.getElementById("searchUserName");
const searchResults = document.getElementById("searchResults");

let allMessages = []; // Store all messages for searching

// Toggle search panel
function toggleSearchPanel() {
  searchPanel.classList.toggle("active");
}

searchToggleBtn.addEventListener("click", toggleSearchPanel);
closeSearchBtn.addEventListener("click", () => {
  searchPanel.classList.remove("active");
});

// Show/hide user name input
searchFromUser.addEventListener("change", (e) => {
  searchUserName.style.display = e.target.checked ? "block" : "none";
  if (e.target.checked) {
    searchUserName.focus();
  }
  performSearch();
});

// Search on input
messageSearchInput.addEventListener("input", performSearch);
searchUserName.addEventListener("input", performSearch);

function performSearch() {
  const query = messageSearchInput.value.trim().toLowerCase();
  const filterByUser = searchFromUser.checked;
  const userName = searchUserName.value.trim().toLowerCase();

  if (!query && !filterByUser) {
    searchResults.innerHTML =
      '<div class="search-placeholder">Type to search messages...</div>';
    return;
  }

  // Filter messages
  let filtered = allMessages;

  if (filterByUser && userName) {
    filtered = filtered.filter((msg) => {
      const msgUserName = (
        msg.member.clientData.name || "名無しさん"
      ).toLowerCase();
      return msgUserName.includes(userName);
    });
  }

  if (query) {
    filtered = filtered.filter((msg) => {
      const text = msg.text.toLowerCase();
      return text.includes(query);
    });
  }

  // Display results
  if (filtered.length === 0) {
    searchResults.innerHTML =
      '<div class="search-placeholder">No messages found</div>';
    return;
  }

  searchResults.innerHTML = "";
  filtered.reverse().forEach((msg) => {
    const resultItem = createSearchResultItem(msg, query);
    searchResults.appendChild(resultItem);
  });
}

function createSearchResultItem(msg, query) {
  const div = document.createElement("div");
  div.className = "search-result-item";

  const header = document.createElement("div");
  header.className = "search-result-header";

  // Add profile picture
  const pfpImg = document.createElement("img");
  pfpImg.className = "search-result-user-pic";
  pfpImg.src = msg.member.clientData.pfp || getDefaultPfp();
  pfpImg.onerror = () => {
    pfpImg.src = getDefaultPfp();
  };

  const user = document.createElement("span");
  user.className = "search-result-user";
  user.textContent = msg.member.clientData.name || "名無しさん";

  const time = document.createElement("span");
  time.className = "search-result-time";
  time.textContent = formatTimestamp(msg.timestamp);

  header.appendChild(pfpImg);
  header.appendChild(user);
  header.appendChild(time);

  const textDiv = document.createElement("div");
  textDiv.className = "search-result-text";

  // Highlight search term
  let displayText = msg.text;
  try {
    const parsed = JSON.parse(msg.text);
    if (parsed.text !== undefined) {
      displayText = parsed.text;
    }
  } catch (e) {
    // Not JSON, use as-is
  }

  if (query) {
    const regex = new RegExp(`(${query})`, "gi");
    displayText = displayText.replace(
      regex,
      '<span class="search-highlight">$1</span>',
    );
  }

  textDiv.innerHTML = displayText;

  div.appendChild(header);
  div.appendChild(textDiv);

  // Click to jump to message
  div.addEventListener("click", () => {
    const messageEl = document.querySelector(
      `[data-message-id="msg_${msg.member.id}_${msg.timestamp}"]`,
    );
    if (messageEl) {
      messageEl.scrollIntoView({ behavior: "smooth", block: "center" });
      messageEl.style.background = "#ffff00";
      setTimeout(() => {
        messageEl.style.background = "";
      }, 2000);
    }
  });

  return div;
}

// Store messages for search
function storeMessageForSearch(text, member, timestamp) {
  allMessages.push({ text, member, timestamp });

  // Keep only last 500 messages in memory
  if (allMessages.length > 500) {
    allMessages.shift();
  }
}

// Load stored messages from history
function loadMessagesForSearch() {
  const history = localStorage.getItem("fuwaMessageHistory");
  if (history) {
    try {
      const messages = JSON.parse(history);
      messages.forEach((msg) => {
        allMessages.push({
          text: msg.text,
          member: msg.member,
          timestamp: msg.timestamp,
        });
      });
    } catch (e) {
      console.error("Failed to load message history for search:", e);
    }
  }
}

// ========== ADDITIONAL FEATURES ==========

// Add mention button
const mentionBtn = document.createElement("button");
mentionBtn.textContent = "@";
mentionBtn.className = "format-btn";
mentionBtn.title = "Mention user";
mentionBtn.onclick = () => {
  // Show list of online users to mention
  const userNames = members
    .map((m) => m.clientData.name || "名無しさん")
    .filter((n) => n !== userProfile.name);

  if (userNames.length === 0) {
    alert("No other users online to mention!");
    return;
  }

  const userName = prompt(
    "Enter username to mention:\n\nOnline users: " + userNames.join(", "),
  );
  if (userName) {
    const textarea = DOM.input;
    const cursorPos = textarea.selectionStart;
    const textBefore = textarea.value.substring(0, cursorPos);
    const textAfter = textarea.value.substring(textarea.selectionEnd);
    textarea.value = textBefore + "@" + userName + " " + textAfter;
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd =
      cursorPos + userName.length + 2;
  }
};
document.querySelector(".formatting-toolbar").appendChild(mentionBtn);

// Add quick emoji shortcuts
const quickEmojis = ["🧺", "😂", "🥞", "🍓", "☘️", "🧸"];
quickEmojis.forEach((emoji) => {
  const btn = document.createElement("span");
  btn.textContent = emoji;
  btn.style.cursor = "pointer";
  btn.style.fontSize = "16px";
  btn.style.padding = "2px 4px";
  btn.onclick = () => {
    const textarea = DOM.input;
    const cursorPos = textarea.selectionStart;
    const textBefore = textarea.value.substring(0, cursorPos);
    const textAfter = textarea.value.substring(textarea.selectionEnd);
    textarea.value = textBefore + emoji + textAfter;
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = cursorPos + emoji.length;
  };
  document.querySelector(".formatting-toolbar").appendChild(btn);
});

// Add message timestamp on hover
document.addEventListener("mouseover", (e) => {
  if (e.target.closest(".message")) {
    const messageEl = e.target.closest(".message");
    const timeEl = messageEl.querySelector(".message-time");
    if (timeEl && !messageEl.dataset.hasTooltip) {
      messageEl.dataset.hasTooltip = "true";
      messageEl.title = `Sent at ${timeEl.textContent}`;
    }
  }
});

// Section toggle function for collapsible elements
window.toggleSection = function (sectionId) {
  const section = document.getElementById(sectionId);
  const arrow = document.getElementById(sectionId + "Arrow");

  if (section.classList.contains("collapsed")) {
    section.classList.remove("collapsed");
    arrow.classList.remove("collapsed");
  } else {
    section.classList.add("collapsed");
    arrow.classList.add("collapsed");
  }
};

console.log("🔍 Message search ready!");

// ========== WEBAMP MUSIC PLAYER ==========
let webampInstance = null;

// Track list for Webamp
let track_list = [
  {
    metaData: {
      artist: "GFRIEND",
      title: "Season of Memories"
    },
    url: "https://files.catbox.moe/vc4p9o.mp3",
    duration: 5.322286
  },
  {
    metaData: {
      artist: "Wii Party",
      title: "Time Bomb"
    },
    url: "https://frutigeraeroarchive.org/music/wii_party_time_bomb.mp3",
    duration: 5.322286
  },
  {
    metaData: {
      artist: "Barakamon",
      title: "Opening"
    },
    url: "https://frutigeraeroarchive.org/music/barakamon_op.mp3",
    duration: 5.322286
  },
  {
    metaData: {
      artist: "桜高軽音部",
      title: "Cagayake!GIRLS"
    },
    url: "https://frutigeraeroarchive.org/music/k-on_cagayake_girls.mp3",
    duration: 5.322286
  },
  {
    metaData: {
      artist: "桜高軽音部",
      title: "Fuwa Fuwa Time"
    },
    url: "https://frutigeraeroarchive.org/music/k-on_fuwa_fuwa_time.mp3",
    duration: 5.322286
  }
];

// Initialize Webamp when DOM is ready
function initWebamp() {
  if (typeof Webamp === 'undefined') {
    console.error('Webamp library not loaded');
    return;
  }

  webampInstance = new Webamp({
    initialTracks: track_list,
    initialSkin: {
        url: "sakura.wsz"
    },
    __initialWindowLayout: {
      main: { position: { x: 400, y: 0 } },
      equalizer: { position: { x: 400, y: 116 } },
      playlist: { position: { x: 400, y: 232 }, size: [0, 3] }
    }
  });

  webampInstance.renderWhenReady(document.getElementById('webamp-container'));
}

// Initialize Webamp after page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initWebamp);
} else {
  initWebamp();
}

console.log("🎵 Webamp player ready!");

// Kaomoji/Custom Emoticon Picker System
let customKaomoji = [];

// Load custom kaomoji from localStorage
if (localStorage.getItem("fuwaCustomKaomoji")) {
  try {
    customKaomoji = JSON.parse(localStorage.getItem("fuwaCustomKaomoji"));
  } catch (e) {
    console.error("Failed to load custom kaomoji:", e);
  }
}

// Extensive kaomoji database organized by categories (from kaomoji.org and more)
const kaomojiCategories = {
  "Happy & Joy": [
    "⊹ ᰔ 𐔌՞. .՞𐦯 .", "(｡◕‿◕｡)", "ヽ(´▽`)/", "(◠‿◠)", "(＾▽＾)", "(*^▽^*)", "(✿◠‿◠)",
    "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧", "ヾ(＾∇＾)", "( ´ ▽ ` )", "٩(◕‿◕｡)۶", "(o˘◡˘o)",
    "＼(＾▽＾)／", "╰(*´︶`*)╯", "(づ｡◕‿‿◕｡)づ", "ヽ(>∀<☆)ノ", "o(≧▽≦)o",
    "(☆▽☆)", "(⌒▽⌒)☆", "＼(≧▽≦)／", "ヽ(o^―^o)ﾉ", "(´｡• ᵕ •｡`)",
    "(✧ω✧)", "(◕ᴗ◕✿)", "(*°▽°*)", "(◍•ᴗ•◍)", "✧◝(⁰▿⁰)◜✧", "(｡♥‿♥｡)"
  ],
  "Love & Affection": [
    "♡(˃͈ દ ˂͈ ༝ ✧)", "(｡♥‿♥｡)", "(◍•ᴗ•◍)❤", "♡(ӦｖӦ｡)", "(´∩｡• ᵕ •｡∩`)",
    "(♡-_-♡)", "(づ￣ ³￣)づ", "(⺣◡⺣)♡*", "(/▽＼)", "(｡•//épsilon//•｡)",
    "♥(ˆ⌣ˆԅ)", "(灬º‿º灬)♡", "(´♡‿♡`)", "(°◡°♡)", "ヽ(♡‿♡)ノ", "(◕દ◕)",
    "(✿ ♥‿♥)", "ヽ(♡‿♥)ノ", "(っ˘з(˘⌣˘ )", "♡( ◡‿◡ )", "(´ε｀ )♡"
  ],
  "Sad & Crying": [
    "(╥﹏╥)", "ಥ_ಥ", "(ಥ﹏ಥ)", "(;´༎ຶД༎ຶ`)", "(｡•́︿•̀｡)", "(个_个)", "(╯︵╰,)",
    "( ≧Д≦)", "(つ﹏⊂)", "｡ﾟ(ﾟ´Д｀ﾟ)ﾟ｡", "(ノД`)･ﾟ･｡", "(´；ω；`)", "( ；∀；)",
    "(ToT)", "(T_T)", "(T＿T)", "o(╥﹏╥)o", "(ᗒᗩᗕ)", "｡･ﾟ･(ﾉД`)･ﾟ･｡",
    "(´□｀川)", "(╥ω╥)", "(ノ_<。)", "( ˘︹˘ )", "(。•́︿•̀。)"
  ],
  "Angry & Annoyed": [
    "(╬ಠ益ಠ)", "(ಠ_ಠ)", "(｀Д´)", "(╬ಠ益ಠ)", "(ノಠ益ಠ)ノ彡┻━┻", "(ಠ⌣ಠ)",
    "(¬_¬)", "(｀ε´)", "(ಠ‿ಠ)", "(¬‿¬)", "ಠ_ರೃ", "(눈‸눈)", "(-_-メ)",
    "(҂◡_◡)", "(ﾒ｀ﾛ´)/", "凸(｀⌒´メ)凸", "щ(゜ロ゜щ)", "(ﾉಥ益ಥ)ﾉ",
    "(╯°□°）╯︵ ┻━┻", "┻━┻ ︵ヽ(`Д´)ﾉ︵ ┻━┻", "ヽ(｀⌒´メ)ノ"
  ],
  "Surprise & Shock": [
    "(⊙_☉)", "(°o°)", "(◉_◉)", "Σ(°ロ°)", "Σ(O_O)", "(⊙ω⊙)", "(☉_☉)",
    "(゜-゜)", "⊙▂⊙", "(*ﾟﾛﾟ)", "(⊙.⊙)", "∑(O_O;)", "＼(º □ º l|l)/",
    "ヽ(°〇°)ﾉ", "(ﾟοﾟ人))", "(@_@)", "щ(゜ロ゜щ)", "(⊙_⊙;)", "(-'๏_๏'-)",
    "(✪㉨✪)", "Σ(っ °Д °;)っ", "(ﾟДﾟ)", "（・□・；）", "w(°ｏ°)w"
  ],
  "Confused & Worried": [
    "(・_・ヾ", "(・・?", "ヽ(´ー｀)ノ", "(￣ω￣;)", "┐('～`;)┌", "(・_・;)", "(＾＾ゞ",
    "(－‸ლ)", "(-_-;)", "(ー_ー;)", "(´-ω-`)", "(·.·)", "(•ิ_•ิ)?", "(｡•́︿•̀｡)",
    "(⊙_◎)", "(ーー;)", "(-ω-、)", "(-_-メ)", "(´･_･`)", "(゜-゜)", "┐(￣ヘ￣)┌"
  ],
  "Embarrassed & Shy": [
    "(/ω＼)", "(⁄ ⁄•⁄ω⁄•⁄ ⁄)", "(//▽//)", "(´,,•ω•,,)", "(*ﾉωﾉ)", "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧",
    "(/▽＼)", "(｡•//épsilon//•｡)", "o(////▽////)o", "(๑•́ ₃ •̀๑)", "(〃ﾟ3ﾟ〃)",
    "(*^.^*)", "(*ﾉ∀`*)", "(⁄ ⁄>⁄ ▽ ⁄<⁄ ⁄)", "(灬º‿º灬)", "｡◕‿◕｡",
    "(**/ω＼*)", "(*/▽＼*)", "(っ˘з(˘⌣˘ )"
  ],
  "Cute & Kawaii": [
    "(｡◕‿◕｡)", "(◕ᴗ◕✿)", "(✿◠‿◠)", "(◕‿◕✿)", "ʕ•ᴥ•ʔ", "(´｡• ω •｡`)",
    "(◍•ᴗ•◍)", "✧◝(⁰▿⁰)◜✧", "(｡♥‿♥｡)", "(◕દ◕)", "(✿ ♥‿♥)", "ଘ(੭ˊᵕˋ)੭",
    "(っ˘ω˘ς )", "( ˘ω˘ )", "(｡•́‿•̀｡)", "ฅ(•ㅅ•❀)ฅ", "(=^･ω･^=)", "ฅ^•ﻌ•^ฅ",
    "(๑˃ᴗ˂)ﻭ", "(*ฅ́˘ฅ̀*)", "ଲ(ⓛ ω ⓛ)ଲ", "(｡♥ᴗ♥｡)", "(◕ᴗ◕✿)"
  ],
  "Excited & Energetic": [
    "ヾ(⌐■_■)ノ♪", "♪┏(・o･)┛♪", "┗(･o･)┛♪", "ᕕ( ᐛ )ᕗ", "ヽ(°〇°)ﾉ",
    "＼(≧▽≦)／", "٩(◕‿◕｡)۶", "ヽ(>∀<☆)ノ", "o(≧▽≦)o", "└(★ｏ★)┐",
    "♪ヽ(^^ヽ)♪", "ヾ(´︶`♡)ﾉ", "ヽ(^o^)ρ┳┻┳°σ(^o^)ノ", "ヾ(＾∇＾)",
    "(*ﾟ▽ﾟ*)", "₍₍ ◝(●˙꒳˙●)◜ ₎₎", "(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧", "＼(^ω^＼)"
  ],
  "Cool & Smug": [
    "(⌐■_■)", "( ͡° ͜ʖ ͡°)", "(¬‿¬)", "(☞ﾟヮﾟ)☞", "☜(ﾟヮﾟ☜)", "(￣︶￣)",
    "(︶^︶)", "ᕦ(ò_óˇ)ᕤ", "ᕙ(⇀‸↼‶)ᕗ", "(ಠ‿ಠ)", "(ᵔᴥᵔ)", "(¬º-°)¬",
    "ᕦ(ò_óˇ)ᕤ", "(•̀ᴗ•́)و", "ᕙ(▀̿̿Ĺ̯̿̿▀̿ ̿) ᕗ", "(▀̿Ĺ̯▀̿ ̿)",
    "୧༼ಠ益ಠ༽୨", "(ง'̀-'́)ง", "୧(๑•̀ㅁ•́๑)૭✧"
  ],
  "Thinking & Pondering": [
    "(￣ω￣;)", "( ˘•ω•˘ )", "(´-ω-`)", "(-'๏_๏'-)", "(・_・;)", "(•ิ_•ิ)?",
    "(ー_ー;)", "(·.·)", "(´･_･`)", "(ーー;)", "¯\\_(ツ)_/¯", "┐(￣ヘ￣)┌",
    "(¬_¬ )", "(-.-)Zzz…", "( ˘ω˘ )Zz", "(›´ω`‹ )", "(･ัω･ั)", "(˘･_･˘)",
    "(￣ー￣)", "( ˘︹˘ )", "(ー_ー)", "(´-ω-｀)"
  ],
  "Table Flip & Rage": [
    "(╯°□°）╯︵ ┻━┻", "┻━┻ ︵ヽ(`Д´)ﾉ︵ ┻━┻", "┻━┻ミ＼(≧ﾛ≦＼)", "(ノಠ益ಠ)ノ彡┻━┻",
    "┬─┬ノ( º _ ºノ)", "(ﾉಥ益ಥ)ﾉ ┻━┻", "(/¯◡ ‿ ◡)/¯ ~ ┻━┻", "┻━┻ ︵ ¯\\_(ツ)/¯ ︵ ┻━┻",
    "(╯°Д°）╯︵ /(.□ . \\)", "┻━┻︵ \\(°□°)/ ︵ ┻━┻", "┬──┬ ¯\\_(ツ)", "ʕノ•ᴥ•ʔノ ︵ ┻━┻"
  ],
  "Animals": [
    "ʕ•ᴥ•ʔ", "(◕‿◕)", "ฅ^•ﻌ•^ฅ", "ʕ·ᴥ·ʔ", "(=^･ω･^=)", "ʕ •`ᴥ•´ʔ",
    "ʕ ᵔᴥᵔ ʔ", "(´・ω・｀)", "∪･ω･∪", "Ƹ̵̡Ӝ̵̨̄Ʒ", "⊂((・⊥・))⊃", "<コ:彡",
    "°˖✧◝(⁰▿⁰)◜✧˖°", "ʕ•̫͡•ʕ•̫͡•ʔ•̫͡•ʔ", "ʕっ•ᴥ•ʔっ", "Ƹ̵̡Ӝ̵̨̄Ʒ", "(=🝦 ༝ 🝦=)"
  ],
  "Party & Celebration": [
    "ヽ(´▽｀)/", "＼(^ω^＼)", "ヾ(＾∇＾)", "└(^o^)┘", "ヾ(@⌒ー⌒@)ノ",
    "♪ヽ(^^ヽ)♪", "ヾ(´︶`♡)ﾉ", "ヽ(´∇｀)ﾉ (∇´ヽ)", "♪└|∵|┐♪♪┌|∵|┘♪",
    "♪(┌・。・)┌", "┌(・。・)┘♪", "♪ ┏(＾0＾)┛♪", "♬♫♪◖(●。●)◗♪♫♬",
    "ヾ(⌐■_■)ノ♪", "┏(＾0＾)┛┗(＾0＾) ┓", "(ノ^_^)ノ"
  ],
  "Fighting ": [
    "(ง'̀-'́)ง", "ᕙ(⇀‸↼‶)ᕗ", "ᕦ(ò_óˇ)ᕤ", "(ง •̀_•́)ง", "୧(๑•̀ㅁ•́๑)૭✧",
    "╰(‵□′)╯", "( ︶︿︶)_╭∩╮", "ლ(ಠ益ಠლ)", "(ﾉ°益°)ﾉ", "ლ(｀ー´ლ)",
    "╚(ಠ_ಠ)=┐", "ლ(◉◞౪◟◉ )ლ", "୧(๑•̀ ヮ •́)૭✧", "ᕙ(▀̿̿Ĺ̯̿̿▀̿ ̿) ᕗ"
  ]
};

// Flatten all kaomoji into a single popular list for quick access
const popularKaomoji = Object.values(kaomojiCategories).flat().slice(0, 50);

let currentKaomojiCategory = "Happy & Joy";

function loadKaomojiLists() {
  const customList = document.getElementById("customKaomojiListDropdown");
  const categoriesList = document.getElementById("kaomojiCategoriesListDropdown");

  if (customList) {
    customList.innerHTML = "";
    customKaomoji.forEach((kaomoji, index) => {
      const btn = document.createElement("button");
      btn.textContent = kaomoji;
      btn.style.cssText = "padding: 8px; border: 1px solid #808080; background: #fff; cursor: pointer; font-size: 10px; position: relative; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;";
      btn.onclick = () => insertKaomoji(kaomoji);
      btn.title = "Click to insert";

      const deleteBtn = document.createElement("span");
      deleteBtn.textContent = "×";
      deleteBtn.style.cssText = "position: absolute; top: 2px; right: 4px; color: #ff0000; cursor: pointer; font-size: 12px; font-weight: bold;";
      deleteBtn.onclick = (e) => {
        e.stopPropagation();
        deleteCustomKaomoji(index);
      };

      btn.appendChild(deleteBtn);
      customList.appendChild(btn);
    });

    if (customKaomoji.length === 0) {
      customList.innerHTML = '<div style="padding: 10px; text-align: center; color: #999; font-size: 10px;">No custom kaomoji yet!</div>';
    }
  }

  if (categoriesList) {
    renderKaomojiCategory(currentKaomojiCategory);
  }
}

function renderKaomojiCategory(category) {
  const categoriesList = document.getElementById("kaomojiCategoriesListDropdown");
  const categoryButtons = document.getElementById("kaomojiCategoryButtonsDropdown");

  if (!categoriesList || !categoryButtons) return;

  // Render category buttons
  categoryButtons.innerHTML = "";
  Object.keys(kaomojiCategories).forEach(cat => {
    const btn = document.createElement("button");
    btn.textContent = cat;
    btn.style.cssText = `padding: 4px 8px; border: 1px solid #808080; background: ${cat === category ? '#ff69b4' : '#fff'}; color: ${cat === category ? '#fff' : '#000'}; cursor: pointer; font-size: 9px; margin: 2px; font-weight: ${cat === category ? 'bold' : 'normal'};`;
    btn.onclick = () => {
      currentKaomojiCategory = cat;
      renderKaomojiCategory(cat);
    };
    categoryButtons.appendChild(btn);
  });

  // Render kaomoji for selected category
  categoriesList.innerHTML = "";
  const kaomojis = kaomojiCategories[category] || [];
  kaomojis.forEach(kaomoji => {
    const btn = document.createElement("button");
    btn.textContent = kaomoji;
    btn.style.cssText = "padding: 8px; background: #fff; cursor: pointer; font-size: 9px;";
    btn.onclick = () => insertKaomoji(kaomoji);
    btn.title = "Click to insert";
    categoriesList.appendChild(btn);
  });
}

function insertKaomoji(kaomoji) {
  const input = document.getElementById("messageInput");
  if (input) {
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const text = input.value;
    input.value = text.substring(0, start) + kaomoji + text.substring(end);
    input.focus();
    input.selectionStart = input.selectionEnd = start + kaomoji.length;
  }
}

window.addCustomKaomojiFromDropdown = function() {
  const input = document.getElementById("customKaomojiInput");
  if (input && input.value.trim()) {
    const newKaomoji = input.value.trim();
    if (!customKaomoji.includes(newKaomoji)) {
      customKaomoji.push(newKaomoji);
      localStorage.setItem("fuwaCustomKaomoji", JSON.stringify(customKaomoji));
      loadKaomojiLists();
      input.value = "";
    }
  }
};

function deleteCustomKaomoji(index) {
  customKaomoji.splice(index, 1);
  localStorage.setItem("fuwaCustomKaomoji", JSON.stringify(customKaomoji));
  loadKaomojiLists();
}

window.closeKaomojiDropdown = function() {
  const dropdown = document.getElementById("kaomojiDropdown");
  if (dropdown) {
    dropdown.classList.remove("show");
  }
};

// Kaomoji menu button
const kaomojiMenuBtn = document.getElementById("kaomojiMenuBtn");
const kaomojiDropdown = document.getElementById("kaomojiDropdown");

if (kaomojiMenuBtn && kaomojiDropdown) {
  kaomojiMenuBtn.addEventListener("click", function(e) {
    e.stopPropagation();
    e.preventDefault();

    // Close file share dropdown if open
    const fileShareDropdown = document.getElementById("fileShareDropdown");
    if (fileShareDropdown) {
      fileShareDropdown.classList.remove("show");
    }

    setTimeout(() => {
      if (kaomojiDropdown.classList.contains("show")) {
        kaomojiDropdown.classList.remove("show");
      } else {
        // Position dropdown
        const btnRect = kaomojiMenuBtn.getBoundingClientRect();
        const menuBar = kaomojiMenuBtn.closest('.menu-bar');
        const menuBarRect = menuBar.getBoundingClientRect();

        kaomojiDropdown.style.position = 'absolute';
        kaomojiDropdown.style.left = (btnRect.left - menuBarRect.left) + 'px';
        kaomojiDropdown.style.top = (btnRect.bottom - menuBarRect.top) + 2 + 'px';
        kaomojiDropdown.style.width = '500px';

        kaomojiDropdown.classList.add("show");
        loadKaomojiLists();
      }
    }, 0);
  });
}

// Close kaomoji dropdown when clicking outside
document.addEventListener("click", function(e) {
  if (kaomojiDropdown && 
      kaomojiDropdown.classList.contains("show") && 
      !kaomojiDropdown.contains(e.target) && 
      !kaomojiMenuBtn.contains(e.target)) {
    kaomojiDropdown.classList.remove("show");
  }
});

console.log(":3 kaomoji picker ready!");

// JSON Playlist Import System
const defaultTrackList = [
  {
    metaData: {
      artist: "GFRIEND",
      title: "Season of Memories"
    },
    url: "https://files.catbox.moe/vc4p9o.mp3",
    duration: 5.322286
  },
  {
    metaData: {
      artist: "Wii Party",
      title: "Time Bomb"
    },
    url: "https://frutigeraeroarchive.org/music/wii_party_time_bomb.mp3",
    duration: 5.322286
  },
  {
    metaData: {
      artist: "Barakamon",
      title: "Opening"
    },
    url: "https://frutigeraeroarchive.org/music/barakamon_op.mp3",
    duration: 5.322286
  },
  {
    metaData: {
      artist: "桜高軽音部",
      title: "Cagayake!GIRLS"
    },
    url: "https://frutigeraeroarchive.org/music/k-on_cagayake_girls.mp3",
    duration: 5.322286
  },
  {
    metaData: {
      artist: "桜高軽音部",
      title: "Fuwa Fuwa Time"
    },
    url: "https://frutigeraeroarchive.org/music/k-on_fuwa_fuwa_time.mp3",
    duration: 5.322286
  }
];

// Load custom playlist from localStorage if available
if (localStorage.getItem("fuwaCustomPlaylist")) {
  try {
    const customPlaylist = JSON.parse(localStorage.getItem("fuwaCustomPlaylist"));
    if (Array.isArray(customPlaylist) && customPlaylist.length > 0) {
      // Convert old format to Webamp format if needed
      track_list = customPlaylist.map(track => {
        if (track.url) return track; // Already in Webamp format
        return {
          metaData: {
            artist: track.artist || "Unknown",
            title: track.name || "Untitled"
          },
          url: track.path,
          duration: 5.322286
        };
      });
    }
  } catch (e) {
    console.error("Failed to load custom playlist:", e);
  }
}

// Playlist dropdown functions
window.closePlaylistDropdown = function() {
  const dropdown = document.getElementById("playlistDropdown");
  if (dropdown) {
    dropdown.classList.remove("show");
  }
};

const playlistMenuBtn = document.getElementById("playlistMenuBtn");
const playlistDropdown = document.getElementById("playlistDropdown");

if (playlistMenuBtn && playlistDropdown) {
  playlistMenuBtn.addEventListener("click", function(e) {
    e.stopPropagation();
    e.preventDefault();

    // Close other dropdowns
    const fileShareDropdown = document.getElementById("fileShareDropdown");
    const kaomojiDropdown = document.getElementById("kaomojiDropdown");
    if (fileShareDropdown) fileShareDropdown.classList.remove("show");
    if (kaomojiDropdown) kaomojiDropdown.classList.remove("show");

    setTimeout(() => {
      if (playlistDropdown.classList.contains("show")) {
        playlistDropdown.classList.remove("show");
      } else {
        // Position dropdown
        const btnRect = playlistMenuBtn.getBoundingClientRect();
        const menuBar = playlistMenuBtn.closest('.menu-bar');
        const menuBarRect = menuBar.getBoundingClientRect();

        playlistDropdown.style.position = 'absolute';
        playlistDropdown.style.left = (btnRect.left - menuBarRect.left) + 'px';
        playlistDropdown.style.top = (btnRect.bottom - menuBarRect.top) + 2 + 'px';
        playlistDropdown.style.width = '500px';

        playlistDropdown.classList.add("show");

        // Load current playlist
        const currentPlaylist = JSON.stringify(track_list, null, 2);
        document.getElementById("playlistJsonInputDropdown").value = currentPlaylist;
      }
    }, 0);
  });
}

// Close playlist dropdown when clicking outside
document.addEventListener("click", function(e) {
  if (playlistDropdown && 
      playlistDropdown.classList.contains("show") && 
      !playlistDropdown.contains(e.target) && 
      !playlistMenuBtn.contains(e.target)) {
    playlistDropdown.classList.remove("show");
  }
});

window.importPlaylistFromDropdown = function() {
  const input = document.getElementById("playlistJsonInputDropdown");
  const status = document.getElementById("playlistImportStatusDropdown");

  try {
    const newPlaylist = JSON.parse(input.value);

    if (!Array.isArray(newPlaylist)) {
      status.textContent = "Error: Playlist must be an array";
      status.style.color = "#ff0000";
      return;
    }

    if (newPlaylist.length === 0) {
      status.textContent = "Error: Playlist is empty";
      status.style.color = "#ff0000";
      return;
    }

    // Convert to Webamp format
    track_list = newPlaylist.map(track => {
      if (track.url && track.metaData) return track; // Already in Webamp format
      return {
        metaData: {
          artist: track.artist || "Unknown",
          title: track.name || track.title || "Untitled"
        },
        url: track.path || track.url,
        duration: 5.322286
      };
    });

    localStorage.setItem("fuwaCustomPlaylist", JSON.stringify(track_list));

    // Reload Webamp with new playlist
    if (webampInstance) {
      webampInstance.dispose();
    }
    initWebamp();

    status.textContent = `Success! Loaded ${track_list.length} tracks. Reloading player...`;
    status.style.color = "#00aa00";

    setTimeout(() => {
      closePlaylistDropdown();
    }, 1500);
  } catch (e) {
    status.textContent = "Error: Invalid JSON format - " + e.message;
    status.style.color = "#ff0000";
  }
};

window.resetPlaylistFromDropdown = function() {
  if (confirm("Reset to default playlist? This will remove your custom playlist.")) {
    track_list = [...defaultTrackList];
    localStorage.removeItem("fuwaCustomPlaylist");

    // Reload Webamp with default playlist
    if (webampInstance) {
      webampInstance.dispose();
    }
    initWebamp();

    const status = document.getElementById("playlistImportStatusDropdown");
    status.textContent = "Playlist reset to default! Reloading player...";
    status.style.color = "#00aa00";

    document.getElementById("playlistJsonInputDropdown").value = JSON.stringify(track_list, null, 2);
  }
};

console.log("🎵 JSON Playlist import ready!");

// ========== CHECKBOX FEATURES ==========

// Cookie Checkbox - Save/Load Message Preferences
const cookieCheck = document.getElementById("cookieCheck");
let cookieEnabled = localStorage.getItem("fuwaCookieEnabled") === "true";

if (cookieCheck) {
  cookieCheck.checked = cookieEnabled;

  cookieCheck.addEventListener("change", function() {
    cookieEnabled = this.checked;
    localStorage.setItem("fuwaCookieEnabled", cookieEnabled.toString());

    if (cookieEnabled) {
      saveMessagePreferences();
      addSystemMessage("🍪 クッキー有効: メッセージ設定が保存されます");
    } else {
      localStorage.removeItem("fuwaMessagePrefs");
      addSystemMessage("🍪 クッキー無効: メッセージ設定は保存されません");
    }
  });
}

function saveMessagePreferences() {
  if (!cookieEnabled) return;

  const prefs = {
    formatting: {
      bold: activeFormats.has('b'),
      italic: activeFormats.has('i'),
      underline: activeFormats.has('u'),
      strike: activeFormats.has('s')
    },
    lastMessage: DOM.input.value,
    timestamp: Date.now()
  };

  localStorage.setItem("fuwaMessagePrefs", JSON.stringify(prefs));
}

function loadMessagePreferences() {
  if (!cookieEnabled) return;

  const saved = localStorage.getItem("fuwaMessagePrefs");
  if (saved) {
    try {
      const prefs = JSON.parse(saved);

      if (prefs.formatting) {
        if (prefs.formatting.bold) activeFormats.add('b');
        if (prefs.formatting.italic) activeFormats.add('i');
        if (prefs.formatting.underline) activeFormats.add('u');
        if (prefs.formatting.strike) activeFormats.add('s');
        updateFormatButtons();
      }

      if (prefs.lastMessage) {
        DOM.input.value = prefs.lastMessage;
      }
    } catch (e) {
      console.error("Failed to load message preferences:", e);
    }
  }
}

loadMessagePreferences();

DOM.input.addEventListener("input", () => {
  if (cookieEnabled) {
    saveMessagePreferences();
  }
});

document.querySelectorAll(".format-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    setTimeout(() => {
      if (cookieEnabled) {
        saveMessagePreferences();
      }
    }, 100);
  });
});

// Log Import Checkbox - Import/Export Chat History
const logCheck = document.getElementById("logCheck");
let logImportEnabled = false;

if (logCheck) {
  logCheck.addEventListener("change", function() {
    logImportEnabled = this.checked;

    if (logImportEnabled) {
      showLogImportDialog();
    } else {
      addSystemMessage("📝 ログ取り込み解除");
    }

    this.checked = false;
  });
}

function showLogImportDialog() {
  const action = confirm("ログをインポートしますか？\n\nOK = インポート (import)\nキャンセル = エクスポート (export)");

  if (action) {
    importChatLog();
  } else {
    exportChatLog();
  }
}

function exportChatLog() {
  const exportData = {
    messages: allMessages.map(msg => ({
      text: msg.text,
      name: msg.member.clientData.name,
      time: msg.timestamp || Date.now(),
      id: msg.member.clientData.id
    })),
    exportDate: new Date().toISOString(),
    totalMessages: allMessages.length
  };

  const dataStr = JSON.stringify(exportData, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `chatlog_${new Date().toISOString().slice(0,10)}.json`;
  link.click();

  URL.revokeObjectURL(url);
  addSystemMessage(`📤 チャットログをエクスポートしました (${allMessages.length} messages)`);
}

function importChatLog() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';

  input.onchange = function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
      try {
        const imported = JSON.parse(event.target.result);

        if (!imported.messages || !Array.isArray(imported.messages)) {
          alert("無効なログファイル形式です");
          return;
        }

        imported.messages.forEach(msg => {
          addImportedMessage(msg.text, msg.name, msg.time);
        });

        addSystemMessage(`📥 ${imported.messages.length}件のメッセージをインポートしました`);
      } catch (error) {
        alert("ログファイルの読み込みに失敗しました: " + error.message);
      }
    };

    reader.readAsText(file);
  };

  input.click();
}

function addImportedMessage(text, name, timestamp) {
  const messagesDiv = document.getElementById("messages");
  const messageDiv = document.createElement("div");
  messageDiv.className = "message";

  const time = new Date(timestamp);
  const timeStr = time.toLocaleTimeString('ja-JP', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });

  messageDiv.innerHTML = `
    <span class="message-time">${timeStr}</span>
    <span class="message-icon">📜</span>
    <span class="message-name" style="color: #808080;">${escapeHtml(name)}</span>
    <span class="message-text">${parseBBCode(escapeHtml(text))}</span>
  `;

  messagesDiv.appendChild(messageDiv);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Log Ban Checkbox - Prevent Message Logging
const banCheck = document.getElementById("banCheck");
let logBanEnabled = localStorage.getItem("fuwaLogBanEnabled") === "true";

if (banCheck) {
  banCheck.checked = logBanEnabled;

  banCheck.addEventListener("change", function() {
    logBanEnabled = this.checked;
    localStorage.setItem("fuwaLogBanEnabled", logBanEnabled.toString());

    if (logBanEnabled) {
      addSystemMessage("🚫 ログ禁止: メッセージは保存されません");
    } else {
      addSystemMessage("✅ ログ有効: メッセージは通常通り保存されます");
    }
  });
}

const originalAddMessage = window.addMessage || function() {};

function addMessage(data, member) {
  if (logBanEnabled && member.clientData.id === drone.clientId) {
    return;
  }

  if (typeof originalAddMessage === 'function') {
    originalAddMessage(data, member);
  }
}

// ========== MENUBUTTON FEATURES ==========

// System message function for displaying notifications
function addSystemMessage(text) {
  const messagesDiv = document.getElementById("messages");
  const messageDiv = document.createElement("div");
  messageDiv.className = "message";
  messageDiv.style.background = "#fff3cd";
  messageDiv.style.padding = "5px";
  messageDiv.style.margin = "5px 0";
  messageDiv.style.borderLeft = "3px solid #ff69b4";

  const time = new Date();
  const timeStr = time.toLocaleTimeString('ja-JP', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });

  messageDiv.innerHTML = `
    <span class="message-time">${timeStr}</span>
    <span class="message-icon">☘️</span>
    <span class="message-name" style="color: #ff1493; font-weight: bold;">system:</span>
    <span class="message-text" style="color: #000;">${text}</span>
  `;

  messagesDiv.appendChild(messageDiv);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

console.log("✅ Checkbox features initialized!");

console.log("✨ All features initialized!");

// ========== FILE SHARING ==========
const fileShareBtn = document.getElementById("fileShareBtn");
const fileShareDropdown = document.getElementById("fileShareDropdown");
const fileInput = document.getElementById("fileInput");
const fileDropZone = document.getElementById("fileDropZone");
const uploadProgress = document.getElementById("uploadProgress");
const progressFill = document.getElementById("progressFill");
const uploadStatus = document.getElementById("uploadStatus");

// Store uploaded files metadata
let uploadedFiles = [];

// Load uploaded files from localStorage
function loadUploadedFiles() {
  const stored = localStorage.getItem("fuwaUploadedFiles");
  if (stored) {
    try {
      uploadedFiles = JSON.parse(stored);
    } catch (e) {
      console.error("Failed to load uploaded files:", e);
      uploadedFiles = [];
    }
  }
}

// Save uploaded files to localStorage
function saveUploadedFiles() {
  localStorage.setItem("fuwaUploadedFiles", JSON.stringify(uploadedFiles));
}

// Initialize
loadUploadedFiles();

if (fileShareBtn && fileShareDropdown) {
  fileShareBtn.addEventListener("click", function(e) {
    e.stopPropagation();
    e.preventDefault();

    // Close other dropdowns
    const kaomojiDropdown = document.getElementById("kaomojiDropdown");
    const playlistDropdown = document.getElementById("playlistDropdown");
    if (kaomojiDropdown) kaomojiDropdown.classList.remove("show");
    if (playlistDropdown) playlistDropdown.classList.remove("show");

    setTimeout(() => {
      if (fileShareDropdown.classList.contains("show")) {
        fileShareDropdown.classList.remove("show");
      } else {
        // Position dropdown
        const btnRect = fileShareBtn.getBoundingClientRect();
        const menuBar = fileShareBtn.closest('.menu-bar');
        const menuBarRect = menuBar.getBoundingClientRect();

        fileShareDropdown.style.position = 'absolute';
        fileShareDropdown.style.left = (btnRect.left - menuBarRect.left) + 'px';
        fileShareDropdown.style.top = (btnRect.bottom - menuBarRect.top) + 2 + 'px';
        fileShareDropdown.style.width = '450px';

        fileShareDropdown.classList.add("show");
      }
    }, 0);
  });
}

// Close file share dropdown when clicking outside
document.addEventListener("click", function(e) {
  if (fileShareDropdown && 
      fileShareDropdown.classList.contains("show") && 
      !fileShareDropdown.contains(e.target) && 
      !fileShareBtn.contains(e.target)) {
    fileShareDropdown.classList.remove("show");
  }
});

window.closeFileShareDropdown = function() {
  if (fileShareDropdown) {
    fileShareDropdown.classList.remove("show");
  }
};

// File drop zone click handler
if (fileDropZone && fileInput) {
  fileDropZone.addEventListener("click", function() {
    fileInput.click();
  });

  // Drag and drop handlers
  fileDropZone.addEventListener("dragover", function(e) {
    e.preventDefault();
    fileDropZone.classList.add("dragover");
  });

  fileDropZone.addEventListener("dragleave", function() {
    fileDropZone.classList.remove("dragover");
  });

  fileDropZone.addEventListener("drop", function(e) {
    e.preventDefault();
    fileDropZone.classList.remove("dragover");

    if (e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  });

  // File input change handler
  fileInput.addEventListener("change", function() {
    if (fileInput.files.length > 0) {
      handleFileUpload(fileInput.files[0]);
    }
  });
}

async function handleFileUpload(file) {
  // Check file size (max 200MB as stated in the UI)
  const maxSize = 200 * 1024 * 1024; // 200MB in bytes

  if (file.size > maxSize) {
    alert("File is too large! Maximum size is 200MB.");
    return;
  }

  // Show upload progress
  uploadProgress.style.display = "block";
  uploadStatus.textContent = "Uploading to Catbox.moe...";
  progressFill.style.width = "0%";

  try {
    // Create FormData for PHP backend
    const formData = new FormData();
    formData.append('fileToUpload', file);
    formData.append('username', userProfile.name || '名無しさん');

    // Upload via PHP backend
    const xhr = new XMLHttpRequest();

    xhr.upload.addEventListener('progress', function(e) {
      if (e.lengthComputable) {
        const percentComplete = (e.loaded / e.total) * 100;
        progressFill.style.width = percentComplete + "%";
      }
    });

    xhr.addEventListener('load', function() {
      if (xhr.status === 200) {
        const response = JSON.parse(xhr.responseText);

        if (response.success && response.uploadData) {
          const fileUrl = response.url;
          const uploadData = response.uploadData;

          // Save to uploaded files list from server response
          uploadedFiles.push(uploadData);
          saveUploadedFiles();

          progressFill.style.width = "100%";
          uploadStatus.textContent = "Upload complete! File logged to uploads.json";

          // Insert the Catbox link into the message input
          const messageInput = document.getElementById("messageInput");
          if (messageInput) {
            const currentValue = messageInput.value;
            messageInput.value = currentValue + (currentValue ? '\n' : '') + fileUrl;
            messageInput.focus();
          }

          // Reset after 2 seconds
          setTimeout(() => {
            uploadProgress.style.display = "none";
            fileInput.value = "";
            closeFileShareDropdown();
          }, 2000);
        } else {
          throw new Error(response.error || "Upload failed");
        }
      } else {
        try {
          const response = JSON.parse(xhr.responseText);
          throw new Error(response.error || "Upload failed with status: " + xhr.status);
        } catch (e) {
          throw new Error("Upload failed with status: " + xhr.status);
        }
      }
    });

    xhr.addEventListener('error', function() {
      throw new Error("Network error during upload");
    });

    xhr.open('POST', 'upload.php', true);
    xhr.send(formData);

  } catch (error) {
    console.error("Upload error:", error);
    uploadStatus.textContent = "Upload failed: " + error.message;
    progressFill.style.width = "0%";

    setTimeout(() => {
      uploadProgress.style.display = "none";
      fileInput.value = "";
    }, 3000);
  }
}

console.log("📁 File sharing initialized!");