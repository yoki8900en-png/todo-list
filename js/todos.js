import { generateTodoId } from "./storage.js";

export function createTodo(todos, data) {
  const title = (data.title || "").trim();
  if (!title) return todos;

  const now = new Date().toISOString();
  const status = data.status || "todo";
  const nextTodo = {
    id: generateTodoId(),
    title,
    description: data.description?.trim() || "",
    category: data.category?.trim() || "기타",
    priority: data.priority || "high",
    status,
    startDate: data.startDate || null,
    dueDate: data.dueDate || null,
    createdAt: now,
    updatedAt: null,
    completedAt: status === "done" ? now : null,
  };

  return [nextTodo, ...todos];
}

export function updateTodo(todos, id, patch) {
  const now = new Date().toISOString();
  return todos.map((item) => {
    if (item.id !== id) return item;

    const title = (patch.title ?? item.title).trim();
    const status = patch.status ?? item.status;
    if (!title || !["todo", "inProgress", "done"].includes(status)) return item;

    const { startDate = item.startDate, dueDate = item.dueDate } = patch;
    return {
      ...item,
      title,
      description: patch.description ?? item.description,
      category: (patch.category ?? item.category).trim() || "기타",
      priority: patch.priority ?? item.priority,
      status,
      startDate,
      dueDate,
      updatedAt: now,
      completedAt: status === "done" ? (item.completedAt ?? now) : null,
    };
  });
}

export function deleteTodo(todos, id) {
  return todos.filter((item) => item.id !== id);
}
