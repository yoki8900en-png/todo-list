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
    periodStart: null,
    periodEnd: null,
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
      periodStart: patch.periodStart ?? item.periodStart,
      periodEnd: patch.periodEnd ?? item.periodEnd,
      updatedAt: now,
    };
  });
}

// export function updateTodoStatus(todos, id, nextStatus) {
//   const now = new Date().toISOString();
//   return todos.map((item) => {
//     if (item.id !== id) return item;
//     return {
//       ...item,
//       status: nextStatus,
//       updatedAt: now,
//       completedAt: nextStatus === "done" ? now : null,
//     };
//   });
// }
export function updateTodoStatus(todos, id, nextStatus) {
  // 올바른 상태값인지 검사
  if (!["todo", "inProgress", "done"].includes(nextStatus)) {
    return todos;
  }

  const target = todos.find((item) => item.id === id);

  // 데이터가 없거나 기존 상태와 동일하면 변경하지 않음
  if (!target || target.status === nextStatus) {
    return todos;
  }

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

/* 수현 (바디 상단 ) 시작 */
// js/todos.js

const STORAGE_KEY = "todos_v1";

export function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveTodos(todos) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

export function addTodo(todos, newItem) {
  return [...todos, newItem];
}

export function updateTododate(todos, id, patch) {
  return todos.map((item) => (item.id === id ? { ...item, ...patch } : item));
}
/* 수현 (바디 상단 ) 끝 */
