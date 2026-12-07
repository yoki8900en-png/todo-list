//* 수진 (필터 ) */
const STORAGE_KEY = "little_notes_todos_v1";

export function generateTodoId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `todo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item === "object");
  } catch (error) {
    console.warn("LocalStorage 불러오기 오류:", error);
    return [];
  }
}

export function saveTodos(todos) {
  try {
    if (!Array.isArray(todos)) {
      console.warn("LocalStorage 저장 오류: 배열 형태가 아닙니다.");
      return;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch (error) {
    console.warn("LocalStorage 저장 오류:", error);
  }
}

export function clearTodos() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("LocalStorage 삭제 오류:", error);
  }
}
//* 수진 (필터 ) */
