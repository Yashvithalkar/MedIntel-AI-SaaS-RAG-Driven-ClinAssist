require("dotenv").config();
const mysql = require("mysql2/promise");

console.log(process.env.PORT);
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "medical_ai",

  // --- Pool settings ---
  waitForConnections: true, // queue requests when pool is full (don't throw)
  connectionLimit: 10, // max 10 open connections at once
  queueLimit: 0, // unlimited queue size (0 = no limit)
});

const testConnection = async () => {
  try {
    const connection = await pool.getConnection();
    console.log("✅ MySQL connected");
    console.log(
      `   → ${process.env.DB_HOST}:${process.env.DB_PORT || 3306} / ${process.env.DB_NAME}`,
    );
    connection.release(); // ALWAYS release back to pool when done
  } catch (err) {
    console.log("database connection failed", err.message);
    process.exit(1); // crash hard — can't serve requests without DB
  }
};

testConnection();

module.exports = pool ; 