export const STORAGE_KEY = "little_notes_todos_v1";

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
    return parsed.filter((item) => {
      const valid =
        item &&
        typeof item === "object" &&
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        item.title.trim() !== "" &&
        typeof item.description === "string" &&
        typeof item.category === "string" &&
        ["high", "medium", "low"].includes(item.priority) &&
        typeof item.status === "string" &&
        typeof item.createdAt === "string" &&
        typeof item.updatedAt === "string" &&
        (item.completedAt === null || typeof item.completedAt === "string");

      if (!valid) {
        console.warn("잘못된 할 일 데이터:", item);
      }

      return valid;
    });
  } catch (error) {
    console.warn("LocalStorage 불러오기 오류:", error);
    return [];
  }
}

export function saveTodos(todos) {
  try {
    if (!Array.isArray(todos)) {
      console.warn("LocalStorage 저장 오류: 배열 형태가 아닙니다.");
      return false;
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));

    return true;
  } catch (error) {
    console.warn("LocalStorage 저장 오류:", error);

    return false;
  }
}

export function clearTodos() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn("LocalStorage 삭제 오류:", error);
  }
}
