import express from "express";
import db from "./db/core/db.js";
import initializeDatabase from "./utils/initialize-db.js";

const app = express();
const port = 3030;

app.use(express.json());
app.use(express.static("src/public"));

app.get("/api/", (req, res) => {
  res.send("Hello World!");
});

app.get("/api/init", async (req, res) => {
  try {
    const { success } = await initializeDatabase(db);
    if (success) {
      res.json({ success, message: "Database initialised." });
    } else {
      res.status(500).json({ error: "Database initialization failed." });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/categories", (req, res) => {
  const data = db.query(`SELECT * FROM categories`);
  res.json(data || []);
});

app.get("/api/categories/:id", (req, res) => {
  try {
    const { id } = req.params;
    const result = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);

    if (result && result.length > 0) {
      res.json(result[0]);
    } else {
      res.status(404).json({ error: "Category not found" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST new category
app.post("/api/categories", (req, res) => {
  try {
    const { id, name, color } = req.body;

    // Validate required fields
    if (!id || !name || !color) {
      return res.status(400).json({
        error: "Missing required fields: id, name, and color are required",
      });
    }

    // Escape single quotes in name
    const escapedName = name.replace(/'/g, "''");

    // Insert the new category
    db.query(`INSERT INTO categories VALUES (${id}, '${escapedName}', '${color}')`);

    // Return the created category
    const created = db.query(`SELECT * FROM categories WHERE id = ${id}`);
    res.status(201).json(created[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT (update) category
app.put("/api/categories/:id", (req, res) => {
  try {
    const { id } = req.params;
    const { name, color } = req.body;

    // Check if category exists
    const existing = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Build update parts
    const updates = [];
    if (name !== undefined) {
      const escapedName = name.replace(/'/g, "''");
      updates.push(`name = '${escapedName}'`);
    }
    if (color !== undefined) {
      updates.push(`color = '${color}'`);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    // Perform update
    db.query(`UPDATE categories SET ${updates.join(", ")} WHERE id = ${parseInt(id)}`);

    // Return updated category
    const updated = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete("/api/categories/:id", (req, res) => {
  try {
    const { id } = req.params;

    // Check if category exists
    const existing = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Delete the category
    db.query(`DELETE FROM categories WHERE id = ${parseInt(id)}`);

    res.json({ message: "Category deleted successfully", id: parseInt(id) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/*
TASKS ROUTES
*/

app.get("/api/tasks", (req, res) => {
  const data = db.query(`SELECT * FROM tasks`);
  res.json(data || []);
});

app.get("/api/tasks/:id", (req, res) => {
  try {
    const { id } = req.params;
    const result = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);

    if (result && result.length > 0) {
      res.json(result[0]);
    } else {
      res.status(404).json({ error: "Task not found" });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/tasks/test/complex-query", (req, res) => {
  try {
    const query = "SELECT * FROM tasks WHERE done = true AND (category_id = 1 OR category_id = 2)";
    const result = db.query(query);
    res.json({
      message: "Test route for complex WHERE clause",
      query: query,
      result: result || [],
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET tasks by category
app.get("/api/categories/:id/tasks", (req, res) => {
  try {
    const { id } = req.params;

    // Check if category exists
    const category = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);
    if (!category || category.length === 0) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Get all tasks for this category
    const tasks = db.query(`SELECT * FROM tasks WHERE category_id = ${parseInt(id)}`);

    res.json({
      category: category[0],
      tasks: tasks || [],
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/tasks", (req, res) => {
  try {
    const { id, title, description, done, category_id, created_at } = req.body;

    // Validate required fields
    if (!id || !title || category_id === undefined) {
      return res.status(400).json({
        error: "Missing required fields: id, title, and category_id are required",
      });
    }

    // Escape single quotes
    const escapedTitle = title.replace(/'/g, "''");
    const escapedDescription = (description || "").replace(/'/g, "''");
    const taskDone = done === undefined ? false : done;
    const taskCreatedAt = created_at || new Date().toISOString();

    // Insert the new task
    db.query(`
      INSERT INTO tasks VALUES (
        ${id},
        '${escapedTitle}',
        '${escapedDescription}',
        ${taskDone},
        ${category_id},
        '${taskCreatedAt}'
      )
    `);

    // Return the created task
    const created = db.query(`SELECT * FROM tasks WHERE id = ${id}`);
    res.status(201).json(created[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT (update) task
app.put("/api/tasks/:id", (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, done, category_id } = req.body;

    // Check if task exists
    const existing = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Task not found" });
    }

    // Build update parts
    const updates = [];
    if (title !== undefined) {
      const escapedTitle = title.replace(/'/g, "''");
      updates.push(`title = '${escapedTitle}'`);
    }
    if (description !== undefined) {
      const escapedDescription = description.replace(/'/g, "''");
      updates.push(`description = '${escapedDescription}'`);
    }
    if (done !== undefined) {
      updates.push(`done = ${done}`);
    }
    if (category_id !== undefined) {
      updates.push(`category_id = ${category_id}`);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    // Perform update
    db.query(`UPDATE tasks SET ${updates.join(", ")} WHERE id = ${parseInt(id)}`);

    // Return updated task
    const updated = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH (partial update) task - useful for toggling done status
app.patch("/api/tasks/:id", (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Check if task exists
    const existing = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Task not found" });
    }

    // Build update parts
    const updateParts = [];
    if (updates.title !== undefined) {
      const escapedTitle = updates.title.replace(/'/g, "''");
      updateParts.push(`title = '${escapedTitle}'`);
    }
    if (updates.description !== undefined) {
      const escapedDescription = updates.description.replace(/'/g, "''");
      updateParts.push(`description = '${escapedDescription}'`);
    }
    if (updates.done !== undefined) {
      updateParts.push(`done = ${updates.done}`);
    }
    if (updates.category_id !== undefined) {
      updateParts.push(`category_id = ${updates.category_id}`);
    }

    if (updateParts.length === 0) {
      return res.status(400).json({ error: "No fields to update" });
    }

    // Perform update
    db.query(`UPDATE tasks SET ${updateParts.join(", ")} WHERE id = ${parseInt(id)}`);

    // Return updated task
    const updated = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE task
app.delete("/api/tasks/:id", (req, res) => {
  try {
    const { id } = req.params;

    // Check if task exists
    const existing = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Task not found" });
    }

    // Delete the task
    db.query(`DELETE FROM tasks WHERE id = ${parseInt(id)}`);

    res.json({ message: "Task deleted successfully", id: parseInt(id) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/api/test/join", (req, res) => {
  try {
    const query =
      "SELECT tasks.id, tasks.title, categories.name FROM tasks JOIN categories ON tasks.category_id = categories.id";
    const result = db.query(query);
    res.json({
      message: "Test route for JOIN",
      query: query,
      result: result || [],
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`Task Manager Running on http://localhost:${port}`);
});
