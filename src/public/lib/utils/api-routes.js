/**
 * @typedef {import('../app.js').Category} Category
 * @typedef {import('../app.js').Task} Task
 */

/**
 * @file Frontend utility functions for interacting with the backend API.
 * Provides a set of asynchronous functions to perform CRUD operations
 * on categories and tasks, as well as database initialization.
 */

// Base URL for the API server
const API_BASE_URL = "http://localhost:3030/api";

/**
 * Initializes the database on the backend.
 * @returns {Promise<boolean | undefined>} A promise that resolves to true if initialization was successful, false otherwise.
 */
const initDB = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/init`);
    /** @type {{success: boolean, message?: string}} */
    const { success, message } = await response.json();
    return success;
  } catch (error) {
    console.error("Error initialising the database:", /** @type {Error} */ (error).message);
  }
};

/**
 * Retrieves all categories from the backend.
 * @returns {Promise<Category[] | undefined>} A promise that resolves to an array of category objects, or undefined if an error occurs.
 */
const getAllCategories = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/categories`);
    /** @type {Category[]} */
    const categories = await response.json();
    return categories;
  } catch (error) {
    console.error("Error fetching categories:", /** @type {Error} */ (error).message);
  }
};

/**
 * Retrieves a single category by its ID from the backend.
 * @param {number} id - The ID of the category to retrieve.
 * @returns {Promise<Category | undefined>} A promise that resolves to the category object, or undefined if not found or an error occurs.
 * @throws {Error} If the category is not found (404 status).
 */
const getCategoryById = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/categories/${id}`);
    if (!response.ok) {
      throw new Error(`Category not found: ${response.status}`);
    }
    /** @type {Category} */
    const category = await response.json();
    return category;
  } catch (error) {
    console.error("Error fetching category:", /** @type {Error} */ (error).message);
  }
};

/**
 * Creates a new category on the backend.
 * @param {Omit<Category, 'id'> & { id?: number }} categoryData - The data for the new category. `id` can be omitted if auto-generated.
 * @returns {Promise<Category | undefined>} A promise that resolves to the newly created category object, or undefined if an error occurs.
 * @throws {Error} If the API response indicates an error (e.g., validation).
 */
const createCategory = async (categoryData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(categoryData),
    });

    if (!response.ok) {
      /** @type {{error: string}} */
      const error = await response.json();
      throw new Error(error.error);
    }

    /** @type {Category} */
    const newCategory = await response.json();
    return newCategory;
  } catch (error) {
    console.error("Error creating category:", /** @type {Error} */ (error).message);
  }
};

/**
 * Updates an existing category on the backend.
 * @param {number} id - The ID of the category to update.
 * @param {Partial<Category>} updates - An object containing the fields to update (e.g., { name: "New Name" }).
 * @returns {Promise<Category | undefined>} A promise that resolves to the updated category object, or undefined if an error occurs.
 * @throws {Error} If the API response indicates an error (e.g., category not found).
 */
const updateCategory = async (id, updates) => {
  try {
    const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      /** @type {{error: string}} */
      const error = await response.json();
      throw new Error(error.error);
    }

    /** @type {Category} */
    const updatedCategory = await response.json();
    return updatedCategory;
  } catch (error) {
    console.error("Error updating category:", /** @type {Error} */ (error).message);
  }
};

/**
 * Deletes a category from the backend.
 * @param {number} id - The ID of the category to delete.
 * @returns {Promise<{message: string, id: number} | undefined>} A promise that resolves to a confirmation object, or undefined if an error occurs.
 * @throws {Error} If the API response indicates an error (e.g., category not found).
 */
const deleteCategory = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/categories/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      /** @type {{error: string}} */
      const error = await response.json();
      throw new Error(error.error);
    }

    /** @type {{message: string, id: number}} */
    const result = await response.json();
    return result;
  } catch (error) {
    console.error("Error deleting category:", /** @type {Error} */ (error).message);
  }
};

/**
 * Retrieves all tasks from the backend.
 * @returns {Promise<Task[] | undefined>} A promise that resolves to an array of task objects, or undefined if an error occurs.
 */
const getAllTasks = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/tasks`);
    /** @type {Task[]} */
    const tasks = await response.json();
    return tasks;
  } catch (error) {
    console.error("Error fetching tasks:", /** @type {Error} */ (error).message);
  }
};

/**
 * Retrieves tasks from the backend with optional filters.
 * @param {object} [filters={}] - An object containing filters (e.g., { category_id: 1, done: true }).
 * @param {number} [filters.category_id] - Filter tasks by category ID.
 * @param {boolean} [filters.done] - Filter tasks by completion status.
 * @returns {Promise<Task[] | undefined>} A promise that resolves to an array of filtered task objects, or undefined if an error occurs.
 */
