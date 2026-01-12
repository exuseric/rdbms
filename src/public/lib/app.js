import { load } from "./utils/use-cases.js";

const populateCategoriesFilter = (categories) => {
  for (const category in categories) {
    const option = document.createElement("option");
    option.setAttribute("value", categories[category].id);
    option.textContent = categories[category].name;

    if (category === 0) {
      option.setAttribute("selected");
    }

    chooseCategory.appendChild(option);
  }

  populateCategoryTabs(categories);
};

const populateCategoryTabs = (categories) => {
  categories.forEach((category, index) => {
    // --- TAB ---
    const tabClone = tabTemplate.content.cloneNode(true);
    const tab = tabClone.querySelector('[role="tab"]');

    tab.id = `tab-${category.id}`;
    tab.textContent = category.name;
    tab.setAttribute("aria-controls", `panel-${category.id}`);

    if (index === 0) {
      tab.setAttribute("aria-selected", "true");
      tab.tabIndex = 0;
    }

    tabsContainer.appendChild(tab);

    // --- PANEL ---
    const panelClone = panelTemplate.content.cloneNode(true);
    const panel = panelClone.querySelector('[role="tabpanel"]');

    panel.id = `panel-${category.id}`;
    panel.setAttribute("aria-labelledby", tab.id);

    if (index === 0) {
      panel.hidden = false;
    }

    panelsContainer.appendChild(panel);
  });
};

const populateTasksByCategory = (tasks) => {
  if (!tasks || tasks.length === 0) {
    emptyState.setAttribute("data-visible", "true");
    return;
  }

  emptyState.setAttribute("data-visible", "false");

  tasks.forEach((task) => {
    const panel = document.getElementById(`panel-${task.category_id}`);
    // console.log(panel);
    if (!panel) return;

    const tasksList = panel.querySelector("#tasksList");
    const listItem = document.createElement("li");

    const clone = taskTemplate.content.cloneNode(true);
    const form = clone.querySelector("form");

    form.id = task.id;

    const checkbox = clone.querySelector(".task-check");
    checkbox.id = task.id;
    checkbox.checked = task.done;

    const label = clone.querySelector(".task-label");
    label.setAttribute("for", task.id);
    label.textContent = task.name;

    clone.querySelector(".task-desc").textContent = task.description;

    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const formData = new FormData(e.currentTarget);

      console.log([...formData.entries()]);
    });

    listItem.appendChild(clone);
    tasksList.appendChild(listItem);
  });
};

const populateInitialTasks = (tasks) => {
  if (!tasks) {
    emptyState.setAttribute("data-visible", "true");
    return;
  }

  emptyState.setAttribute("data-visible", "false");

  for (const task of tasks) {
    const list = document.createElement("li");
    // Clone the content of the template
    const clone = taskTemplate.content.cloneNode(true);
    const form = clone.querySelector("form");

    // Fill in the data
    form.id = `${task.id}`;

    const checkbox = clone.querySelector(".task-check");
    checkbox.id = `${task.id}`;
    checkbox.checked = task.done;

    const label = clone.querySelector(".task-label");
    label.setAttribute("for", `${task.id}`);
    label.textContent = task.name;

    clone.querySelector(".task-desc").textContent = task.description;

    // Add functionality
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      console.log("submitted");
    });

    list.append(clone);

    tasksList.appendChild(list);
  }
};

const tabs = () => document.querySelectorAll('[role="tab"]');
const panels = () => document.querySelectorAll('[role="tabpanel"]');

const activateTab = (tab) => {
  tabs().forEach((t) => {
    t.setAttribute("aria-selected", "false");
    t.tabIndex = -1;
  });

  panels().forEach((p) => (p.hidden = true));

  tab.setAttribute("aria-selected", "true");
  tab.tabIndex = 0;

  const panel = document.getElementById(tab.getAttribute("aria-controls"));
  panel.hidden = false;

  tab.focus();
};

document.addEventListener("DOMContentLoaded", async () => {
  const data = await load();
  if (!data) return;

  populateCategoriesFilter(data.categories);
  populateTasksByCategory(data.tasks);

  createTaskForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);

    console.log([...formData.entries()]);
  });

  createCategoryForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);

    console.log([...formData.entries()]);
  });

  tabsContainer.addEventListener("click", (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) activateTab(tab);
  });

  tabsContainer.addEventListener("keydown", (e) => {
    const tabList = Array.from(tabs());
    const index = tabList.indexOf(document.activeElement);

    if (e.key === "ArrowRight") {
      activateTab(tabList[(index + 1) % tabList.length]);
    }

    if (e.key === "ArrowLeft") {
      activateTab(tabList[(index - 1 + tabList.length) % tabList.length]);
    }
  });
});
