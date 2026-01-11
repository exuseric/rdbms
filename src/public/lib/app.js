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

document.addEventListener("DOMContentLoaded", async () => {
  const data = await load();
  if (!data) return;

  populateCategoriesFilter(data.categories);
  populateInitialTasks(data.tasks);

  console.log(data);
});
