const { Pool } = require('pg');
const pool = new Pool({
  user: 'YOUR_PG_USER',
  host: 'localhost',
  database: 'hrdb',
  password: 'YOUR_PG_PASSWORD',
  port: 5432,
});
module.exports = pool;
