import { useEffect, useMemo, useState } from 'react';
import './App.css';

const weatherCodes = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with hail',
  99: 'Thunderstorm with heavy hail',
};

const weatherIcons = {
  0: 'sun',
  1: 'sun',
  2: 'cloud-sun',
  3: 'cloud',
  45: 'fog',
  48: 'fog',
  51: 'drizzle',
  53: 'drizzle',
  55: 'drizzle',
  61: 'rain',
  63: 'rain',
  65: 'rain',
  71: 'snow',
  73: 'snow',
  75: 'snow',
  80: 'rain',
  81: 'rain',
  82: 'rain',
  95: 'storm',
  96: 'storm',
  99: 'storm',
};

const exampleLocations = ['New York', 'London', 'Tokyo', 'Mumbai'];

function getWeatherLabel(code) {
  return weatherCodes[code] || 'Variable conditions';
}

function getWeatherIcon(code) {
  return weatherIcons[code] || 'cloud';
}

function formatDay(value) {
  return new Intl.DateTimeFormat('en', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

function WeatherGlyph({ type }) {
  return (
    <span className={`weather-glyph ${type}`} aria-hidden="true">
      <span />
    </span>
  );
}

function App() {
  const [query, setQuery] = useState('New Delhi');
  const [searchTerm, setSearchTerm] = useState('New Delhi');
  const [weather, setWeather] = useState(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadWeather() {
      if (!searchTerm.trim()) {
        return;
      }

      setStatus('loading');
      setError('');

      try {
        const placeResponse = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            searchTerm.trim()
          )}&count=1&language=en&format=json`,
          { signal: controller.signal }
        );

        if (!placeResponse.ok) {
          throw new Error('Could not search for that location.');
        }

        const placeData = await placeResponse.json();
        const place = placeData.results?.[0];

        if (!place) {
          throw new Error('No matching city found. Try a nearby city or landmark.');
        }

        const forecastResponse = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=5`,
          { signal: controller.signal }
        );

        if (!forecastResponse.ok) {
          throw new Error('Weather data is unavailable right now.');
        }

        const forecastData = await forecastResponse.json();

        setWeather({
          location: [
            place.name,
            place.admin1,
            place.country,
          ].filter(Boolean).join(', '),
          current: forecastData.current,
          currentUnits: forecastData.current_units,
          daily: forecastData.daily,
          timezone: forecastData.timezone,
        });
        setStatus('success');
      } catch (caughtError) {
        if (caughtError.name !== 'AbortError') {
          setError(caughtError.message || 'Something went wrong. Please try again.');
          setStatus('error');
        }
      }
    }

    loadWeather();

    return () => controller.abort();
  }, [searchTerm]);

  const forecast = useMemo(() => {
    if (!weather?.daily?.time) {
      return [];
    }

    return weather.daily.time.map((day, index) => ({
      day,
      code: weather.daily.weather_code[index],
      high: Math.round(weather.daily.temperature_2m_max[index]),
      low: Math.round(weather.daily.temperature_2m_min[index]),
      rain: weather.daily.precipitation_probability_max[index],
    }));
  }, [weather]);

  function handleSubmit(event) {
    event.preventDefault();
    setSearchTerm(query);
  }

  function handleExampleSearch(location) {
    setQuery(location);
    setSearchTerm(location);
  }

  const currentCode = weather?.current?.weather_code;
  const isLoading = status === 'loading';

  return (
    <main className="weather-app">
      <section className="dashboard-shell">
        <div className="search-panel">
          <div>
            <p className="eyebrow">Live forecast</p>
            <h1>Weather Dashboard</h1>
          </div>

          <form className="search-form" onSubmit={handleSubmit}>
            <label htmlFor="location">Search location</label>
            <div className="search-row">
              <input
                id="location"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Enter city name"
                required
              />
              <button type="submit" disabled={isLoading}>
                {isLoading ? 'Searching' : 'Search'}
              </button>
            </div>
          </form>

          <div className="quick-search" aria-label="Suggested locations">
            {exampleLocations.map((location) => (
              <button
                type="button"
                key={location}
                onClick={() => handleExampleSearch(location)}
              >
                {location}
              </button>
            ))}
          </div>
        </div>

        {error && <p className="error-message">{error}</p>}

        <div className="content-grid" aria-live="polite">
          <section className="current-weather">
            {weather ? (
              <>
                <div className="current-topline">
                  <div>
                    <p className="label">Current weather</p>
                    <h2>{weather.location}</h2>
                  </div>
                  <WeatherGlyph type={getWeatherIcon(currentCode)} />
                </div>

                <div className="temperature">
                  {Math.round(weather.current.temperature_2m)}
                  <span>{weather.currentUnits.temperature_2m}</span>
                </div>
                <p className="condition">{getWeatherLabel(currentCode)}</p>

                <div className="weather-stats">
                  <div>
                    <span>Feels like</span>
                    <strong>
                      {Math.round(weather.current.apparent_temperature)}
                      {weather.currentUnits.apparent_temperature}
                    </strong>
                  </div>
                  <div>
                    <span>Humidity</span>
                    <strong>
                      {weather.current.relative_humidity_2m}
                      {weather.currentUnits.relative_humidity_2m}
                    </strong>
                  </div>
                  <div>
                    <span>Wind</span>
                    <strong>
                      {Math.round(weather.current.wind_speed_10m)}
                      {weather.currentUnits.wind_speed_10m}
                    </strong>
                  </div>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <p className="label">Ready when you are</p>
                <h2>Search for a city to see current conditions.</h2>
              </div>
            )}
          </section>

          <section className="forecast-panel">
            <div className="panel-header">
              <p className="label">5 day forecast</p>
              {weather && <span>{weather.timezone}</span>}
            </div>
            <div className="forecast-list">
              {forecast.map((item) => (
                <article className="forecast-card" key={item.day}>
                  <div>
                    <p>{formatDay(item.day)}</p>
                    <span>{getWeatherLabel(item.code)}</span>
                  </div>
                  <WeatherGlyph type={getWeatherIcon(item.code)} />
                  <div className="forecast-temps">
                    <strong>{item.high}°</strong>
                    <span>{item.low}°</span>
                  </div>
                  <span className="rain-chance">{item.rain}% rain</span>
                </article>
              ))}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}

export default App;