const getFilteredTasks = async (filters = {}) => {
  try {
    /** @type {URLSearchParams} */
    const params = new URLSearchParams();

    if (filters.category_id) {
      params.append("category_id", String(filters.category_id));
    }

    if (filters.done !== undefined) {
      params.append("done", String(filters.done));
    }

    /** @type {string} */
    const url = `${API_BASE_URL}/tasks${params.toString() ? "?" + params.toString() : ""}`;
    const response = await fetch(url);
    /** @type {Task[]} */
    const tasks = await response.json();
    return tasks;
  } catch (error) {
    console.error("Error fetching filtered tasks:", /** @type {Error} */ (error).message);
  }
};

/**
 * Retrieves a single task by its ID from the backend.
 * @param {number} id - The ID of the task to retrieve.
 * @returns {Promise<Task | undefined>} A promise that resolves to the task object, or undefined if not found or an error occurs.
 * @throws {Error} If the task is not found (404 status).
 */
const getTaskById = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}`);
    if (!response.ok) {
      throw new Error(`Task not found: ${response.status}`);
    }
    /** @type {Task} */
    const task = await response.json();
    return task;
  } catch (error) {
    console.error("Error fetching task:", /** @type {Error} */ (error).message);
  }
};

/**
 * Creates a new task on the backend.
 * @param {Omit<Task, 'id' | 'created_at'> & { id?: number, created_at?: string }} taskData - The data for the new task. `id` and `created_at` can be omitted.
 * @returns {Promise<Task | undefined>} A promise that resolves to the newly created task object, or undefined if an error occurs.
 * @throws {Error} If the API response indicates an error (e.g., validation).
 */
const createTask = async (taskData) => {
  try {
    const response = await fetch(`${API_BASE_URL}/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(taskData),
    });

    if (!response.ok) {
      /** @type {{error: string}} */
      const error = await response.json();
      throw new Error(error.error);
    }

    /** @type {Task} */
    const newTask = await response.json();
    return newTask;
  } catch (error) {
    console.error("Error creating task:", /** @type {Error} */ (error).message);
  }
};

/**
 * Performs a full update of an existing task on the backend.
 * @param {number} id - The ID of the task to update.
 * @param {Partial<Task>} updates - An object containing the fields to update.
 * @returns {Promise<Task | undefined>} A promise that resolves to the updated task object, or undefined if an error occurs.
 * @throws {Error} If the API response indicates an error (e.g., task not found).
 */
const updateTask = async (id, updates) => {
  try {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      /** @type {{error: string}} */
      const error = await response.json();
      throw new Error(error.error);
    }

    /** @type {Task} */
    const updatedTask = await response.json();
    return updatedTask;
  } catch (error) {
    console.error("Error updating task:", /** @type {Error} */ (error).message);
  }
};

/**
 * Performs a partial update of an existing task on the backend.
 * @param {number} id - The ID of the task to partially update.
 * @param {Partial<Task>} partialUpdates - An object containing the fields to partially update.
 * @returns {Promise<Task | undefined>} A promise that resolves to the updated task object, or undefined if an error occurs.
 * @throws {Error} If the API response indicates an error (e.g., task not found).
 */
const patchTask = async (id, partialUpdates) => {
  try {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(partialUpdates),
    });

    if (!response.ok) {
      /** @type {{error: string}} */
      const error = await response.json();
      throw new Error(error.error);
    }

    /** @type {Task} */
    const updatedTask = await response.json();
    return updatedTask;
  } catch (error) {
    console.error("Error patching task:", /** @type {Error} */ (error).message);
  }
};

/**
 * Deletes a task from the backend.
 * @param {number} id - The ID of the task to delete.
 * @returns {Promise<{message: string, id: number} | undefined>} A promise that resolves to a confirmation object, or undefined if an error occurs.
 * @throws {Error} If the API response indicates an error (e.g., task not found).
 */
const deleteTask = async (id) => {
  try {
    const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      /** @type {{error: string}} */
      const error = await response.json();
      throw new Error(error.error);
    }

    /** @type {{message: string, id: number}} */
    const result = await response.json();
    return result;
  } catch (error) {
    console.error("Error deleting task:", /** @type {Error} */ (error).message);
  }
};

/**
 * Retrieves a category along with all its associated tasks from the backend.
 * @param {number} categoryId - The ID of the category.
 * @returns {Promise<{category: Category, tasks: Task[]} | undefined>} A promise that resolves to an object containing the category and its tasks, or undefined if an error occurs.
 * @throws {Error} If the category is not found.
 */
const getCategoryWithTasks = async (categoryId) => {
  try {
    const response = await fetch(`${API_BASE_URL}/categories/${categoryId}/tasks`);
    if (!response.ok) {
      throw new Error(`Category not found: ${response.status}`);
    }
    /** @type {{category: Category, tasks: Task[]}} */
    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching category with tasks:", /** @type {Error} */ (error).message);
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