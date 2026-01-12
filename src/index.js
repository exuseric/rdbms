/**
 * @typedef {import('./db/core/db.js').default} Database
 */

import express from "express";
import db from "./db/core/db.js";
import initializeDatabase from "./utils/initialize-db.js";

/**
 * The main Express application for the RDBMS web API.
 * It sets up routes for managing categories and tasks,
 * and provides an endpoint for database initialization.
 */
const app = express();
/** @type {number} */
const port = 3030;

// Middleware to parse JSON request bodies
app.use(express.json());
// Middleware to serve static files from the 'src/public' directory
app.use(express.static("src/public"));

/**
 * GET /api/
 * A simple welcome route for the API.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 */
app.get("/api/", (req, res) => {
  res.send("Hello World!");
});

/**
 * GET /api/init
 * Initializes the database with predefined schemas and sample data.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 */
app.get("/api/init", async (req, res) => {
  try {
    /** @type {{success: boolean, error?: string}} */
    const { success, error } = await initializeDatabase(db);
    if (success) {
      res.json({ success, message: "Database initialised." });
    } else {
      res.status(500).json({ error: error || "Database initialization failed." });
    }
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/**
 * GET /api/categories
 * Retrieves all categories from the database.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @returns {void}
 */
app.get("/api/categories", (req, res) => {
  /** @type {Array<object>} */
  const data = db.query(`SELECT * FROM categories`);
  res.json(data || []);
});

/**
 * GET /api/categories/:id
 * Retrieves a single category by its ID.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @returns {void}
 */
app.get("/api/categories/:id", (req, res) => {
  try {
    /** @type {string} */
    const { id } = req.params;
    /** @type {Array<object>} */
    const result = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);

    if (result && result.length > 0) {
      res.json(result[0]);
    } else {
      res.status(404).json({ error: "Category not found" });
    }
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/**
 * POST /api/categories
 * Creates a new category.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @param {object} req.body - The request body containing category data.
 * @param {number} req.body.id - The ID of the new category.
 * @param {string} req.body.name - The name of the new category.
 * @param {string} req.body.color - The color of the new category.
 * @returns {void}
 */
app.post("/api/categories", (req, res) => {
  try {
    /** @type {{id: number, name: string, color: string}} */
    const { id, name, color } = req.body;

    // Validate required fields
    if (!id || !name || !color) {
      return res.status(400).json({
        error: "Missing required fields: id, name, and color are required",
      });
    }

    // Escape single quotes in name
    /** @type {string} */
    const escapedName = name.replace(/'/g, "''");

    // Insert the new category
    db.query(`INSERT INTO categories VALUES (${id}, '${escapedName}', '${color}')`);

    // Return the created category
    /** @type {Array<object>} */
    const created = db.query(`SELECT * FROM categories WHERE id = ${id}`);
    res.status(201).json(created[0]);
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/**
 * PUT /api/categories/:id
 * Updates an existing category by its ID.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @param {object} req.body - The request body containing fields to update.
 * @param {string} req.params.id - The ID of the category to update.
 * @returns {void}
 */
app.put("/api/categories/:id", (req, res) => {
  try {
    /** @type {string} */
    const { id } = req.params;
    /** @type {{name?: string, color?: string}} */
    const { name, color } = req.body;

    // Check if category exists
    /** @type {Array<object>} */
    const existing = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Build update parts
    /** @type {string[]} */
    const updates = [];
    if (name !== undefined) {
      /** @type {string} */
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
    /** @type {Array<object>} */
    const updated = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/**
 * DELETE /api/categories/:id
 * Deletes a category by its ID.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @param {string} req.params.id - The ID of the category to delete.
 * @returns {void}
 */
app.delete("/api/categories/:id", (req, res) => {
  try {
    /** @type {string} */
    const { id } = req.params;

    // Check if category exists
    /** @type {Array<object>} */
    const existing = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Delete the category
    db.query(`DELETE FROM categories WHERE id = ${parseInt(id)}`);

    res.json({ message: "Category deleted successfully", id: parseInt(id) });
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/*
TASKS ROUTES
*/

/**
 * GET /api/tasks
 * Retrieves all tasks from the database.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @returns {void}
 */
app.get("/api/tasks", (req, res) => {
  /** @type {Array<object>} */
  const data = db.query(`SELECT * FROM tasks`);
  res.json(data || []);
});

/**
 * GET /api/tasks/:id
 * Retrieves a single task by its ID.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @param {string} req.params.id - The ID of the task to retrieve.
 * @returns {void}
 */
app.get("/api/tasks/:id", (req, res) => {
  try {
    /** @type {string} */
    const { id } = req.params;
    /** @type {Array<object>} */
    const result = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);

    if (result && result.length > 0) {
      res.json(result[0]);
    } else {
      res.status(404).json({ error: "Task not found" });
    }
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/**
 * GET /api/categories/:id/tasks
 * Retrieves all tasks belonging to a specific category.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @param {string} req.params.id - The ID of the category to retrieve tasks for.
 * @returns {void}
 */
app.get("/api/categories/:id/tasks", (req, res) => {
  try {
    /** @type {string} */
    const { id } = req.params;

    // Check if category exists
    /** @type {Array<object>} */
    const category = db.query(`SELECT * FROM categories WHERE id = ${parseInt(id)}`);
    if (!category || category.length === 0) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Get all tasks for this category
    /** @type {Array<object>} */
    const tasks = db.query(`SELECT * FROM tasks WHERE category_id = ${parseInt(id)}`);

    res.json({
      category: category[0],
      tasks: tasks || [],
    });
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/**
 * POST /api/tasks
 * Creates a new task.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @param {object} req.body - The request body containing task data.
 * @param {number} req.body.id - The ID of the new task.
 * @param {string} req.body.title - The title of the new task.
 * @param {string} [req.body.description] - The description of the new task.
 * @param {boolean} [req.body.done=false] - The completion status of the new task.
 * @param {number} req.body.category_id - The ID of the category the task belongs to.
 * @param {string} [req.body.created_at] - The creation timestamp of the new task.
 * @returns {void}
 */
app.post("/api/tasks", (req, res) => {
  try {
    /** @type {{id: number, title: string, description?: string, done?: boolean, category_id: number, created_at?: string}} */
    const { id, title, description, done, category_id, created_at } = req.body;

    // Validate required fields
    if (!id || !title || category_id === undefined) {
      return res.status(400).json({
        error: "Missing required fields: id, title, and category_id are required",
      });
    }

    // Escape single quotes
    /** @type {string} */
    const escapedTitle = title.replace(/'/g, "''");
    /** @type {string} */
    const escapedDescription = (description || "").replace(/'/g, "''");
    /** @type {boolean} */
    const taskDone = done === undefined ? false : done;
    /** @type {string} */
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
    /** @type {Array<object>} */
    const created = db.query(`SELECT * FROM tasks WHERE id = ${id}`);
    res.status(201).json(created[0]);
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/**
 * PUT /api/tasks/:id
 * Updates an existing task by its ID.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @param {string} req.params.id - The ID of the task to update.
 * @param {object} req.body - The request body containing fields to update.
 * @param {string} [req.body.title] - The new title of the task.
 * @param {string} [req.body.description] - The new description of the task.
 * @param {boolean} [req.body.done] - The new completion status of the task.
 * @param {number} [req.body.category_id] - The new category ID of the task.
 * @returns {void}
 */
app.put("/api/tasks/:id", (req, res) => {
  try {
    /** @type {string} */
    const { id } = req.params;
    /** @type {{title?: string, description?: string, done?: boolean, category_id?: number}} */
    const { title, description, done, category_id } = req.body;

    // Check if task exists
    /** @type {Array<object>} */
    const existing = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Task not found" });
    }

    // Build update parts
    /** @type {string[]} */
    const updates = [];
    if (title !== undefined) {
      /** @type {string} */
      const escapedTitle = title.replace(/'/g, "''");
      updates.push(`title = '${escapedTitle}'`);
    }
    if (description !== undefined) {
      /** @type {string} */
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
    /** @type {Array<object>} */
    const updated = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/**
 * PATCH /api/tasks/:id
 * Partially updates an existing task by its ID.
 * Useful for toggling the 'done' status.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @param {string} req.params.id - The ID of the task to update.
 * @param {object} req.body - The request body containing fields to update.
 * @param {string} [req.body.title] - The new title of the task.
 * @param {string} [req.body.description] - The new description of the task.
 * @param {boolean} [req.body.done] - The new completion status of the task.
 * @param {number} [req.body.category_id] - The new category ID of the task.
 * @returns {void}
 */
app.patch("/api/tasks/:id", (req, res) => {
  try {
    /** @type {string} */
    const { id } = req.params;
    /** @type {{title?: string, description?: string, done?: boolean, category_id?: number}} */
    const updates = req.body;

    // Check if task exists
    /** @type {Array<object>} */
    const existing = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Task not found" });
    }

    // Build update parts
    /** @type {string[]} */
    const updateParts = [];
    if (updates.title !== undefined) {
      /** @type {string} */
      const escapedTitle = updates.title.replace(/'/g, "''");
      updateParts.push(`title = '${escapedTitle}'`);
    }
    if (updates.description !== undefined) {
      /** @type {string} */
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
    /** @type {Array<object>} */
    const updated = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    res.json(updated[0]);
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

/**
 * DELETE /api/tasks/:id
 * Deletes a task by its ID.
 * @param {import("express").Request} req - The Express request object.
 * @param {import("express").Response} res - The Express response object.
 * @param {string} req.params.id - The ID of the task to delete.
 * @returns {void}
 */
app.delete("/api/tasks/:id", (req, res) => {
  try {
    /** @type {string} */
    const { id } = req.params;

    // Check if task exists
    /** @type {Array<object>} */
    const existing = db.query(`SELECT * FROM tasks WHERE id = ${parseInt(id)}`);
    if (!existing || existing.length === 0) {
      return res.status(404).json({ error: "Task not found" });
    }

    // Delete the task
    db.query(`DELETE FROM tasks WHERE id = ${parseInt(id)}`);

    res.json({ message: "Task deleted successfully", id: parseInt(id) });
  } catch (error) {
    res.status(500).json({ error: /** @type {Error} */ (error).message });
  }
});

// Start the Express server
app.listen(port, () => {
  console.log(`Task Manager Running on http://localhost:${port}`);
});