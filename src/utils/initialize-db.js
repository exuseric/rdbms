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

    // Sample tasks for each category
    const taskTemplates = {
      1: [
        // Work tasks
        { title: "Review project proposal", description: "Go through the Q1 project proposal and provide feedback" },
        { title: "Team meeting preparation", description: "Prepare agenda and materials for weekly team sync" },
        { title: "Code review", description: "Review pull requests from team members" },
        { title: "Update documentation", description: "Update API documentation with new endpoints" },
        { title: "Client presentation", description: "Prepare slides for client meeting next week" },
        { title: "Bug fixes", description: "Fix critical bugs reported in production" },
        { title: "Performance optimization", description: "Optimize database queries for faster response times" },
        { title: "Testing new features", description: "Write unit tests for recently added features" },
        { title: "Sprint planning", description: "Participate in sprint planning and estimate tasks" },
        { title: "Update project timeline", description: "Review and update project timeline with stakeholders" },
      ],
      2: [
        // Personal tasks
        { title: "Morning workout", description: "Complete 30-minute cardio and strength training" },
        { title: "Read for 30 minutes", description: "Continue reading current book before bed" },
        { title: "Call mom", description: "Weekly catch-up call with family" },
        { title: "Meal prep for the week", description: "Prepare healthy meals for the upcoming week" },
        { title: "Practice guitar", description: "Practice new song for 45 minutes" },
        { title: "Water plants", description: "Water all indoor and outdoor plants" },
        { title: "Schedule dentist appointment", description: "Book regular dental checkup" },
        { title: "Organize closet", description: "Sort through clothes and donate unused items" },
        { title: "Learn new recipe", description: "Try cooking a new dish this weekend" },
        { title: "Meditation session", description: "Daily 15-minute mindfulness meditation" },
      ],
      3: [
        // Shopping tasks
        { title: "Grocery shopping", description: "Buy vegetables, fruits, and dairy products" },
        { title: "Pick up dry cleaning", description: "Collect suits from dry cleaners" },
        { title: "Buy birthday gift", description: "Get a gift for friend birthday party" },
        { title: "Home office supplies", description: "Purchase printer paper, pens, and notebooks" },
        { title: "New running shoes", description: "Replace worn-out running shoes" },
        { title: "Kitchen essentials", description: "Buy olive oil, spices, and cooking utensils" },
        { title: "Pet food and supplies", description: "Stock up on pet food and treats" },
        { title: "Replace light bulbs", description: "Buy LED bulbs for living room and bedroom" },
        { title: "Weekend ingredients", description: "Get ingredients for weekend dinner party" },
        { title: "Pharmacy pickup", description: "Pick up prescription medication" },
      ],
    };

    // Insert tasks for each category
    let taskId = 1;
    for (const [categoryId, tasks] of Object.entries(taskTemplates)) {
      for (const task of tasks) {
        const done = Math.random() > 0.5; // Random done status
        const createdAt = new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(); // Random date within last 30 days

        await db.query(`
                  INSERT INTO tasks VALUES (
                    ${taskId},
                    '${task.title}',
                    '${task.description}',
                    ${done},
                    ${categoryId},
                    '${createdAt}'
                  )
                `);

        taskId++;
      }
    }

    console.log("Database initialized with 3 categories and 30 tasks");
    return { success: true };
  } catch (error) {
    console.error("Database initialization error:", error.message);
    return { success: false, error: error.message };
  }
}
