const path = require('path');
const fs = require('fs');

const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
}

const parseJson = (value, fallback) => {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

module.exports = {
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://gustopos:gustopos@db:5432/gustopos',
  PORT: parseInt(process.env.PORT, 10) || 8000,
  SECRET_KEY: process.env.SECRET_KEY || 'change-this-secret-key-in-production',
  ALLOWED_ORIGINS: parseJson(process.env.ALLOWED_ORIGINS, [
    'http://localhost',
    'http://localhost:3000',
    'http://localhost:5173',
  ]),
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE, 10) || 5 * 1024 * 1024,
  ACCESS_TOKEN_EXPIRE_MINUTES: parseInt(process.env.ACCESS_TOKEN_EXPIRE_MINUTES, 10) || 60 * 24,
};
