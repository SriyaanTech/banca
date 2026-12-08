/* MySQL connection pool + small helpers */
const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "banca",
  waitForConnections: true,
  connectionLimit: 10,
  charset: "utf8mb4",
  decimalNumbers: true,
  dateStrings: ["DATE"],
});

/** Run a query and return rows */
async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

/** First row or null */
async function one(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

/** Run fn(conn) inside a transaction */
async function tx(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/** The single settings row */
async function getSettings() {
  return (await one("SELECT * FROM settings WHERE id = 1")) || {};
}

module.exports = { pool, query, one, tx, getSettings };
