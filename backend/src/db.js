require('dotenv').config();
const mysql = require('mysql2/promise');

const baseConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: false,
  timezone: 'Z',
  dateStrings: true,
};

if (String(process.env.DB_SSL).toLowerCase() === 'true') {
  baseConfig.ssl = { rejectUnauthorized: false };
}

let pool = mysql.createPool({ ...baseConfig, waitForConnections: true, connectionLimit: 10 });

function getPool() {
  return pool;
}

async function getDbPool(database) {
  // Create a short-lived pool per database request to keep things simple and safe.
  return mysql.createPool({
    ...baseConfig,
    database,
    waitForConnections: true,
    connectionLimit: 5,
  });
}

async function testConnection() {
  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();
}

module.exports = { getPool, getDbPool, testConnection, baseConfig };
