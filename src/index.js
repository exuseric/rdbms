import express from "express";
import db from "./db/core/index.js";

const app = express();
const port = 3030;

app.use(express.json());
app.use(express.static("src/public"));

app.get("/api", (req, res) => {
  const data = db.query(`SELECT * FROM tasks`);
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Task Manager Running on http://localhost:${port}`);
});
