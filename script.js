// Replace with your own API key from https://openweathermap.org/api
const API_KEY = "97fefe989d5f2911a010f3d6fccbd68c";

// Elements
const statusBox = document.getElementById("status");
const card = document.getElementById("card");
const form = document.getElementById("search-form");
const cityInput = document.getElementById("city-input");
const geoBtn = document.getElementById("geo-btn");
const unitToggle = document.getElementById("unit-toggle");
const unitLabel = document.getElementById("unit-label");

const el = (id) => document.getElementById(id);

function showStatus(msg, isError = false) {
  statusBox.textContent = msg;
  statusBox.classList.remove("hidden", "error");
  if (isError) statusBox.classList.add("error");
}
function hideStatus() { statusBox.classList.add("hidden"); }

function showCard() { card.classList.remove("hidden"); }
function hideCard() { card.classList.add("hidden"); }

function units() {
  return unitToggle.checked ? "imperial" : "metric"; // °F if checked, else °C
}
function unitSymbol() {
  return units() === "metric" ? "°C" : "°F";
}
function windUnit() {
  return units() === "metric" ? "m/s" : "mph";
}

async function fetchWeatherByCity(city) {
  const url = new URL("https://api.openweathermap.org/data/2.5/weather");
  url.searchParams.set("q", city);
  url.searchParams.set("appid", API_KEY);
  url.searchParams.set("units", units());
  const res = await fetch(url);
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    throw new Error(`HTTP ${res.status} – ${msg}`);
  }
  return res.json();
}

async function fetchWeatherByCoords(lat, lon) {
  const url = new URL("https://api.openweathermap.org/data/2.5/weather");
  url.searchParams.set("lat", lat);
  url.searchParams.set("lon", lon);
  url.searchParams.set("appid", API_KEY);
  url.searchParams.set("units", units());
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function renderWeather(data) {
  const name = `${data.name}, ${data.sys?.country ?? ""}`.trim().replace(/,\s*$/, "");
  const temp = Math.round(data.main.temp);
  const feels = Math.round(data.main.feels_like);
  const humidity = data.main.humidity;
  const pressure = data.main.pressure;
  const wind = data.wind?.speed ?? 0;
  const desc = data.weather?.[0]?.description ?? "—";
  const icon = data.weather?.[0]?.icon ?? "01d";

  el("location").textContent = name || "Unknown location";
  el("updated").textContent = `Updated: ${new Date().toLocaleString()}`;
  el("temp").textContent = `${temp}${unitSymbol()}`;
  el("feels").textContent = `${feels}${unitSymbol()}`;
  el("humidity").textContent = `${humidity}%`;
  el("wind").textContent = `${wind} ${windUnit()}`;
  el("pressure").textContent = `${pressure} hPa`;
  el("desc").textContent = desc;
  const iconUrl = `https://openweathermap.org/img/wn/${icon}@2x.png`;
  el("icon").src = iconUrl;
  el("icon").alt = desc;

  showCard();
}

async function handleSearch(city) {
  try {
    showStatus("Loading weather…");
    hideCard();
    const data = await fetchWeatherByCity(city);
    renderWeather(data);
    hideStatus();
  } catch (err) {
    console.error(err);
    showStatus(`Failed to fetch weather: ${err.message}`, true);
  }
}

// Events
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;
  handleSearch(city);
});

geoBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showStatus("Geolocation is not supported by your browser.", true);
    return;
  }
  showStatus("Getting your location…");
  hideCard();
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const { latitude, longitude } = pos.coords;
        const data = await fetchWeatherByCoords(latitude, longitude);
        renderWeather(data);
        hideStatus();
      } catch (err) {
        console.error(err);
        showStatus(`Failed to fetch weather: ${err.message}`, true);
      }
    },
    (err) => {
      showStatus(`Geolocation error: ${err.message}`, true);
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
});

unitToggle.addEventListener("change", () => {
  unitLabel.textContent = unitToggle.checked ? "°F" : "°C";
  // Re-run last search if any
  const currentCity = el("location").textContent;
  if (currentCity && currentCity !== "—" && !card.classList.contains("hidden")) {
    const cityPart = currentCity.split(",")[0];
    handleSearch(cityPart);
  }
});

// Optional: load a default city on first open
window.addEventListener("DOMContentLoaded", () => {
  unitLabel.textContent = "°C";
  handleSearch("London");
});
