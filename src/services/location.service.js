const AppError = require('../utils/appError');

const NOMINATIM_BASE = process.env.NOMINATIM_BASE_URL || 'https://nominatim.openstreetmap.org';
const NOMINATIM_MAX_LIMIT = 40;
const SUPPORTED_COUNTRY_CODES = 'gb,ie';
const NOMINATIM_HEADERS = {
  Accept: 'application/json',
  'User-Agent':
    process.env.NOMINATIM_USER_AGENT || 'GolfLinks/1.0 (contact@example.com)',
};

const MIN_INTERVAL_MS = parseInt(process.env.NOMINATIM_MIN_INTERVAL_MS || '1000', 10);
const CACHE_TTL_MS = parseInt(process.env.NOMINATIM_CACHE_TTL_MS || '300000', 10);

const cache = new Map();
let lastRequestAt = 0;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const nominatimFetch = async (url) => {
  const cached = cache.get(url);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const now = Date.now();
  const waitMs = lastRequestAt ? Math.max(0, MIN_INTERVAL_MS - (now - lastRequestAt)) : 0;
  if (waitMs > 0) {
    await sleep(waitMs);
  }

  const response = await fetch(url, { headers: NOMINATIM_HEADERS });

  if (!response.ok) {
    const detail = (await response.text().catch(() => '')).slice(0, 200);
    throw new AppError(
      detail
        ? `Nominatim request failed (${response.status}): ${detail}`
        : `Nominatim request failed (${response.status})`,
      502
    );
  }

  const data = await response.json();
  cache.set(url, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  lastRequestAt = Date.now();

  return data;
};

const mapSearchResult = (item) => ({
  placeId: item.place_id,
  displayName: item.display_name,
  lat: Number(item.lat),
  lon: Number(item.lon),
  latitude: Number(item.lat),
  longitude: Number(item.lon),
  type: item.type,
  address: item.address || {},
});

const mapReverseResult = (item) => ({
  placeId: item.place_id,
  displayName: item.display_name,
  lat: Number(item.lat),
  lon: Number(item.lon),
  latitude: Number(item.lat),
  longitude: Number(item.lon),
  address: item.address || {},
});

const searchLocations = async (query, limit = 6) => {
  const q = String(query || '').trim();
  if (q.length < 2) {
    return [];
  }

  const safeLimit = Math.min(
    NOMINATIM_MAX_LIMIT,
    Math.max(1, Number(limit) || 6)
  );

  const params = new URLSearchParams({
    q,
    format: 'json',
    addressdetails: '1',
    countrycodes: SUPPORTED_COUNTRY_CODES,
    limit: String(safeLimit),
  });

  const results = await nominatimFetch(`${NOMINATIM_BASE}/search?${params}`);
  return results.map(mapSearchResult);
};

const searchCourseLocations = async (courseName, limit = 10) => {
  const name = String(courseName || '').trim();
  const baseName = name.replace(/\s*\([^)]*\)\s*$/, '').trim();
  const queries = [`${name} Golf Course`];

  if (baseName && baseName !== name) {
    queries.push(`${baseName} Golf Course`);
  }

  const uniqueResults = new Map();

  for (const query of queries) {
    const results = await searchLocations(query, limit);

    for (const result of results) {
      uniqueResults.set(String(result.placeId), result);
    }

    if (uniqueResults.size >= limit) break;
  }

  return [...uniqueResults.values()].slice(0, limit);
};

const reverseGeocode = async (latitude, longitude) => {
  const lat = Number(latitude);
  const lon = Number(longitude);

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new AppError('lat and lon query params are required', 400);
  }

  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    format: 'json',
    addressdetails: '1',
  });

  const item = await nominatimFetch(`${NOMINATIM_BASE}/reverse?${params}`);

  if (item.error) {
    throw new AppError(item.error, 404);
  }

  return mapReverseResult(item);
};

module.exports = {
  searchLocations,
  searchCourseLocations,
  reverseGeocode,
};
