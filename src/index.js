import express from "express";
import db from "./db/core/db.js";
import initializeDatabase from "./utils/initialize-db.js";

const app = express();
const port = 3030;

app.use(express.json());
app.use(express.static("src/public"));

app.get("/api", (req, res) => {
  const data = db.query(`SELECT * FROM tasks`);
  res.send("Hello World!");
});

app.get("/api/init", async (req, res) => {
  try {
    const { success } = await initializeDatabase();
    if (success) {
      res.json({ success, message: "Database initialised." });
    } else {
      res.status(500).json({ error: "Database initialization failed." });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Task Manager Running on http://localhost:${port}`);
});
