// --- Konfigurasi Firebase ---
const firebaseConfig = {
  apiKey: "AIzaSyC_jBkhLeaxVSn_iKBP_sapPHJOxbQ_NcI",
  authDomain: "time-4ea94.firebaseapp.com",
  databaseURL: "https://time-4ea94-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "time-4ea94",
  storageBucket: "time-4ea94.firebasestorage.app",
  messagingSenderId: "697237892281",
  appId: "1:697237892281:web:6dbae7b0dca55f3ab3ff68",
  measurementId: "G-W0E83DVHN9"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.database();

// --- Variabel Timer ---
let countdown = 0;
let overtime = 0;
let isOvertime = false;
let timerInterval = null;
let isRunning = false;
let initialSeconds = 0;

const timerElement = document.getElementById("timer");
const relay1 = document.getElementById("relay1");
const relay2 = document.getElementById("relay2");
const relay3 = document.getElementById("relay3");

// --- Fungsi Format Waktu ---
function formatTime(seconds) {
  let h = Math.floor(seconds / 3600).toString().padStart(2, '0');
  let m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
  let s = (seconds % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

// --- Update Tampilan Timer ---
function updateDisplay() {
  if (!isOvertime) {
    timerElement.textContent = formatTime(countdown);
    timerElement.classList.remove("overtime");
  } else {
    timerElement.textContent = `-${formatTime(overtime)}`;
    timerElement.classList.add("overtime");
  }
}

// --- Update Relay di Web ---
function updateRelaysUI(mode) {
  if (mode === "relay1") {
    relay1.textContent = "ON"; relay1.style.color = "lime";
    relay2.textContent = "OFF"; relay2.style.color = "gray";
    relay3.textContent = "OFF"; relay3.style.color = "gray";
  } else if (mode === "relay2") {
    relay1.textContent = "OFF"; relay1.style.color = "gray";
    relay2.textContent = "ON"; relay2.style.color = "lime";
    relay3.textContent = "OFF"; relay3.style.color = "gray";
  } else if (mode === "relay3") {
    relay1.textContent = "OFF"; relay1.style.color = "gray";
    relay2.textContent = "OFF"; relay2.style.color = "gray";
    relay3.textContent = "ON"; relay3.style.color = "lime";
  } else if (mode === "all") {
    relay1.textContent = "ON"; relay1.style.color = "lime";
    relay2.textContent = "ON"; relay2.style.color = "lime";
    relay3.textContent = "ON"; relay3.style.color = "lime";
  } else if (mode === "reset") {
    relay1.textContent = "OFF"; relay1.style.color = "gray";
    relay2.textContent = "OFF"; relay2.style.color = "gray";
    relay3.textContent = "OFF"; relay3.style.color = "gray";
  }
}

// --- Fungsi Update relayStatus di Firebase berdasarkan action control ---
function updateRelayStatusBasedOnAction(action) {
  let relayStatus = {
    relay1: "OFF",
    relay2: "OFF",
    relay3: "OFF"
  };

  if (action === "relay1") {
    relayStatus.relay1 = "ON";
  } else if (action === "relay2") {
    relayStatus.relay2 = "ON";
  } else if (action === "relay3") {
    relayStatus.relay3 = "ON";
  }
  // Untuk 'set', 'reset', 'pause' relay semua OFF (default di atas)

  // Update Firebase relayStatus
  return db.ref("relayStatus").set(relayStatus);
}

// --- Set Awal Waktu ---
function setTime() {
  pauseTimer();
  let hours = parseInt(document.getElementById("setHours").value) || 0;
  let minutes = parseInt(document.getElementById("setMinutes").value) || 0;
  let seconds = parseInt(document.getElementById("setSeconds").value) || 0;
  initialSeconds = (hours * 3600) + (minutes * 60) + seconds;
  countdown = initialSeconds;
  overtime = 0;
  isOvertime = false;
  updateDisplay();
  updateRelaysUI("reset");

  // Update control di Firebase, lalu update relayStatus
  db.ref("control").set({
    action: "set",
    hours,
    minutes,
    seconds
  }).then(() => {
    return updateRelayStatusBasedOnAction("set");
  });
}

// --- Start Timer ---
function startTimer() {
  if (isRunning) return;
  isRunning = true;

  // Update control di Firebase, lalu update relayStatus
  db.ref("control").set({
    action: "relay1",
    hours: Math.floor(initialSeconds / 3600),
    minutes: Math.floor((initialSeconds % 3600) / 60),
    seconds: initialSeconds % 60
  }).then(() => {
    return updateRelayStatusBasedOnAction("relay1");
  });

  updateRelaysUI("relay1");

  timerInterval = setInterval(() => {
    if (!isOvertime) {
      if (countdown > 0) {
        countdown--;
        if (countdown <= 120) {
          // Update control action relay2 dan relayStatus
          db.ref("control/action").set("relay2").then(() => {
            updateRelayStatusBasedOnAction("relay2");
          });
          updateRelaysUI("relay2");
        }
      } else {
        isOvertime = true;
        overtime = 0;
        // Update control action relay3 dan relayStatus
        db.ref("control/action").set("relay3").then(() => {
          updateRelayStatusBasedOnAction("relay3");
        });
        updateRelaysUI("relay3");
      }
    } else {
      overtime++;
    }
    updateDisplay();
  }, 1000);
}

// --- Pause Timer ---
function pauseTimer() {
  clearInterval(timerInterval);
  isRunning = false;

  // Update control action pause dan relayStatus
  db.ref("control/action").set("pause").then(() => {
    updateRelayStatusBasedOnAction("pause");
  });

  updateRelaysUI("reset");
}

// --- Reset Timer ---
function resetTimer() {
  pauseTimer();
  countdown = initialSeconds;
  overtime = 0;
  isOvertime = false;
  updateDisplay();

  // Update control action reset dan relayStatus
  db.ref("control/action").set("reset").then(() => {
    updateRelayStatusBasedOnAction("reset");
  });

  updateRelaysUI("reset");
}

// --- Sinkronisasi Status Relay dari Firebase (UI) ---
db.ref("relayStatus").on("value", snapshot => {
  const status = snapshot.val();
  if (status) {
    relay1.textContent = status.relay1;
    relay1.style.color = (status.relay1 === "ON") ? "lime" : "gray";
    relay2.textContent = status.relay2;
    relay2.style.color = (status.relay2 === "ON") ? "lime" : "gray";
    relay3.textContent = status.relay3;
    relay3.style.color = (status.relay3 === "ON") ? "lime" : "gray";
  }
});

// --- Fullscreen toggle ---
function toggleFullScreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch((err) => {
      alert(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
    });
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
}

// --- Inisialisasi ---
setTime();
