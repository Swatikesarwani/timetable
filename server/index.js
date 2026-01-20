import express from "express";
import cors from "cors";
import sqlite3 from "sqlite3";
import { open } from "sqlite";

const app = express();
app.use(cors());
app.use(express.json());

let db;

// ✅ Initialize database
(async () => {
  db = await open({
    filename: "./timetable.db",
    driver: sqlite3.Database,
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      short TEXT
    );

    CREATE TABLE IF NOT EXISTS subjects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      code TEXT
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      type TEXT
    );

    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT
    );

    CREATE TABLE IF NOT EXISTS timetables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      branch TEXT,
      semesterType TEXT,
      data TEXT
    );
  `);
})();

// -------------------- ROUTES --------------------

// 🔹 Fetch all rows
app.get("/api/:table", async (req, res) => {
  const { table } = req.params;
  try {
    const rows = await db.all(`SELECT * FROM ${table}`);
    res.json(rows);
  } catch (err) {
    console.error("❌ Fetch Error:", err);
    res.status(500).json({ error: "Error fetching data" });
  }
});

// 🔹 Add new record
app.post("/api/:table", async (req, res) => {
  const { table } = req.params;
  const body = req.body;

  try {
    const cols = await db.all(`PRAGMA table_info(${table})`);
    const validCols = cols.map((c) => c.name);
    const keys = Object.keys(body).filter((k) => validCols.includes(k));
    const values = keys.map((k) => body[k]);

    if (!keys.length) return res.status(400).json({ error: "No valid fields" });

    const placeholders = keys.map(() => "?").join(",");
    await db.run(
      `INSERT INTO ${table} (${keys.join(",")}) VALUES (${placeholders})`,
      values
    );

    res.json({ success: true });
  } catch (err) {
    console.error("❌ Insert Error:", err);
    res.status(500).json({ error: "Error inserting data" });
  }
});

// 🔹 Delete record
app.delete("/api/:table/:id", async (req, res) => {
  const { table, id } = req.params;
  try {
    const result = await db.run(`DELETE FROM ${table} WHERE id = ?`, [id]);
    if (result.changes > 0) res.json({ success: true });
    else res.status(404).json({ error: "No record found" });
  } catch (err) {
    console.error("❌ Delete Error:", err);
    res.status(500).json({ error: "Error deleting entry" });
  }
});

// -------------------- START SERVER --------------------
app.listen(5000, () => console.log("✅ Server running on http://localhost:5000"));
