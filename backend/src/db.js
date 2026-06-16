const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({ connectionString: config.DATABASE_URL });

function query(text, params) {
  return pool.query(text, params);
}

module.exports = {
  query,
  pool,
};
