const STORAGE_KEY = "little_notes_todos_v1";
const CORRUPTED_BACKUP_KEY = "little_notes_todos_corrupted_v1";

const ALLOWED_PRIORITIES = ["high", "medium", "low"];

export function generateTodoId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `todo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isValidNullableDate(value) {
  return value === null || typeof value === "string";
}

function isValidTodoItem(item) {
  if (!item || typeof item !== "object") return false;

  return (
    typeof item.id === "string" &&
    item.id.trim() !== "" &&
    typeof item.title === "string" &&
    item.title.trim() !== "" &&
    typeof item.description === "string" &&
    typeof item.category === "string" &&
    ALLOWED_PRIORITIES.includes(item.priority) &&
    typeof item.status === "string" &&
    typeof item.createdAt === "string" &&
    typeof item.updatedAt === "string" &&
    (item.completedAt === null || typeof item.completedAt === "string") &&
    isValidNullableDate(item.startDate ?? null) &&
    isValidNullableDate(item.dueDate ?? null)
  );
}

export function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(CORRUPTED_BACKUP_KEY, raw);
      console.warn(
        "저장된 할 일 데이터가 배열 형식이 아니어서 원본을 백업했습니다.",
      );
      return [];
    }

    return parsed.filter((item) => {
      const valid = isValidTodoItem(item);
      if (!valid) {
        console.warn("잘못된 할 일 데이터:", item);
      }
      return valid;
    });
  } catch (error) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        localStorage.setItem(CORRUPTED_BACKUP_KEY, raw);
      }
    } catch {
      // 백업 실패 시 무시
    }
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
    return true;
  } catch (error) {
    console.warn("LocalStorage 삭제 오류:", error);
    return false;
  }
}
