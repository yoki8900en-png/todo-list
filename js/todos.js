//* 수진 (필터 ) */
import { generateTodoId } from "./storage.js";

export function createTodo(todos, data) {
  const cleanTitle = (data.title || "").trim();
  if (!cleanTitle) return todos;

  const now = new Date().toISOString();
  const nextTodo = {
    id: generateTodoId(),
    title: cleanTitle,
    description: (data.description || "").trim(),
    category: data.category || "etc",
    priority: data.priority || "medium",
    status: "todo",
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  };

  return [...todos, nextTodo];
}

export function updateTodo(todos, id, patch) {
  const cleanTitle = (patch.title || "").trim();
  if (!cleanTitle) return todos;

  const now = new Date().toISOString();
  return todos.map((item) => {
    if (item.id !== id) return item;
    return {
      ...item,
      title: cleanTitle,
      description: (patch.description || "").trim(),
      category: patch.category ?? item.category,
      priority: patch.priority ?? item.priority,
      updatedAt: now,
    };
  });
}

export function updateTodoStatus(todos, id, nextStatus) {
  const now = new Date().toISOString();
  return todos.map((item) => {
    if (item.id !== id) return item;
    return {
      ...item,
      status: nextStatus,
      updatedAt: now,
      completedAt: nextStatus === "done" ? now : null,
    };
  });
}

export function deleteTodo(todos, id) {
  return todos.filter((item) => item.id !== id);
}
//* 수진 (필터 ) */
