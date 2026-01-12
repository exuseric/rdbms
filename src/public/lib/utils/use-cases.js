import {
  createTask,
  deleteTask,
  getAllCategories,
  getAllTasks,
  getFilteredTasks,
  initDB,
  patchTask,
} from "./api-routes.js";

// Example 1: Load dashboard data
const load = async () => {
  const init = await initDB();

  console.log(init);

  if (init) {
    const [categories, tasks] = await Promise.all([getAllCategories(), getAllTasks()]);
    return { categories, tasks };
  }
};

// Example 2: Toggle task completion
const toggleTaskDone = async (taskId, currentDoneState) => {
  return await patchTask(taskId, { done: !currentDoneState });
};

// Example 3: Get incomplete tasks for a specific category
const getIncompleteTasks = async (categoryId) => {
  return await getFilteredTasks({
    category_id: categoryId,
    done: false,
  });
};

// Example 4: Create task and immediately mark as done
const createAndCompleteTask = async (taskData) => {
  const task = await createTask(taskData);
  if (task) {
    return await patchTask(task.id, { done: true });
  }
};

// Example 5: Move all tasks from one category to another
const moveTasksToCategory = async (fromCategoryId, toCategoryId) => {
  try {
    const tasks = await getFilteredTasks({ category_id: fromCategoryId });

    const updates = tasks.map((task) => patchTask(task.id, { category_id: toCategoryId }));

    await Promise.all(updates);
    console.log(`Moved ${tasks.length} tasks from category ${fromCategoryId} to ${toCategoryId}`);
  } catch (error) {
    console.error("Error moving tasks:", error);
  }
};

// Example 6: Delete all completed tasks
const deleteCompletedTasks = async () => {
  try {
    const completedTasks = await getFilteredTasks({ done: true });

    const deletions = completedTasks.map((task) => deleteTask(task.id));
    await Promise.all(deletions);

    console.log(`Deleted ${completedTasks.length} completed tasks`);
  } catch (error) {
    console.error("Error deleting completed tasks:", error);
  }
};

// Example 7: Get task statistics
const getTaskStatistics = async () => {
  const tasks = await getAllTasks();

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

  console.log("Task Statistics:", stats);
  return stats;
};

export {
  createAndCompleteTask,
  deleteCompletedTasks,
  getIncompleteTasks,
  getTaskStatistics,
  load,
  moveTasksToCategory,
  toggleTaskDone,
};
