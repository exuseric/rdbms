/**
 * @typedef {import('../app.js').Category} Category
 * @typedef {import('../app.js').Task} Task
 */

import {
  createCategory,
  createTask,
  deleteTask,
  getAllCategories,
  getAllTasks,
  getFilteredTasks,
  initDB,
  patchTask,
} from "./api-routes.js";

/**
 * @file This file contains a collection of "use case" functions that encapsulate
 * higher-level application logic by coordinating interactions with the backend API.
 * These functions abstract away direct API calls, making the main application
 * logic cleaner and more focused on UI/UX.
 */

/** @type {boolean} */
let isInitialized = false;

/**
 * Initializes the backend database if it hasn't been initialized already.
 * This ensures that tables and sample data are ready before the application starts.
 * @returns {Promise<void>}
 */
const init = async () => {
  if (isInitialized) return;
  /** @type {boolean | undefined} */
  const success = await initDB();
  if (success) {
    isInitialized = true;
  }
};

/**
 * Loads all initial dashboard data, including categories and tasks.
 * @returns {Promise<{categories: Category[], tasks: Task[]} | undefined>} An object containing arrays of categories and tasks.
 */
const load = async () => {
  /** @type {[Promise<Category[] | undefined>, Promise<Task[] | undefined>]} */
  const [categories, tasks] = await Promise.all([getAllCategories(), getAllTasks()]);
  return { categories: categories || [], tasks: tasks || [] };
};

/**
 * Toggles the 'done' status of a specific task.
 * @param {number} taskId - The ID of the task to toggle.
 * @param {boolean} currentDoneState - The current completion status of the task.
 * @returns {Promise<Task | undefined>} The updated task object.
 */
const toggleTaskDone = async (taskId, currentDoneState) => {
  return await patchTask(taskId, { done: !currentDoneState });
};

/**
 * Retrieves incomplete tasks for a specific category.
 * @param {number} categoryId - The ID of the category.
 * @returns {Promise<Task[] | undefined>} An array of incomplete tasks.
 */
const getIncompleteTasks = async (categoryId) => {
  return await getFilteredTasks({
    category_id: categoryId,
    done: false,
  });
};

/**
 * Creates a new task with a randomly generated ID and default 'done' status.
 * @param {object} taskData - The data for the new task.
 * @param {string} taskData.title - The title of the task.
 * @param {string} [taskData.description] - The description of the task.
 * @param {number} taskData.category_id - The ID of the category the task belongs to.
 * @returns {Promise<Task | undefined>} The newly created task object.
 */
const createNewTask = async ({ title, description, category_id }) => {
  /** @type {Task} */
  const data = {
    id: Math.floor(Math.random() * 10000), // Client-side ID generation
    title,
    description: description || "",
    done: false,
    category_id,
    created_at: new Date().toISOString(), // Client-side timestamp
  };
  return await createTask(data);
};

/**
 * Moves all tasks from one category to another.
 * @param {number} fromCategoryId - The ID of the source category.
 * @param {number} toCategoryId - The ID of the destination category.
 * @returns {Promise<void>}
 */
const moveTasksToCategory = async (fromCategoryId, toCategoryId) => {
  try {
    /** @type {Task[] | undefined} */
    const tasks = await getFilteredTasks({ category_id: fromCategoryId });
    if (!tasks) return;

    /** @type {Promise<Task | undefined>[]} */
    const updates = tasks.map((task) => patchTask(task.id, { category_id: toCategoryId }));

    await Promise.all(updates);
  } catch (error) {
    console.error("Error moving tasks:", /** @type {Error} */ (error).message);
  }
};

/**
 * Deletes all completed tasks from the database.
 * @returns {Promise<void>}
 */
const deleteCompletedTasks = async () => {
  try {
    /** @type {Task[] | undefined} */
    const completedTasks = await getFilteredTasks({ done: true });
    if (!completedTasks) return;

    /** @type {Promise<{message: string, id: number} | undefined>[]} */
    const deletions = completedTasks.map((task) => deleteTask(task.id));
    await Promise.all(deletions);
  } catch (error) {
    console.error("Error deleting completed tasks:", /** @type {Error} */ (error).message);
  }
};

/**
 * Retrieves and calculates various statistics about tasks.
 * @returns {Promise<{total: number, completed: number, pending: number, byCategory: Object.<number, {total: number, completed: number, pending: number}>} | undefined>} Task statistics.
 */
const getTaskStatistics = async () => {
  /** @type {Task[] | undefined} */
  const tasks = await getAllTasks();
  if (!tasks) return;

  /** @type {{total: number, completed: number, pending: number, byCategory: Object.<number, {total: number, completed: number, pending: number}>}} */
  const stats = {
    total: tasks.length,
    completed: tasks.filter((t) => t.done).length,
    pending: tasks.filter((t) => !t.done).length,
    byCategory: {},
  };

  tasks.forEach((task) => {
    if (!stats.byCategory[task.category_id]) {
      stats.byCategory[task.category_id] = { total: 0, completed: 0, pending: 0 };
    }
    stats.byCategory[task.category_id].total++;
    if (task.done) {
      stats.byCategory[task.category_id].completed++;
    } else {
      stats.byCategory[task.category_id].pending++;
    }
  });

  return stats;
};

/**
 * Creates a new category with a randomly generated ID and a default color.
 * @param {string} name - The name of the new category.
 * @returns {Promise<Category | undefined>} The newly created category object.
 */
const createNewCategory = async (name) => {
  /** @type {Category} */
  const data = {
    id: Math.floor(Math.random() * 10000), // Client-side ID generation
    name,
    color: "#4ca", // Default color
  };

  return await createCategory(data);
};

export {
  createNewTask,
  deleteCompletedTasks,
  getIncompleteTasks,
  getTaskStatistics,
  init,
  load,
  moveTasksToCategory,
  toggleTaskDone,
  createNewCategory,
};