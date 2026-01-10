import db from "../db/core/db.js";

export default async function initializeDatabase() {
  try {
    // Create tables
    await db.query(`
      CREATE TABLE categories (
        id INT PRIMARY KEY,
        name TEXT UNIQUE,
        color TEXT
      )
    `);

    await db.query(`
      CREATE TABLE tasks (
        id INT PRIMARY KEY,
        title TEXT,
        description TEXT,
        done BOOLEAN,
        category_id INT,
        created_at TEXT
      )
    `);

    // Insert default categories
    await db.query(`INSERT INTO categories VALUES (1, 'Work', '#3b82f6')`);
    await db.query(`INSERT INTO categories VALUES (2, 'Personal', '#10b981')`);
    await db.query(`INSERT INTO categories VALUES (3, 'Shopping', '#f59e0b')`);

    console.log("Database initialized");

    // TEST: Try to create categories table again - should throw error
    // try {
    //   await db.query(`
    //     CREATE TABLE categories (
    //       id INT PRIMARY KEY,
    //       name TEXT UNIQUE,
    //       color TEXT
    //     )
    //   `);
    //   console.log("Guard FAILED - duplicate table was created!");
    // } catch (error) {
    //   console.log("Guard WORKS - caught duplicate table:", error.message);
    // }

    return { success: true };
  } catch (error) {
    console.error("Database initialization error:", error.message);
    return { success: false, error: error.message };
  }
}
