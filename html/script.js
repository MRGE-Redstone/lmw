// Get references to DOM elements
const button = document.getElementById("button");
const amountInput = document.getElementById("amount");
const mobSelect = document.getElementById("name");
const levelInput = document.getElementById("level");
const personSelect = document.getElementById("player");
const showSummoned = document.getElementById("summoned");

let cooldownTimer = null;

// Parse server "Wait" string into seconds
function parseWaitTime(waitText) {
  // Example: "Wait 0:00:07.505046"
  const match = waitText.match(/(\d+):(\d+):(\d+)/);
  if (!match) return 10; // fallback default 10s
  const [, h, m, s] = match.map(Number);
  return h * 3600 + m * 60 + s;
}

// Start countdown based on server response
function startCooldown(seconds) {
  if (cooldownTimer) clearInterval(cooldownTimer);

  let remaining = seconds;
  button.disabled = true;
  button.style.background = "linear-gradient(red)";
  showSummoned.innerText = `Wait ${remaining}s`;

  cooldownTimer = setInterval(() => {
    remaining--;
    showSummoned.innerText = `Wait ${remaining}s`;

    if (remaining <= 0) {
      clearInterval(cooldownTimer);
      button.disabled = false;
      button.style.background = "linear-gradient(to bottom, #7cc576, #65a85b)";
      showSummoned.innerText = "";
    }
  }, 1000);
}

// Button click handler
button.addEventListener("click", async () => {
  if (button.disabled) return; // prevent extra clicks during cooldown

  const amount = +amountInput.value || 1;
  const name = mobSelect.value.trim() || "zombie";
  const level = +levelInput.value || 1;
  const person = personSelect.value.trim() || "@r";

  const command = `levelledmobs summon ${amount} ${name} ${level} at-player ${person}`;
  const url = `/run/${encodeURIComponent(command)}`;

  try {
    const response = await fetch(url);
    const text = await response.text();

    // If server says "Wait …", start countdown
    if (text.startsWith("Wait ")) {
      const seconds = parseWaitTime(text);
      startCooldown(seconds);
      showSummoned.innerText = text;
      return;
    }

    // Normal response
    showSummoned.innerHTML = formatMinecraftText(text);

  } catch (err) {
    showSummoned.innerText = err;
  }
});addEventListener("DOMContentLoaded", async () => {

  try {
      const response = await fetch("/getPlayers");
      const playersText = await response.text();
      const players = playersText.split(", ");

      // Clear old options if needed
      personSelect.innerHTML = "";

      // Add new options
      for (let i = 0; i < players.length; i++) {
          const option = document.createElement("option");
          option.value = players[i];
          option.text = players[i];
          personSelect.appendChild(option);
      }
  } catch (error) {
      console.error("Error fetching players:", error);
  }

  try {
        const response = await fetch("/file/mobs.txt");
        const mobsText = await response.text();
        const mobs = mobsText
          .split("\n")
          .map(m => m.trim())
          .filter(m => m !== "")
          .sort((a, b) => a.localeCompare(b));

        // Clear old options if needed
        mobSelect.innerHTML = "";

        // Add new options
        for (let i = 0; i < mobs.length; i++) {
            const option = document.createElement("option");
            option.value = mobs[i];
            option.text = mobs[i];
            mobSelect.appendChild(option);
        }
    } catch (error) {
        console.error("Error fetching players:", error);
    }
});

function enforceRange(input, min, max) {
  input.addEventListener("input", () => {
    let value = parseInt(input.value, 10);
    if (isNaN(value)) return; // skip if empty
    if (value < min) input.value = min;
    if (value > max) input.value = max;
  });
}

// Set your min/max values
enforceRange(amountInput, 1, 10);
enforceRange(levelInput, 1, 10);
function formatMinecraftText(text) {
    const codes = {
        '§0': 'color:#000000;', // black
        '§1': 'color:#0000AA;', // dark blue
        '§2': 'color:#00AA00;', // dark green
        '§3': 'color:#00AAAA;', // dark aqua
        '§4': 'color:#AA0000;', // dark red
        '§5': 'color:#AA00AA;', // dark purple
        '§6': 'color:#FFAA00;', // gold
        '§7': 'color:#AAAAAA;', // gray
        '§8': 'color:#555555;', // dark gray
        '§9': 'color:#5555FF;', // blue
        '§a': 'color:#55FF55;', // green
        '§b': 'color:#55FFFF;', // aqua
        '§c': 'color:#FF5555;', // red
        '§d': 'color:#FF55FF;', // light purple
        '§e': 'color:#FFFF55;', // yellow
        '§f': 'color:#FFFFFF;', // white
        '§l': 'font-weight:bold;',
        '§n': 'text-decoration:underline;',
        '§o': 'font-style:italic;',
        '§r': 'all:unset;' // reset
    };

    // Replace formatting codes with <span> tags
    return text.replace(/(§[0-9a-flnor])/gi, match => {
        const style = codes[match.toLowerCase()] || '';
        return `<span style="${style}">`;
    }).replace(/\n/g, '<br>') + '</span>'; // close the last span
}
