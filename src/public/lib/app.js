/**
 * @typedef {object} Category
 * @property {number} id - Unique identifier for the category.
 * @property {string} name - Name of the category.
 * @property {string} color - Hex color code for the category.
 */

/**
 * @typedef {object} Task
 * @property {number} id - Unique identifier for the task.
 * @property {string} title - The title/name of the task.
 * @property {string} [description] - Optional detailed description of the task.
 * @property {boolean} done - Completion status of the task.
 * @property {number} category_id - The ID of the category the task belongs to.
 * @property {string} created_at - ISO string timestamp when the task was created.
 */

/**
 * @typedef {object} AppState
 * @property {Category[]} categories - List of all categories.
 * @property {Task[]} tasks - List of all tasks.
 * @property {number | null} activeTabId - The ID of the currently active category tab.
 * @property {Object<number, "incomplete" | "all">} filters - Stores filter settings (e.g., "incomplete" or "all") for each category, keyed by category ID.
 */

import {
  load,
  createNewTask,
  createNewCategory,
  init,
  toggleTaskDone,
  deleteCompletedTasks,
  getTaskStatistics,
} from "./utils/use-cases.js";
import { deleteTask, updateTask, patchTask } from "./utils/api-routes.js";

/**
 * Main application logic for the frontend task manager.
 * Manages UI state, DOM manipulation, event handling, and
 * interaction with backend API services.
 */

// =============================================================================
// STATE MANAGEMENT
// =============================================================================
/** @type {AppState} */
const state = {
  categories: [],
  tasks: [],
  activeTabId: null,
  filters: {}, // Track filters per category
};

// =============================================================================
// DOM ELEMENT CACHE
// =============================================================================
/**
 * A cached collection of frequently accessed DOM elements.
 * Uses getters to ensure elements are retrieved when accessed, not just on script load.
 * @type {Object.<string, HTMLElement>}
 */
