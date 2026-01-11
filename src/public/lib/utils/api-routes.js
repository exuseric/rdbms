const initDB = async () => {
  try {
    const response = await fetch("http://localhost:3030/api/init");
    const { success, message } = await response.json();
    console.log(message);
    return success;
  } catch (error) {
    console.error("Error initialising the database:", error);
  }
};

// 1. GET all categories
const getAllCategories = async () => {
  try {
    const response = await fetch("http://localhost:3030/api/categories");
    const categories = await response.json();
    console.log("All categories:", categories);
    return categories;
  } catch (error) {
    console.error("Error fetching categories:", error);
  }
};

// 2. GET single category by ID
const getCategoryById = async (id) => {
  try {
    const response = await fetch(`http://localhost:3030/api/categories/${id}`);
    if (!response.ok) {
      throw new Error(`Category not found: ${response.status}`);
    }
    const category = await response.json();
    console.log("Category:", category);
    return category;
  } catch (error) {
    console.error("Error fetching category:", error);
  }
};

// 3. POST (create) new category
const createCategory = async (categoryData) => {
  try {
    const response = await fetch("http://localhost:3030/api/categories", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(categoryData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    const newCategory = await response.json();
    console.log("Created category:", newCategory);
    return newCategory;
  } catch (error) {
    console.error("Error creating category:", error);
  }
};

// 4. PUT (update) category
const updateCategory = async (id, updates) => {
  try {
    const response = await fetch(`http://localhost:3030/api/categories/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    const updatedCategory = await response.json();
    console.log("Updated category:", updatedCategory);
    return updatedCategory;
  } catch (error) {
    console.error("Error updating category:", error);
  }
};

// 5. DELETE category
const deleteCategory = async (id) => {
  try {
    const response = await fetch(`http://localhost:3030/api/categories/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    const result = await response.json();
    console.log("Deleted category:", result);
    return result;
  } catch (error) {
    console.error("Error deleting category:", error);
  }
};

// 6. GET all tasks
const getAllTasks = async () => {
  try {
    const response = await fetch("http://localhost:3030/api/tasks");
    const tasks = await response.json();
    console.log("All tasks:", tasks);
    return tasks;
  } catch (error) {
    console.error("Error fetching tasks:", error);
  }
};

// 7. GET tasks with filters (by category and/or done status)
const getFilteredTasks = async (filters = {}) => {
  try {
    const params = new URLSearchParams();

    if (filters.category_id) {
      params.append("category_id", filters.category_id);
    }

    if (filters.done !== undefined) {
      params.append("done", filters.done);
    }

    const url = `http://localhost:3030/api/tasks${params.toString() ? "?" + params.toString() : ""}`;
    const response = await fetch(url);
    const tasks = await response.json();
    console.log("Filtered tasks:", tasks);
    return tasks;
  } catch (error) {
    console.error("Error fetching filtered tasks:", error);
  }
};

// 8. GET single task by ID
const getTaskById = async (id) => {
  try {
    const response = await fetch(`http://localhost:3030/api/tasks/${id}`);
    if (!response.ok) {
      throw new Error(`Task not found: ${response.status}`);
    }
    const task = await response.json();
    console.log("Task:", task);
    return task;
  } catch (error) {
    console.error("Error fetching task:", error);
  }
};

// 9. POST (create) new task
const createTask = async (taskData) => {
  try {
    const response = await fetch("http://localhost:3030/api/tasks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(taskData),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    const newTask = await response.json();
    console.log("Created task:", newTask);
    return newTask;
  } catch (error) {
    console.error("Error creating task:", error);
  }
};

// 10. PUT (full update) task
const updateTask = async (id, updates) => {
  try {
    const response = await fetch(`http://localhost:3030/api/tasks/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    const updatedTask = await response.json();
    console.log("Updated task:", updatedTask);
    return updatedTask;
  } catch (error) {
    console.error("Error updating task:", error);
  }
};

// 11. PATCH (partial update) task - Best for toggling done status
const patchTask = async (id, partialUpdates) => {
  try {
    const response = await fetch(`http://localhost:3030/api/tasks/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(partialUpdates),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    const updatedTask = await response.json();
    console.log("Patched task:", updatedTask);
    return updatedTask;
  } catch (error) {
    console.error("Error patching task:", error);
  }
};

// 12. DELETE task
const deleteTask = async (id) => {
  try {
    const response = await fetch(`http://localhost:3030/api/tasks/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error);
    }

    const result = await response.json();
    console.log("Deleted task:", result);
    return result;
  } catch (error) {
    console.error("Error deleting task:", error);
  }
};

// 13. GET category with all its tasks
const getCategoryWithTasks = async (categoryId) => {
  try {
    const response = await fetch(`http://localhost:3030/api/categories/${categoryId}/tasks`);
    if (!response.ok) {
      throw new Error(`Category not found: ${response.status}`);
    }
    const data = await response.json();
    console.log("Category with tasks:", data);
    return data;
  } catch (error) {
    console.error("Error fetching category with tasks:", error);
  }
};

export {
  initDB,
  // Categories
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,

  // Tasks
  getAllTasks,
  getFilteredTasks,
  getTaskById,
  createTask,
  updateTask,
  patchTask,
  deleteTask,

  // Utility
  getCategoryWithTasks,
};
