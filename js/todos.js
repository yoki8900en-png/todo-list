import { generateTodoId } from "./storage.js";

const ALLOWED_STATUSES = ["todo", "inProgress", "done"];
const ALLOWED_PRIORITIES = ["high", "medium", "low"];

function normalizeDateValue(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function createTodo(todos, data = {}) {
  if (!Array.isArray(todos)) return [];

  const title = typeof data.title === "string" ? data.title.trim() : "";
  if (!title) return todos;

  const now = new Date().toISOString();
  const status = ALLOWED_STATUSES.includes(data.status) ? data.status : "todo";
  const priority = ALLOWED_PRIORITIES.includes(data.priority)
    ? data.priority
    : "high";

  const nextTodo = {
    id: generateTodoId(),
    title,
    description:
      typeof data.description === "string" ? data.description.trim() : "",
    category:
      typeof data.category === "string" && data.category.trim() !== ""
        ? data.category.trim()
        : "기타",
    priority,
    status,
    startDate: normalizeDateValue(data.startDate),
    dueDate: normalizeDateValue(data.dueDate),
    createdAt: now,
    updatedAt: null,
    completedAt: status === "done" ? now : null,
  };

  return [nextTodo, ...todos];
}

export function updateTodo(todos, id, patch = {}) {
  if (!Array.isArray(todos) || !id) return Array.isArray(todos) ? todos : [];

  const targetId = String(id);
  const now = new Date().toISOString();

  return todos.map((item) => {
    if (String(item.id) !== targetId) return item;

    const nextTitle =
      patch.title !== undefined ? String(patch.title).trim() : item.title;
    const nextStatus = patch.status !== undefined ? patch.status : item.status;

    if (!nextTitle || !ALLOWED_STATUSES.includes(nextStatus)) {
      return item;
    }

    const nextDescription =
      patch.description !== undefined
        ? String(patch.description).trim()
        : item.description;

    const nextCategory =
      patch.category !== undefined
        ? String(patch.category).trim() || "기타"
        : String(item.category || "").trim() || "기타";

    const nextPriority = ALLOWED_PRIORITIES.includes(patch.priority)
      ? patch.priority
      : item.priority;

    const nextStartDate =
      patch.startDate !== undefined
        ? normalizeDateValue(patch.startDate)
        : normalizeDateValue(item.startDate);

    const nextDueDate =
      patch.dueDate !== undefined
        ? normalizeDateValue(patch.dueDate)
        : normalizeDateValue(item.dueDate);

    let nextCompletedAt = null;
    if (nextStatus === "done") {
      nextCompletedAt =
        item.status === "done" && item.completedAt ? item.completedAt : now;
    }

    return {
      ...item,
      title: nextTitle,
      description: nextDescription,
      category: nextCategory,
      priority: nextPriority,
      status: nextStatus,
      startDate: nextStartDate,
      dueDate: nextDueDate,
      updatedAt: now,
      completedAt: nextCompletedAt,
    };
  });
}

export function deleteTodo(todos, id) {
  if (!Array.isArray(todos)) return [];
  const targetId = String(id);
  return todos.filter((item) => String(item.id) !== targetId);
}
