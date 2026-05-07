const broker = "wss://broker.hivemq.com:8884/mqtt";

const topic_suhu = "smk/iot/suhu6";
const topic_hum = "smk/iot/kelembapan6";
const topic_ldr = "smk/iot/ldr6";
const topic_relay = "smk/iot/control6";
const topic_mode = "smk/iot/mode6";

let client;
let lastStatus = "";

let chartData = [];
let chartLabel = [];

const ctx = document.getElementById('chart').getContext('2d');
const chart = new Chart(ctx, {
  type: 'line',
  data: {
    labels: chartLabel,
    datasets: [{
      label: 'Suhu',
      data: chartData,
      borderColor: '#38bdf8'
    }]
  }
});

function connectMQTT() {
  client = mqtt.connect(broker);

  client.on("connect", () => {
    console.log("MQTT Connected");
    document.getElementById("statusESP").innerText = "Connected";

    client.subscribe(topic_suhu);
    client.subscribe(topic_hum);
    client.subscribe(topic_ldr);
    client.subscribe(topic_mode); // 🔥 SYNC MODE
  });

  client.on("message", (topic, message) => {
    let data = message.toString().trim();

    console.log("MQTT:", topic, data);

    // SUHU
    if (topic === topic_suhu) {
      let suhu = parseFloat(data);
      let el = document.getElementById("suhu");

      el.innerText = suhu + " °C";
      el.classList.remove("normal","sedang","tinggi");

      if (suhu <= 25) {
        el.classList.add("normal");
        lastStatus = "normal";
      } 
      else if (suhu <= 30) {
        el.classList.add("sedang");

        if (lastStatus !== "sedang") {
          showPopup("⚠️ Suhu Sedang: " + suhu);
        }
        lastStatus = "sedang";
      } 
      else {
        el.classList.add("tinggi");

        if (lastStatus !== "tinggi") {
          showPopup("🔥 Suhu Tinggi: " + suhu);
        }
        lastStatus = "tinggi";
      }

      updateChart(suhu);
    }

    // HUM
    if (topic === topic_hum) {
      document.getElementById("hum").innerText = data + " %";
    }

    // LDR (FIX)
    if (topic === topic_ldr) {
      let num = parseInt(data);
      document.getElementById("ldr").innerText = (num === 1) ? "Terang" : "Gelap";
      addLog(num);
    }

    // MODE (SYNC DARI ESP)
    if (topic === topic_mode) {
      let modeEl = document.getElementById("mode");

      modeEl.innerText = data;

      modeEl.classList.remove("manual-mode","auto-mode");

      if (data === "manual") {
        modeEl.classList.add("manual-mode");
      } else {
        modeEl.classList.add("auto-mode");
      }
    }
  });
}

function disconnectMQTT() {
  client.end();
  document.getElementById("statusESP").innerText = "Disconnected";
}

function sendRelay(cmd) {
  client.publish(topic_relay, cmd);
}

function setMode(m) {
  client.publish(topic_mode, m);
}

function updateChart(val) {
  let time = new Date().toLocaleTimeString();

  chartData.push(val);
  chartLabel.push(time);

  if (chartData.length > 8) {
    chartData.shift();
    chartLabel.shift();
  }

  chart.update();
}

function addLog(ldr) {
  let waktu = new Date().toLocaleTimeString();
  let suhu = document.getElementById("suhu").innerText;
  let hum = document.getElementById("hum").innerText;

  document.getElementById("logTable").innerHTML += `
    <tr>
      <td>${waktu}</td>
      <td>${suhu}</td>
      <td>${hum}</td>
      <td>${ldr === 1 ? "Terang" : "Gelap"}</td>
    </tr>
  `;
}

function showPopup(text) {
  const popup = document.getElementById("popup");

  popup.innerText = text;
  popup.style.display = "block";

  setTimeout(() => {
    popup.style.display = "none";
  }, 3000);
}