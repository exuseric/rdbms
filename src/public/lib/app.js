import {
  load,
  createNewTask,
  createNewCategory,
  init,
  toggleTaskDone,
  deleteCompletedTasks,
  getTaskStatistics,
  getIncompleteTasks,
} from "./utils/use-cases.js";
import { deleteTask, updateTask, patchTask } from "./utils/api-routes.js";

// =============================================================================
// STATE MANAGEMENT
// =============================================================================
const state = {
  categories: [],
  tasks: [],
  activeTabId: null,
  filters: {}, // Track filters per category
};

// =============================================================================
// DOM ELEMENT CACHE
// =============================================================================
const elements = {
  get createTaskForm() {
    return document.getElementById("createTaskForm");
  },
  get chooseCategory() {
    return document.getElementById("chooseCategory");
  },
  get taskDescription() {
    return document.getElementById("taskDescription");
  },
  get createCategoryForm() {
    return document.getElementById("createCategoryForm");
  },
  get toggleCategoryForm() {
    return document.getElementById("toggleCategoryForm");
  },
  get cancelCategoryForm() {
    return document.getElementById("cancelCategoryForm");
  },
  get tabsContainer() {
    return document.getElementById("tabsContainer");
  },
  get panelsContainer() {
    return document.getElementById("panelsContainer");
  },
  get emptyState() {
    return document.getElementById("emptyState");
  },
  get tabTemplate() {
    return document.getElementById("tabTemplate");
  },
  get panelTemplate() {
    return document.getElementById("panelTemplate");
  },
  get taskTemplate() {
    return document.getElementById("taskTemplate");
  },
  get clearCompletedBtn() {
    return document.getElementById("clearCompletedBtn");
  },
  get statsContainer() {
    return document.getElementById("statsContainer");
  },
  get statTotal() {
    return document.getElementById("statTotal");
  },
  get statCompleted() {
    return document.getElementById("statCompleted");
  },
  get statPending() {
    return document.getElementById("statPending");
  },
  get editTaskModal() {
    return document.getElementById("editTaskModal");
  },
  get editTaskForm() {
    return document.getElementById("editTaskForm");
  },
  get editTaskId() {
    return document.getElementById("editTaskId");
  },
  get editTaskName() {
    return document.getElementById("editTaskName");
  },
  get editTaskDescription() {
    return document.getElementById("editTaskDescription");
  },
  get editTaskCategory() {
    return document.getElementById("editTaskCategory");
  },
  get editTaskDone() {
    return document.getElementById("editTaskDone");
  },
  get closeEditModal() {
    return document.getElementById("closeEditModal");
  },
  get cancelEditModal() {
    return document.getElementById("cancelEditModal");
  },
  get toastContainer() {
    return document.getElementById("toastContainer");
  },
  get loadingOverlay() {
    return document.getElementById("loadingOverlay");
  },
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================
const showLoading = () => {
  elements.loadingOverlay.style.display = "flex";
};

const hideLoading = () => {
  elements.loadingOverlay.style.display = "none";
};

const showToast = (message, type = "info") => {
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
const openEditModal = (taskId) => {
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task) return;

  elements.editTaskId.value = task.id;
  elements.editTaskName.value = task.title || task.name || "";
  elements.editTaskDescription.value = task.description || "";
  elements.editTaskDone.checked = task.done || false;

  // Populate category dropdown
  elements.editTaskCategory.innerHTML = state.categories
    .map((cat) => `<option value="${cat.id}" ${cat.id === task.category_id ? "selected" : ""}>${cat.name}</option>`)
    .join("");

  elements.editTaskModal.style.display = "flex";
};

const closeEditModal = () => {
  elements.editTaskModal.style.display = "none";
  elements.editTaskForm.reset();
};

// =============================================================================
// UI RENDERING FUNCTIONS
// =============================================================================
const updateCategoryCount = (categoryId) => {
  const tab = document.getElementById(`tab-${categoryId}`);
  if (!tab) return;

  const count = state.tasks.filter((t) => t.category_id === categoryId).length;
  const countSpan = tab.querySelector(".tab-count");
  if (countSpan) {
    countSpan.textContent = count;
  }
};

const addCategoryToUI = (category) => {
  if (!category?.id || !category?.name) {
    console.error("Invalid category data:", category);
    return;
  }

  // Add to select dropdowns
  const option = document.createElement("option");
  option.value = category.id;
  option.textContent = category.name;
  elements.chooseCategory.appendChild(option);

  // Add to tabs
  const tabClone = elements.tabTemplate.content.cloneNode(true);
  const tab = tabClone.querySelector('[role="tab"]');
  const tabName = tab.querySelector(".tab-name");

  tab.id = `tab-${category.id}`;
  tabName.textContent = category.name;
  tab.setAttribute("aria-controls", `panel-${category.id}`);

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
  const panelClone = elements.panelTemplate.content.cloneNode(true);
  const panel = panelClone.querySelector('[role="tabpanel"]');
  panel.id = `panel-${category.id}`;
  panel.setAttribute("aria-labelledby", tab.id);
  panel.hidden = state.activeTabId !== category.id;

  // Setup filter buttons
  const filterIncomplete = panel.querySelector(".filter-incomplete");
  const filterAll = panel.querySelector(".filter-all");

  filterIncomplete.addEventListener("click", () => filterTasksInPanel(category.id, "incomplete"));
  filterAll.addEventListener("click", () => filterTasksInPanel(category.id, "all"));

  elements.panelsContainer.appendChild(panel);

  const existingCategory = state.categories.find((c) => c.id === category.id);
  if (!existingCategory) {
    state.categories.push(category);
  }

  updateCategoryCount(category.id);
};

const addTaskToUI = (task) => {
  if (!task?.id || !task?.category_id) {
    console.error("Invalid task data:", task);
    return;
  }

  elements.emptyState.setAttribute("data-visible", "false");

  const panel = document.getElementById(`panel-${task.category_id}`);
  if (!panel) {
    console.warn(`Panel not found for category: ${task.category_id}`);
    return;
  }

  const tasksList = panel.querySelector("#tasksList");
  if (!tasksList) {
    console.error("Tasks list not found in panel");
    return;
  }

  // Check if task already exists
  const existingTask = tasksList.querySelector(`li[data-task-id="${task.id}"]`);
  if (existingTask) {
    return;
  }

  const listItem = document.createElement("li");
  listItem.dataset.taskId = task.id;
  listItem.dataset.done = task.done ? "true" : "false";

  const clone = elements.taskTemplate.content.cloneNode(true);

  const checkbox = clone.querySelector(".task-check");
  checkbox.id = `task-check-${task.id}`;
  checkbox.checked = task.done || false;
  checkbox.dataset.taskId = task.id;
  checkbox.addEventListener("change", handleTaskToggle);

  const label = clone.querySelector(".task-label");
  label.setAttribute("for", `task-check-${task.id}`);
  label.textContent = task.title || task.name || "";

  const descElement = clone.querySelector(".task-desc");
  if (task.description) {
    descElement.textContent = task.description;
    descElement.style.display = "block";
  } else {
    descElement.style.display = "none";
  }

  const editBtn = clone.querySelector(".task-edit");
  if (editBtn) {
    editBtn.dataset.taskId = task.id;
    editBtn.addEventListener("click", () => openEditModal(task.id));
  }

  const deleteBtn = clone.querySelector(".task-delete");
  if (deleteBtn) {
    deleteBtn.dataset.taskId = task.id;
    deleteBtn.addEventListener("click", () => handleTaskDelete(task.id));
  }

  listItem.appendChild(clone);
  tasksList.prepend(listItem);

  const existingTaskIndex = state.tasks.findIndex((t) => t.id === task.id);
  if (existingTaskIndex >= 0) {
    state.tasks[existingTaskIndex] = task;
  } else {
    state.tasks.unshift(task);
  }

  updateCategoryCount(task.category_id);
  updateTaskStats();
};

const removeTaskFromUI = (taskId) => {
  const numTaskId = parseInt(taskId, 10);
  const listItem = document.querySelector(`li[data-task-id="${numTaskId}"]`);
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

const updateTaskInUI = (taskId, updates) => {
  const numTaskId = parseInt(taskId, 10);
  const taskIndex = state.tasks.findIndex((t) => t.id === numTaskId);

  if (taskIndex < 0) {
    console.error(`Task with ID ${numTaskId} not found in state.`);
    return;
  }

  const oldCategoryId = state.tasks[taskIndex]?.category_id;

  // Merge updates into the task
  state.tasks[taskIndex] = { ...state.tasks[taskIndex], ...updates };
  const updatedTask = state.tasks[taskIndex];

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
    const checkbox = listItem.querySelector(".task-check");
    if (checkbox) {
      checkbox.checked = updatedTask.done;
    }
    listItem.dataset.done = updatedTask.done ? "true" : "false";
  }

  // Update label
  if (updates.title || updates.name) {
    const label = listItem.querySelector(".task-label");
    if (label) {
      label.textContent = updatedTask.title || updatedTask.name;
    }
  }

  // Update description
  if (updates.description !== undefined) {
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
const filterTasksInPanel = (categoryId, filterType) => {
  const panel = document.getElementById(`panel-${categoryId}`);
  if (!panel) return;

  const tasksList = panel.querySelector("#tasksList");
  const tasks = tasksList.querySelectorAll("li");

  const filterIncomplete = panel.querySelector(".filter-incomplete");
  const filterAll = panel.querySelector(".filter-all");

  if (filterType === "incomplete") {
    tasks.forEach((task) => {
      const isDone = task.dataset.done === "true";
      task.style.display = isDone ? "none" : "";
    });
    filterIncomplete.style.display = "none";
    filterAll.style.display = "inline-flex";
    state.filters[categoryId] = "incomplete";
  } else {
    tasks.forEach((task) => {
      task.style.display = "";
    });
    filterIncomplete.style.display = "inline-flex";
    filterAll.style.display = "none";
    state.filters[categoryId] = "all";
  }
};

// =============================================================================
// EVENT HANDLERS
// =============================================================================
const handleTaskToggle = async (e) => {
  const checkbox = e.target;
  const taskId = parseInt(checkbox.dataset.taskId, 10);
  const newDoneState = checkbox.checked;
  const previousState = !newDoneState;

  try {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) throw new Error("Task not found");

    const updatedTask = await toggleTaskDone(taskId, previousState);

    if (updatedTask) {
      updateTaskInUI(taskId, { done: updatedTask.done });
      showToast(updatedTask.done ? "Task completed!" : "Task reopened", "success");
    }
  } catch (error) {
    console.error("Failed to update task:", error);
    checkbox.checked = previousState;
    showToast("Failed to update task", "error");
  }
};

const handleTaskDelete = async (taskId) => {
  if (!confirm("Are you sure you want to delete this task?")) return;

  try {
    showLoading();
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

const handleEditTask = async (e) => {
  e.preventDefault();

  const taskId = elements.editTaskId.value;
  const formData = new FormData(e.currentTarget);

  const updates = {
    title: formData.get("taskName")?.trim(),
    description: formData.get("taskDescription")?.trim() || "",
    category_id: formData.get("taskCategory"),
    done: formData.get("taskDone") === "on",
  };

  try {
    showLoading();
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

const handleClearCompleted = async () => {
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
const updateTaskStats = async () => {
  try {
    const stats = await getTaskStatistics();

    elements.statTotal.textContent = stats.total;
    elements.statCompleted.textContent = stats.completed;
    elements.statPending.textContent = stats.pending;
  } catch (error) {
    console.error("Failed to update stats:", error);
  }
};

// =============================================================================
// POPULATE FUNCTIONS
// =============================================================================
const populateCategoriesFilter = (categories) => {
  if (!Array.isArray(categories)) return;

  elements.chooseCategory.innerHTML = '<option value="">Select a category</option>';

  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    elements.chooseCategory.appendChild(option);
  });

  populateCategoryTabs(categories);
};

const populateCategoryTabs = (categories) => {
  elements.tabsContainer.innerHTML = "";
  elements.panelsContainer.innerHTML = "";

  categories.forEach((category, index) => {
    const isFirst = index === 0;

    // Tab
    const tabClone = elements.tabTemplate.content.cloneNode(true);
    const tab = tabClone.querySelector('[role="tab"]');
    const tabName = tab.querySelector(".tab-name");

    tab.id = `tab-${category.id}`;
    tabName.textContent = category.name;
    tab.setAttribute("aria-controls", `panel-${category.id}`);
    tab.setAttribute("aria-selected", isFirst ? "true" : "false");
    tab.tabIndex = isFirst ? 0 : -1;
    elements.tabsContainer.appendChild(tab);

    // Panel
    const panelClone = elements.panelTemplate.content.cloneNode(true);
    const panel = panelClone.querySelector('[role="tabpanel"]');
    panel.id = `panel-${category.id}`;
    panel.setAttribute("aria-labelledby", tab.id);
    panel.hidden = !isFirst;

    const filterIncomplete = panel.querySelector(".filter-incomplete");
    const filterAll = panel.querySelector(".filter-all");
    filterIncomplete.addEventListener("click", () => filterTasksInPanel(category.id, "incomplete"));
    filterAll.addEventListener("click", () => filterTasksInPanel(category.id, "all"));

    elements.panelsContainer.appendChild(panel);

    if (isFirst) state.activeTabId = category.id;
  });

  state.categories = categories;
};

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
const tabs = () => document.querySelectorAll('[role="tab"]');
const panels = () => document.querySelectorAll('[role="tabpanel"]');

const activateTab = (tab) => {
  if (!tab) return;

  const categoryId = tab.id.replace("tab-", "");
  state.activeTabId = categoryId;

  tabs().forEach((t) => {
    t.setAttribute("aria-selected", "false");
    t.tabIndex = -1;
  });

  panels().forEach((p) => (p.hidden = true));

  tab.setAttribute("aria-selected", "true");
  tab.tabIndex = 0;

  const panel = document.getElementById(tab.getAttribute("aria-controls"));
  if (panel) panel.hidden = false;

  tab.focus();
};

// =============================================================================
// DATA LOADING
// =============================================================================
const loadData = async () => {
  try {
    showLoading();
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
const setupEventListeners = () => {
  // Task form
  elements.createTaskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const taskName = formData.get("taskName")?.trim();
    const taskDescription = formData.get("taskDescription")?.trim();
    const taskCategory = formData.get("taskCategory");

    if (!taskName || !taskCategory) {
      showToast("Please fill in all required fields", "error");
      return;
    }

    try {
      showLoading();
      const task = await createNewTask({
        title: taskName,
        description: taskDescription || "",
        category_id: taskCategory,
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
    document.getElementById("createCategory").focus();
  });

  elements.cancelCategoryForm.addEventListener("click", () => {
    elements.createCategoryForm.style.display = "none";
    elements.toggleCategoryForm.style.display = "inline-flex";
    elements.createCategoryForm.reset();
  });

  // Category form
  elements.createCategoryForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const categoryName = formData.get("categoryName")?.trim();

    if (!categoryName) {
      showToast("Please enter a category name", "error");
      return;
    }

    try {
      showLoading();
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
    const tab = e.target.closest('[role="tab"]');
    if (tab) activateTab(tab);
  });

  elements.tabsContainer.addEventListener("keydown", (e) => {
    const tabList = Array.from(tabs());
    const currentIndex = tabList.indexOf(document.activeElement);
    if (currentIndex === -1) return;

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
    console.log("Task manager initialized successfully");
  } catch (error) {
    console.error("Initialization failed:", error);
    showToast("Application failed to start", "error");
  }
});
