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

const BACKUP_KEY = "little_notes_todos_corrupted_backup_v1";
const STATUS_ALIAS = {
  upcoming: "todo",
  scheduled: "todo",
  "in-progress": "inProgress",
  ongoing: "inProgress",
  completed: "done",
};

// 기존 백업과 원본이 다르면 별도 키에 보관
function backupTodos(raw) {
  let key = BACKUP_KEY;
  let index = 1;
  let backup = localStorage.getItem(key);
  while (backup !== null) {
    if (backup === raw) return;
    key = BACKUP_KEY + "_" + index++;
    backup = localStorage.getItem(key);
  }
  localStorage.setItem(key, raw);
}

function normalizeTodos(items) {
  const ids = new Set();
  const todos = [];

  for (const item of items) {
    // 제목이 없는 항목은 원본 백업에만 보관
    if (typeof item?.title !== "string" || !item.title.trim()) continue;

    let id = typeof item.id === "number" ? String(item.id) : item.id;
    if (typeof id !== "string" || !id.trim() || ids.has(id)) {
      id = generateTodoId();
    }
    ids.add(id);

    const status = typeof item.status === "string"
      ? STATUS_ALIAS[item.status] || item.status
      : "todo";
    const { periodStart, periodEnd, ...todo } = item;
    const { startDate = periodStart, dueDate = periodEnd } = todo;
    todos.push({
      ...todo,
      id,
      description: typeof item.description === "string" ? item.description : "",
      category: typeof item.category === "string" && item.category.trim()
        ? item.category : "기타",
      priority: ["high", "medium", "low"].includes(item.priority)
        ? item.priority : "medium",
      status: ["todo", "inProgress", "done"].includes(status) ? status : "todo",
      startDate: typeof startDate === "string" ? startDate : null,
      dueDate: typeof dueDate === "string" ? dueDate : null,
      createdAt: typeof item.createdAt === "string" ? item.createdAt : null,
      updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : null,
      completedAt: typeof item.completedAt === "string" ? item.completedAt : null,
    });
  }
  return todos;
}

export function loadTodos(allowReset = false) {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) return null;

  let items;
  try {
    items = JSON.parse(raw);
  } catch {
    items = null;
  }

  const todos = Array.isArray(items) ? normalizeTodos(items) : [];
  const normalized = JSON.stringify(todos);
  if (JSON.stringify(items) === normalized) return todos;

  // 백업 실패 시 예외가 발생해 원본 저장 단계로 넘어가지 않음
  backupTodos(raw);
  if (todos.length === 0) {
    const reset = allowReset && confirm(
      "목록을 읽을 수 없어 원본을 백업했어요. 빈 목록으로 시작할까요? 취소하면 원본을 유지하고 저장을 중단해요.",
    );
    if (!reset) throw new Error("손상된 목록 보존");
  }

  // 새로 발급한 ID를 다음 조회에서도 그대로 사용
  localStorage.setItem(STORAGE_KEY, normalized);
  if (todos.length > 0 && todos.length < items.length) {
    alert("제목이 있는 할 일만 복구했어요. 전체 원본은 별도로 백업했어요.");
  }
  return todos;
}

export function saveTodos(todos) {
  try {
    // 배열 형태인지 검사
    if (!Array.isArray(todos)) {
      console.warn("LocalStorage 저장 오류: 배열 형태가 아닙니다.");
      return false;
    }

    // LocalStorage 저장
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));

    return true;
  } catch (error) {
    console.warn("LocalStorage 저장 오류:", error);

    if (error.name === "QuotaExceededError") {
      alert(
        "저장 공간이 부족합니다. 기존 데이터를 정리한 후 다시 시도해주세요.",
      );
    } else {
      alert("할 일 저장에 실패했습니다. 잠시 후 다시 시도해주세요.");
    }

    return false;
  }
}

export function clearTodos() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.warn("LocalStorage 삭제 오류:", error);
    alert("할 일 삭제에 실패했습니다. 다시 시도해주세요.");
    return false;
  }
}
