(function () {
  const API_KEY_STORAGE = 'weather-api-key';

  const keyPanel = document.getElementById('key-panel');
  const settingsBtn = document.getElementById('settings-btn');
  const apiKeyInput = document.getElementById('api-key-input');
  const saveKeyBtn = document.getElementById('save-key-btn');

  const searchForm = document.getElementById('search-form');
  const cityInput = document.getElementById('city-input');
  const searchBtn = document.getElementById('search-btn');
  const resultCard = document.getElementById('result-card');

  // ---- API key handling ----
  function getApiKey() {
    return localStorage.getItem(API_KEY_STORAGE) || '';
  }  
  // getApiKey() — saved key wapas nikalta hai (agar nahi hai to empty string).

  function saveApiKey(key) {
    localStorage.setItem(API_KEY_STORAGE, key.trim());
  }
// saveApiKey() — naya key save karta hai, extra spaces trim karke.


  // Show the key panel automatically if no key has been saved yet.
  if (!getApiKey()) {
    keyPanel.classList.add('visible');
  }

  settingsBtn.addEventListener('click', () => {
    keyPanel.classList.toggle('visible');
    apiKeyInput.value = getApiKey();
  });

  saveKeyBtn.addEventListener('click', () => {
    if (!apiKeyInput.value.trim()) return;
    saveApiKey(apiKeyInput.value);
    keyPanel.classList.remove('visible');
  });

  // ---- Small inline SVG icon set, chosen by weather condition ----
  function iconFor(main) {
    const icons = {
      Clear: `<circle cx="32" cy="32" r="14" fill="var(--gold)"/>`,
      Clouds: `<ellipse cx="32" cy="38" rx="20" ry="12" fill="var(--text-soft)"/><circle cx="24" cy="28" r="10" fill="var(--text-soft)"/>`,
      Rain: `<ellipse cx="32" cy="26" rx="18" ry="11" fill="var(--text-soft)"/>
             <line x1="20" y1="42" x2="16" y2="54" stroke="var(--cyan)" stroke-width="3" stroke-linecap="round"/>
             <line x1="32" y1="42" x2="28" y2="54" stroke="var(--cyan)" stroke-width="3" stroke-linecap="round"/>
             <line x1="44" y1="42" x2="40" y2="54" stroke="var(--cyan)" stroke-width="3" stroke-linecap="round"/>`,
      Snow: `<ellipse cx="32" cy="26" rx="18" ry="11" fill="var(--text-soft)"/>
             <circle cx="20" cy="48" r="2.5" fill="#fff"/><circle cx="32" cy="52" r="2.5" fill="#fff"/><circle cx="44" cy="48" r="2.5" fill="#fff"/>`,
      Thunderstorm: `<ellipse cx="32" cy="24" rx="18" ry="10" fill="var(--text-soft)"/>
             <polygon points="30,34 22,48 30,48 26,58 40,42 32,42 36,34" fill="var(--gold)"/>`,
      Drizzle: `<ellipse cx="32" cy="26" rx="18" ry="11" fill="var(--text-soft)"/>
             <line x1="24" y1="42" x2="22" y2="50" stroke="var(--cyan)" stroke-width="2" stroke-linecap="round"/>
             <line x1="32" y1="42" x2="30" y2="50" stroke="var(--cyan)" stroke-width="2" stroke-linecap="round"/>
             <line x1="40" y1="42" x2="38" y2="50" stroke="var(--cyan)" stroke-width="2" stroke-linecap="round"/>`,
      Mist: `<line x1="12" y1="24" x2="52" y2="24" stroke="var(--text-soft)" stroke-width="4" stroke-linecap="round"/>
             <line x1="8" y1="34" x2="56" y2="34" stroke="var(--text-soft)" stroke-width="4" stroke-linecap="round"/>
             <line x1="12" y1="44" x2="52" y2="44" stroke="var(--text-soft)" stroke-width="4" stroke-linecap="round"/>`
    };
    const shape = icons[main] || icons.Clouds;
    return `<svg class="weather-icon" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${shape}</svg>`;
  }

  // Shifts the page background to loosely match the fetched condition.
  function applySkyMood(main) {
    const moods = {
      Clear: ['#1B3A55', '#3E6B8A'],
      Clouds: ['#22303A', '#39505E'],
      Rain: ['#141E28', '#1E313E'],
      Drizzle: ['#141E28', '#1E313E'],
      Thunderstorm: ['#0E141C', '#1B2430'],
      Snow: ['#1C2B3A', '#3A5266'],
      Mist: ['#20282E', '#37454E']
    };
    const [top, bottom] = moods[main] || ['#10202E', '#1B3A4B'];
    document.body.style.background = `linear-gradient(160deg, ${top}, ${bottom})`;
  }

  // ---- Rendering states ----
  function renderLoading() {
    resultCard.innerHTML = '<p class="loading">Fetching current conditions…</p>';
  }

  function renderError(message) {
    resultCard.innerHTML = `<p class="error-box">${message}</p>`;
  }

  function renderWeather(data) {
    const main = data.weather[0].main;
    const description = data.weather[0].description;
    const temp = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);
    const humidity = data.main.humidity;
    const windSpeed = data.wind.speed;

    applySkyMood(main);

    resultCard.innerHTML = `
      ${iconFor(main)}
      <div class="location-line">${data.name}, ${data.sys.country}</div>
      <div class="temp">${temp}°C</div>
      <div class="condition">${description}</div>
      <div class="detail-grid">
        <div class="detail">
          <span class="label">Feels like</span>
          <span class="value">${feelsLike}°C</span>
        </div>
        <div class="detail">
          <span class="label">Humidity</span>
          <span class="value">${humidity}%</span>
        </div>
        <div class="detail">
          <span class="label">Wind</span>
          <span class="value">${windSpeed} m/s</span>
        </div>
      </div>
    `;
  }

  // ---- Fetching ----
  async function fetchWeather(city) {
    const apiKey = getApiKey();

    if (!apiKey) {
      keyPanel.classList.add('visible');
      renderError('Please add your OpenWeatherMap API key above first.');
      return;
    }

    renderLoading();
    searchBtn.disabled = true;

    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        if (response.status === 404) {
          renderError(`Couldn't find a city called "${city}". Check the spelling and try again.`);
        } else if (response.status === 401) {
          renderError('That API key was rejected. Double-check it under "⚙ API key".');
        } else {
          renderError(`Something went wrong (status ${response.status}). Please try again.`);
        }
        return;
      }

      const data = await response.json();
      renderWeather(data);

    } catch (err) {
      // Fires on genuine network failures — offline, DNS issues, CORS, etc.
      console.error('Weather fetch failed:', err);
      renderError('Network error — check your internet connection and try again.');
    } finally {
      searchBtn.disabled = false;
    }
  }

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const city = cityInput.value.trim();
    if (!city) return;
    fetchWeather(city);
  });
})();