const elements = {
  get createTaskForm() {
    return /** @type {HTMLFormElement} */ (document.getElementById("createTaskForm"));
  },
  get chooseCategory() {
    return /** @type {HTMLSelectElement} */ (document.getElementById("chooseCategory"));
  },
  get taskDescription() {
    return /** @type {HTMLTextAreaElement} */ (document.getElementById("taskDescription"));
  },
  get createCategoryForm() {
    return /** @type {HTMLFormElement} */ (document.getElementById("createCategoryForm"));
  },
  get toggleCategoryForm() {
    return /** @type {HTMLButtonElement} */ (document.getElementById("toggleCategoryForm"));
  },
  get cancelCategoryForm() {
    return /** @type {HTMLButtonElement} */ (document.getElementById("cancelCategoryForm"));
  },
  get tabsContainer() {
    return /** @type {HTMLDivElement} */ (document.getElementById("tabsContainer"));
  },
  get panelsContainer() {
    return /** @type {HTMLDivElement} */ (document.getElementById("panelsContainer"));
  },
  get emptyState() {
    return /** @type {HTMLDivElement} */ (document.getElementById("emptyState"));
  },
  get tabTemplate() {
    return /** @type {HTMLTemplateElement} */ (document.getElementById("tabTemplate"));
  },
  get panelTemplate() {
    return /** @type {HTMLTemplateElement} */ (document.getElementById("panelTemplate"));
  },
  get taskTemplate() {
    return /** @type {HTMLTemplateElement} */ (document.getElementById("taskTemplate"));
  },
  get clearCompletedBtn() {
    return /** @type {HTMLButtonElement} */ (document.getElementById("clearCompletedBtn"));
  },
  get statsContainer() {
    return /** @type {HTMLDivElement} */ (document.getElementById("statsContainer"));
  },
  get statTotal() {
    return /** @type {HTMLSpanElement} */ (document.getElementById("statTotal"));
  },
  get statCompleted() {
    return /** @type {HTMLSpanElement} */ (document.getElementById("statCompleted"));
  },
  get statPending() {
    return /** @type {HTMLSpanElement} */ (document.getElementById("statPending"));
  },
  get editTaskModal() {
    return /** @type {HTMLDivElement} */ (document.getElementById("editTaskModal"));
  },
  get editTaskForm() {
    return /** @type {HTMLFormElement} */ (document.getElementById("editTaskForm"));
  },
  get editTaskId() {
    return /** @type {HTMLInputElement} */ (document.getElementById("editTaskId"));
  },
  get editTaskName() {
    return /** @type {HTMLInputElement} */ (document.getElementById("editTaskName"));
  },
  get editTaskDescription() {
    return /** @type {HTMLTextAreaElement} */ (document.getElementById("editTaskDescription"));
  },
  get editTaskCategory() {
    return /** @type {HTMLSelectElement} */ (document.getElementById("editTaskCategory"));
  },
  get editTaskDone() {
    return /** @type {HTMLInputElement} */ (document.getElementById("editTaskDone"));
  },
  get closeEditModal() {
    return /** @type {HTMLButtonElement} */ (document.getElementById("closeEditModal"));
  },
  get cancelEditModal() {
    return /** @type {HTMLButtonElement} */ (document.getElementById("cancelEditModal"));
  },
  get toastContainer() {
    return /** @type {HTMLDivElement} */ (document.getElementById("toastContainer"));
  },
  get loadingOverlay() {
    return /** @type {HTMLDivElement} */ (document.getElementById("loadingOverlay"));
  },
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================
/**
 * Displays the loading overlay.
 * @returns {void}
 */
const showLoading = () => {
  elements.loadingOverlay.style.display = "flex";
};

/**
 * Hides the loading overlay.
 * @returns {void}
 */
const hideLoading = () => {
  elements.loadingOverlay.style.display = "none";
};

/**
 * Displays a toast notification message.
 * @param {string} message - The message to display.
 * @param {"info" | "success" | "error"} [type="info"] - The type of toast (info, success, error) for styling.
 * @returns {void}
 */
const showToast = (message, type = "info") => {
  /** @type {HTMLDivElement} */
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;

  elements.toastContainer.appendChild(toast);

  // Trigger animation
  setTimeout(() => toast.classList.add("show"), 10);

  // Remove after 3 seconds
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};

// =============================================================================
// MODAL FUNCTIONS
// =============================================================================
/**
 * Opens the task edit modal and pre-fills it with the task's current data.
 * @param {number} taskId - The ID of the task to edit.
 * @returns {void}
 */
const openEditModal = (taskId) => {
  /** @type {Task | undefined} */
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  elements.editTaskId.value = String(task.id);
  elements.editTaskName.value = task.title || "";
  elements.editTaskDescription.value = task.description || "";
  elements.editTaskDone.checked = task.done || false;

  // Populate category dropdown
  elements.editTaskCategory.innerHTML = state.categories
    .map((cat) => `<option value="${cat.id}" ${cat.id === task.category_id ? "selected" : ""}>${cat.name}</option>`)
    .join("");

  elements.editTaskModal.style.display = "flex";
};

/**
 * Closes the task edit modal and resets the form.
 * @returns {void}
 */
const closeEditModal = () => {
  elements.editTaskModal.style.display = "none";
  elements.editTaskForm.reset();
};

// =============================================================================
// UI RENDERING FUNCTIONS
// =============================================================================
/**
 * Updates the task count displayed on a category tab.
 * @param {number} categoryId - The ID of the category whose count needs updating.
 * @returns {void}
 */
const updateCategoryCount = (categoryId) => {
  /** @type {HTMLElement | null} */
  const tab = document.getElementById(`tab-${categoryId}`);
  if (!tab) return;

  /** @type {number} */
  const count = state.tasks.filter((t) => t.category_id === categoryId).length;
  /** @type {HTMLElement | null} */
  const countSpan = tab.querySelector(".tab-count");
  if (countSpan) {
    countSpan.textContent = String(count);
  }
};

/**
 * Adds a category to the UI, including its dropdown option and tab/panel.
 * @param {Category} category - The category object to add.
 * @returns {void}
 */
const addCategoryToUI = (category) => {
  if (!category?.id || !category?.name) {
    return;
  }

  // Add to select dropdowns
  /** @type {HTMLOptionElement} */
  const option = document.createElement("option");
  option.value = String(category.id);
  option.textContent = category.name;
  elements.chooseCategory.appendChild(option);

  // Add to tabs
  /** @type {DocumentFragment} */
  const tabClone = elements.tabTemplate.content.cloneNode(true);
  /** @type {HTMLElement} */
  const tab = /** @type {HTMLElement} */ (tabClone.querySelector('[role="tab"]'));
  /** @type {HTMLElement | null} */
  const tabName = tab.querySelector(".tab-name");

  tab.id = `tab-${category.id}`;
  if (tabName) tabName.textContent = category.name;
  tab.setAttribute("aria-controls", `panel-${category.id}`);

  /** @type {NodeListOf<HTMLElement>} */
  const existingTabs = elements.tabsContainer.querySelectorAll('[role="tab"]');
  if (existingTabs.length === 0) {
    tab.setAttribute("aria-selected", "true");
    tab.tabIndex = 0;
    state.activeTabId = category.id;
  } else {
    tab.setAttribute("aria-selected", "false");
    tab.tabIndex = -1;
  }

  elements.tabsContainer.appendChild(tab);

  // Add panel
  /** @type {DocumentFragment} */
  const panelClone = elements.panelTemplate.content.cloneNode(true);
  /** @type {HTMLElement} */
  const panel = /** @type {HTMLElement} */ (panelClone.querySelector('[role="tabpanel"]'));
  panel.id = `panel-${category.id}`;
  panel.setAttribute("aria-labelledby", tab.id);
  panel.hidden = state.activeTabId !== category.id;

  // Setup filter buttons
  /** @type {HTMLButtonElement | null} */
  const filterIncomplete = panel.querySelector(".filter-incomplete");
  /** @type {HTMLButtonElement | null} */
  const filterAll = panel.querySelector(".filter-all");

  if (filterIncomplete) {
    filterIncomplete.addEventListener("click", () => filterTasksInPanel(category.id, "incomplete"));
  }
  if (filterAll) {
    filterAll.addEventListener("click", () => filterTasksInPanel(category.id, "all"));
  }

  elements.panelsContainer.appendChild(panel);

  /** @type {Category | undefined} */
  const existingCategory = state.categories.find((c) => c.id === category.id);
  if (!existingCategory) {
    state.categories.push(category);
  }

  updateCategoryCount(category.id);
};

/**
 * Adds a task to the UI for its respective category panel.
 * @param {Task} task - The task object to add.
 * @returns {void}
 */
const addTaskToUI = (task) => {
  if (!task?.id || !task?.category_id) {
    return;
  }

  elements.emptyState.setAttribute("data-visible", "false");

  /** @type {HTMLElement | null} */
  const panel = document.getElementById(`panel-${task.category_id}`);
  if (!panel) {
    return;
  }

  /** @type {HTMLElement | null} */
  const tasksList = panel.querySelector("#tasksList");
  if (!tasksList) {
    return;
  }

  // Check if task already exists
  /** @type {HTMLElement | null} */
  const existingTask = tasksList.querySelector(`li[data-task-id="${task.id}"]`);
  if (existingTask) {
    return;
  }

  /** @type {HTMLLIElement} */
  const listItem = document.createElement("li");
  listItem.dataset.taskId = String(task.id);
  listItem.dataset.done = task.done ? "true" : "false";

  /** @type {DocumentFragment} */
  const clone = elements.taskTemplate.content.cloneNode(true);

  /** @type {HTMLInputElement | null} */
  const checkbox = clone.querySelector(".task-check");
  if (checkbox) {
    checkbox.id = `task-check-${task.id}`;
    checkbox.checked = task.done || false;
    checkbox.dataset.taskId = String(task.id);
    checkbox.addEventListener("change", handleTaskToggle);
  }

  /** @type {HTMLLabelElement | null} */
  const label = clone.querySelector(".task-label");
  if (label) {
    label.setAttribute("for", `task-check-${task.id}`);
    label.textContent = task.title || "";
  }

  /** @type {HTMLParagraphElement | null} */
  const descElement = clone.querySelector(".task-desc");
  if (descElement) {
    descElement.textContent = task.description || "";
    descElement.style.display = task.description ? "block" : "none";
  }

  /** @type {HTMLButtonElement | null} */
  const editBtn = clone.querySelector(".task-edit");
  if (editBtn) {
    editBtn.dataset.taskId = String(task.id);
    editBtn.addEventListener("click", () => openEditModal(task.id));
  }

  /** @type {HTMLButtonElement | null} */
  const deleteBtn = clone.querySelector(".task-delete");
  if (deleteBtn) {
    deleteBtn.dataset.taskId = String(task.id);
    deleteBtn.addEventListener("click", () => handleTaskDelete(task.id));
  }

  listItem.appendChild(clone);
  tasksList.prepend(listItem);

  /** @type {number} */
  const existingTaskIndex = state.tasks.findIndex((t) => t.id === task.id);
  if (existingTaskIndex >= 0) {
    state.tasks[existingTaskIndex] = task;
  } else {
    state.tasks.unshift(task);
  }

  updateCategoryCount(task.category_id);
  updateTaskStats();
};

/**
 * Removes a task from the UI.
 * @param {number} taskId - The ID of the task to remove.
 * @returns {void}
 */
const removeTaskFromUI = (taskId) => {
  /** @type {number} */
  const numTaskId = parseInt(String(taskId), 10);
  /** @type {HTMLElement | null} */
  const listItem = document.querySelector(`li[data-task-id="${numTaskId}"]`);
  /** @type {number | undefined} */
  const categoryId = state.tasks.find((t) => t.id === numTaskId)?.category_id;

  if (listItem) {
    listItem.remove();
  }

  state.tasks = state.tasks.filter((t) => t.id !== numTaskId);

  if (state.tasks.length === 0) {
    elements.emptyState.setAttribute("data-visible", "true");
  }

  if (categoryId) {
    updateCategoryCount(categoryId);
  }
  updateTaskStats();
};

/**
 * Updates a task's information in the UI.
 * @param {number} taskId - The ID of the task to update.
 * @param {Partial<Task>} updates - An object containing the properties to update.
 * @returns {void}
 */
const updateTaskInUI = (taskId, updates) => {
  /** @type {number} */
  const numTaskId = parseInt(String(taskId), 10);
  /** @type {number} */
  const taskIndex = state.tasks.findIndex((t) => t.id === numTaskId);

  if (taskIndex < 0) {
    console.error(`Task with ID ${numTaskId} not found in state.`);
    return;
  }

  /** @type {number | undefined} */
  const oldCategoryId = state.tasks[taskIndex]?.category_id;

  // Merge updates into the task
  state.tasks[taskIndex] = { ...state.tasks[taskIndex], ...updates };
  /** @type {Task} */
  const updatedTask = state.tasks[taskIndex];

  /** @type {HTMLElement | null} */
  const listItem = document.querySelector(`li[data-task-id="${numTaskId}"]`);

  // If category changed, move the task
  if (updates.category_id && updates.category_id !== oldCategoryId) {
    if (listItem) {
      listItem.remove();
    }
    addTaskToUI(updatedTask); // Pass the full updated task object
    if (oldCategoryId) updateCategoryCount(oldCategoryId);
    updateCategoryCount(updatedTask.category_id);
    return;
  }

  if (!listItem) return;

  // Update checkbox
  if (updates.done !== undefined) {
    /** @type {HTMLInputElement | null} */
    const checkbox = listItem.querySelector(".task-check");
    if (checkbox) {
      checkbox.checked = updatedTask.done;
    }
    listItem.dataset.done = updatedTask.done ? "true" : "false";
  }

  // Update label
  if (updates.title !== undefined) {
    /** @type {HTMLLabelElement | null} */
    const label = listItem.querySelector(".task-label");
    if (label) {
      label.textContent = updatedTask.title || "";
    }
  }

  // Update description
  if (updates.description !== undefined) {
    /** @type {HTMLParagraphElement | null} */
    const desc = listItem.querySelector(".task-desc");
    if (desc) {
      desc.textContent = updatedTask.description;
      desc.style.display = updatedTask.description ? "block" : "none";
    }
  }

  updateTaskStats();
};

// =============================================================================
// FILTER FUNCTIONS
// =============================================================================
/**
 * Filters tasks displayed in a specific category panel based on their completion status.
 * @param {number} categoryId - The ID of the category panel to filter.
 * @param {"incomplete" | "all"} filterType - The type of filter to apply ("incomplete" to show only pending, "all" to show all tasks).
 * @returns {void}
 */
const filterTasksInPanel = (categoryId, filterType) => {
  /** @type {HTMLElement | null} */
  const panel = document.getElementById(`panel-${categoryId}`);
  if (!panel) return;

  /** @type {HTMLElement | null} */
  const tasksList = panel.querySelector("#tasksList");
  if (!tasksList) return;
  /** @type {NodeListOf<HTMLLIElement>} */
  const tasks = tasksList.querySelectorAll("li");

  /** @type {HTMLButtonElement | null} */
  const filterIncomplete = panel.querySelector(".filter-incomplete");
  /** @type {HTMLButtonElement | null} */
  const filterAll = panel.querySelector(".filter-all");

  if (filterType === "incomplete") {
    tasks.forEach((task) => {
      /** @type {boolean} */
      const isDone = task.dataset.done === "true";
      task.style.display = isDone ? "none" : "";
    });
    if (filterIncomplete) filterIncomplete.style.display = "none";
    if (filterAll) filterAll.style.display = "inline-flex";
    state.filters[categoryId] = "incomplete";
  } else {
    tasks.forEach((task) => {
      task.style.display = "";
    });
    if (filterIncomplete) filterIncomplete.style.display = "inline-flex";
    if (filterAll) filterAll.style.display = "none";
    state.filters[categoryId] = "all";
  }
};

// =============================================================================
// EVENT HANDLERS
// =============================================================================
/**
 * Handles the toggling of a task's completion status.
 * @param {Event} e - The change event from the checkbox.
 * @returns {Promise<void>}
 */
const handleTaskToggle = async (e) => {
  /** @type {HTMLInputElement} */
  const checkbox = /** @type {HTMLInputElement} */ (e.target);
  /** @type {number} */
  const taskId = parseInt(checkbox.dataset.taskId || "", 10);
  /** @type {boolean} */
  const newDoneState = checkbox.checked;
  /** @type {boolean} */
  const previousState = !newDoneState; // Revert if API call fails

  try {
    /** @type {Task | undefined} */
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error("Task not found");

    /** @type {Task | undefined} */
    const updatedTask = await toggleTaskDone(taskId, previousState);

    if (updatedTask) {
      updateTaskInUI(taskId, { done: updatedTask.done });
      showToast(updatedTask.done ? "Task completed!" : "Task reopened", "success");
    }
  } catch (error) {
    console.error("Failed to update task:", error);
    checkbox.checked = previousState; // Revert UI on error
    showToast("Failed to update task", "error");
  }
};

/**
 * Handles the deletion of a task.
 * @param {number} taskId - The ID of the task to delete.
 * @returns {Promise<void>}
 */
const handleTaskDelete = async (taskId) => {
  if (!confirm("Are you sure you want to delete this task?")) return;

  try {
    showLoading();
    /** @type {object | undefined} */
    const result = await deleteTask(taskId);

    if (result) {
      removeTaskFromUI(taskId);
      showToast("Task deleted successfully", "success");
    }
  } catch (error) {
    console.error("Failed to delete task:", error);
    showToast("Failed to delete task", "error");
  } finally {
    hideLoading();
  }
};

/**
 * Handles the submission of the edit task form.
 * @param {Event} e - The submit event from the form.
 * @returns {Promise<void>}
 */
const handleEditTask = async (e) => {
  e.preventDefault();

  /** @type {number} */
  const taskId = parseInt(elements.editTaskId.value, 10);
  /** @type {FormData} */
  const formData = new FormData(/** @type {HTMLFormElement} */ (e.currentTarget));

  /** @type {Partial<Task>} */
  const updates = {
    title: /** @type {string} */ (formData.get("taskName"))?.trim(),
    description: /** @type {string} */ (formData.get("taskDescription"))?.trim() || "",
    category_id: parseInt(/** @type {string} */ (formData.get("taskCategory")), 10),
    done: formData.get("taskDone") === "on",
  };

  try {
    showLoading();
    /** @type {Task | undefined} */
    const updatedTask = await updateTask(taskId, updates);

    if (updatedTask) {
      updateTaskInUI(taskId, updatedTask);
      closeEditModal();
      showToast("Task updated successfully", "success");
    }
  } catch (error) {
    console.error("Failed to update task:", error);
    showToast("Failed to update task", "error");
  } finally {
    hideLoading();
  }
};

/**
 * Handles the clearing of all completed tasks.
 * @returns {Promise<void>}
 */
const handleClearCompleted = async () => {
  /** @type {number} */
  const completedCount = state.tasks.filter((t) => t.done).length;

  if (completedCount === 0) {
    showToast("No completed tasks to clear", "info");
    return;
  }

  if (!confirm(`Delete ${completedCount} completed task${completedCount > 1 ? "s" : ""}?`)) {
    return;
  }

  try {
    showLoading();
    await deleteCompletedTasks();

    /** @type {number[]} */
    const completedTaskIds = state.tasks.filter((t) => t.done).map((t) => t.id);

    completedTaskIds.forEach((id) => removeTaskFromUI(id));

    showToast(`Deleted ${completedCount} task${completedCount > 1 ? "s" : ""}`, "success");
  } catch (error) {
    console.error("Failed to clear completed tasks:", error);
    showToast("Failed to clear completed tasks", "error");
  } finally {
    hideLoading();
  }
};

// =============================================================================
// STATISTICS
// =============================================================================
/**
 * Updates the displayed task statistics (total, completed, pending).
 * @returns {Promise<void>}
 */
const updateTaskStats = async () => {
  try {
    /** @type {{total: number, completed: number, pending: number}} */
    const stats = await getTaskStatistics();

    elements.statTotal.textContent = String(stats.total);
    elements.statCompleted.textContent = String(stats.completed);
    elements.statPending.textContent = String(stats.pending);
  } catch (error) {
    console.error("Failed to update stats:", error);
  }
};

// =============================================================================
// POPULATE FUNCTIONS
// =============================================================================
/**
 * Populates the category dropdown filter and then the category tabs.
 * @param {Category[]} categories - An array of category objects.
 * @returns {void}
 */
const populateCategoriesFilter = (categories) => {
  if (!Array.isArray(categories)) return;

  elements.chooseCategory.innerHTML = '<option value="">Select a category</option>';

  categories.forEach((category) => {
    /** @type {HTMLOptionElement} */
    const option = document.createElement("option");
    option.value = String(category.id);
    option.textContent = category.name;
    elements.chooseCategory.appendChild(option);
  });

  populateCategoryTabs(categories);
};

/**
 * Populates the UI with category tabs and their corresponding panels.
 * @param {Category[]} categories - An array of category objects.
 * @returns {void}
 */
const populateCategoryTabs = (categories) => {
  elements.tabsContainer.innerHTML = "";
  elements.panelsContainer.innerHTML = "";

  categories.forEach((category, index) => {
    /** @type {boolean} */
    const isFirst = index === 0;

    // Tab
    /** @type {DocumentFragment} */
    const tabClone = elements.tabTemplate.content.cloneNode(true);
    /** @type {HTMLElement} */
    const tab = /** @type {HTMLElement} */ (tabClone.querySelector('[role="tab"]'));
    /** @type {HTMLElement | null} */
    const tabName = tab.querySelector(".tab-name");

    tab.id = `tab-${category.id}`;
    if (tabName) tabName.textContent = category.name;
    tab.setAttribute("aria-controls", `panel-${category.id}`);
    tab.setAttribute("aria-selected", isFirst ? "true" : "false");
    tab.tabIndex = isFirst ? 0 : -1;
    elements.tabsContainer.appendChild(tab);

    // Panel
    /** @type {DocumentFragment} */
    const panelClone = elements.panelTemplate.content.cloneNode(true);
    /** @type {HTMLElement} */
    const panel = /** @type {HTMLElement} */ (panelClone.querySelector('[role="tabpanel"]'));
    panel.id = `panel-${category.id}`;
    panel.setAttribute("aria-labelledby", tab.id);
    panel.hidden = !isFirst;

    /** @type {HTMLButtonElement | null} */
    const filterIncomplete = panel.querySelector(".filter-incomplete");
    /** @type {HTMLButtonElement | null} */
    const filterAll = panel.querySelector(".filter-all");
    if (filterIncomplete) {
      filterIncomplete.addEventListener("click", () => filterTasksInPanel(category.id, "incomplete"));
    }
    if (filterAll) {
      filterAll.addEventListener("click", () => filterTasksInPanel(category.id, "all"));
    }

    elements.panelsContainer.appendChild(panel);

    if (isFirst) state.activeTabId = category.id;
  });

  state.categories = categories;
};

/**
 * Populates the UI with tasks, adding them to their respective category panels.
 * @param {Task[]} tasks - An array of task objects.
 * @returns {void}
 */
const populateTasksByCategory = (tasks) => {
  if (!Array.isArray(tasks)) return;

  if (tasks.length === 0) {
    elements.emptyState.setAttribute("data-visible", "true");
    state.tasks = [];
    return;
  }

  elements.emptyState.setAttribute("data-visible", "false");
  tasks.forEach(addTaskToUI);
};

// =============================================================================
// TAB NAVIGATION
// =============================================================================
/**
 * Returns a NodeList of all tab elements.
 * @returns {NodeListOf<HTMLElement>}
 */
const tabs = () => document.querySelectorAll('[role="tab"]');
/**
 * Returns a NodeList of all tab panel elements.
 * @returns {NodeListOf<HTMLElement>}
 */
const panels = () => document.querySelectorAll('[role="tabpanel"]');

/**
 * Activates a specific tab, making its content panel visible and updating ARIA attributes.
 * @param {HTMLElement} tab - The tab element to activate.
 * @returns {void}
 */
const activateTab = (tab) => {
  if (!tab) return;

  /** @type {number | null} */
  const categoryId = parseInt(tab.id.replace("tab-", ""), 10);
  state.activeTabId = categoryId;

  tabs().forEach((t) => {
    t.setAttribute("aria-selected", "false");
    t.tabIndex = -1;
  });

  panels().forEach((p) => (p.hidden = true));

  tab.setAttribute("aria-selected", "true");
  tab.tabIndex = 0;

  /** @type {HTMLElement | null} */
  const panel = document.getElementById(tab.getAttribute("aria-controls") || "");
  if (panel) panel.hidden = false;

  tab.focus();
};

// =============================================================================
// DATA LOADING
// =============================================================================
/**
 * Loads initial application data (categories and tasks) from the backend API
 * and populates the UI.
 * @returns {Promise<void>}
 */
const loadData = async () => {
  try {
    showLoading();
    /** @type {{categories: Category[], tasks: Task[]} | undefined} */
    const data = await load();
    if (!data) return;

    populateCategoriesFilter(data.categories || []);
    populateTasksByCategory(data.tasks.reverse() || []);
  } catch (error) {
    console.error("Failed to load data:", error);
    showToast("Failed to load data", "error");
  } finally {
    hideLoading();
  }
};

// =============================================================================
// EVENT LISTENERS
// =============================================================================
/**
 * Sets up all global and form-specific event listeners for the application.
 * @returns {void}
 */
const setupEventListeners = () => {
  // Task form
  elements.createTaskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    /** @type {FormData} */
    const formData = new FormData(/** @type {HTMLFormElement} */ (e.currentTarget));
    /** @type {string | null | undefined} */
    const taskName = /** @type {string} */ (formData.get("taskName"))?.trim();
    /** @type {string | null | undefined} */
    const taskDescription = /** @type {string} */ (formData.get("taskDescription"))?.trim();
    /** @type {string | null | undefined} */
    const taskCategory = /** @type {string} */ (formData.get("taskCategory"));

    if (!taskName || !taskCategory) {
      showToast("Please fill in all required fields", "error");
      return;
    }

    try {
      showLoading();
      /** @type {Task | undefined} */
      const task = await createNewTask({
        title: taskName,
        description: taskDescription || "",
        category_id: parseInt(taskCategory, 10),
      });

      if (task) {
        addTaskToUI(task);
        elements.createTaskForm.reset();
        showToast("Task created successfully", "success");
      }
    } catch (error) {
      console.error("Failed to create task:", error);
      showToast("Failed to create task", "error");
    } finally {
      hideLoading();
    }
  });

  // Category form toggle
  elements.toggleCategoryForm.addEventListener("click", () => {
    elements.createCategoryForm.style.display = "block";
    elements.toggleCategoryForm.style.display = "none";
    document.getElementById("createCategory")?.focus();
  });

  elements.cancelCategoryForm.addEventListener("click", () => {
    elements.createCategoryForm.style.display = "none";
    elements.toggleCategoryForm.style.display = "inline-flex";
    elements.createCategoryForm.reset();
  });

  // Category form
  elements.createCategoryForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    /** @type {FormData} */
    const formData = new FormData(/** @type {HTMLFormElement} */ (e.currentTarget));
    /** @type {string | null | undefined} */
    const categoryName = /** @type {string} */ (formData.get("categoryName"))?.trim();

    if (!categoryName) {
      showToast("Please enter a category name", "error");
      return;
    }

    try {
      showLoading();
      /** @type {Category | undefined} */
      const category = await createNewCategory(categoryName);

      if (category) {
        addCategoryToUI(category);
        elements.createCategoryForm.reset();
        elements.createCategoryForm.style.display = "none";
        elements.toggleCategoryForm.style.display = "inline-flex";
        showToast("Category created successfully", "success");
      }
    } catch (error) {
      console.error("Failed to create category:", error);
      showToast("Failed to create category", "error");
    } finally {
      hideLoading();
    }
  });

  // Edit modal
  elements.editTaskForm.addEventListener("submit", handleEditTask);
  elements.closeEditModal.addEventListener("click", closeEditModal);
  elements.cancelEditModal.addEventListener("click", closeEditModal);
  elements.editTaskModal.addEventListener("click", (e) => {
    if (e.target === elements.editTaskModal) closeEditModal();
  });

  // Bulk actions
  elements.clearCompletedBtn.addEventListener("click", handleClearCompleted);

  // Tab navigation
  elements.tabsContainer.addEventListener("click", (e) => {
    /** @type {HTMLElement | null} */
    const tab = /** @type {HTMLElement | null} */ (e.target.closest('[role="tab"]'));
    if (tab) activateTab(tab);
  });

  elements.tabsContainer.addEventListener("keydown", (e) => {
    /** @type {HTMLElement[]} */
    const tabList = Array.from(tabs());
    /** @type {number} */
    const currentIndex = tabList.indexOf(/** @type {HTMLElement} */ (document.activeElement));
    if (currentIndex === -1) return;

    /** @type {number | undefined} */
    let newIndex;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      newIndex = (currentIndex + 1) % tabList.length;
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      newIndex = (currentIndex - 1 + tabList.length) % tabList.length;
    } else if (e.key === "Home") {
      e.preventDefault();
      newIndex = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      newIndex = tabList.length - 1;
    }

    if (newIndex !== undefined) activateTab(tabList[newIndex]);
  });
};

// =============================================================================
// INITIALIZATION
// =============================================================================
document.addEventListener("DOMContentLoaded", async () => {
  try {
    await init();
    setupEventListeners();
    await loadData();
  } catch (error) {
    console.error("Initialization failed:", error);
    showToast("Application failed to start", "error");
  }
});