const DEFAULT_ALLOWED_ORIGINS = [
  'https://golflinks.cloud',
  'https://www.golflinks.cloud',
  'http://golflinks.cloud',
  'http://www.golflinks.cloud',
  'https://golflinks.com',
  'https://www.golflinks.com',
  'http://golflinks.com',
  'http://www.golflinks.com',
];

const LOCAL_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
];

const parseOrigins = (value) =>
  value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const getAllowedOrigins = () => {
  const envOrigins = process.env.CORS_ORIGINS
    ? parseOrigins(process.env.CORS_ORIGINS)
    : [];

  const devOrigins =
    process.env.NODE_ENV !== 'production' ? LOCAL_DEV_ORIGINS : [];

  return [...new Set([...DEFAULT_ALLOWED_ORIGINS, ...devOrigins, ...envOrigins])];
};

const isOriginAllowed = (origin, allowedOrigins) => {
  if (!origin) return true;
  return allowedOrigins.includes(origin);
};

const createCorsOptions = () => {
  const allowedOrigins = getAllowedOrigins();

  return {
    origin(origin, callback) {
      if (isOriginAllowed(origin, allowedOrigins)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
};

module.exports = {
  getAllowedOrigins,
  createCorsOptions,
};
