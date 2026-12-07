//* 수진 (필터 ) */
import { loadTodos, saveTodos } from "./storage.js";
import { deleteTodo, updateTodo, updateTodoStatus } from "./todos.js";
import {
  applyQuery,
  createFilterQuery,
  getActiveFilterCount,
  getUniqueCategories,
} from "./query.js";
import { renderColumns, renderSummaryBar, renderTodayDate } from "./render.js";

// 예전에 저장된 상태값(upcoming 등)이 있어도 보드에서 사라지지 않게 정리
const STATUS_ALIAS = {
  upcoming: "todo",
  scheduled: "todo",
  "in-progress": "inProgress",
  ongoing: "inProgress",
  completed: "done",
};
const STATUS_LABEL = { todo: "진행 예정", inProgress: "진행 중", done: "완료" };

function normalizeTodos(list) {
  return list.map((item) => {
    const mapped = STATUS_ALIAS[item.status] || item.status;
    const valid = ["todo", "inProgress", "done"].includes(mapped);
    return { ...item, status: valid ? mapped : "todo" };
  });
}

let todos = normalizeTodos(loadTodos());
const filterQuery = createFilterQuery();
let editingTodoId = null;

/* 수진 추가 : 필터·정렬·검색 상태 저장/복원 */
const VIEW_KEY = "little_notes_view_v1";

function saveView() {
  try {
    localStorage.setItem(VIEW_KEY, JSON.stringify(filterQuery));
  } catch (error) {
    console.warn("보기 상태 저장 오류:", error);
  }
}

function restoreView() {
  try {
    const saved = JSON.parse(localStorage.getItem(VIEW_KEY) || "null");
    if (saved && typeof saved === "object") {
      Object.assign(filterQuery, {
        keyword: String(saved.keyword || ""),
        category: saved.category || "all",
        priorities: Array.isArray(saved.priorities) ? saved.priorities : [],
        statuses: Array.isArray(saved.statuses) ? saved.statuses : [],
        sortBy: saved.sortBy || filterQuery.sortBy,
        sortDir: saved.sortDir === "asc" ? "asc" : "desc",
      });
    }
  } catch (error) {
    console.warn("보기 상태 불러오기 오류:", error);
  }

  // 사라진 카테고리가 저장돼 있으면 전체로 되돌림
  if (!getUniqueCategories(todos).includes(filterQuery.category)) {
    filterQuery.category = "all";
  }

  const search = document.getElementById("searchKeyword");
  if (search) search.value = filterQuery.keyword;

  const sortRadio = document.querySelector(
    `input[name="sortBy"][value="${filterQuery.sortBy}"]`,
  );
  if (sortRadio) sortRadio.checked = true;
  else filterQuery.sortBy = "createdAt";

  const asc = document.getElementById("sortAsc");
  if (asc instanceof HTMLInputElement)
    asc.checked = filterQuery.sortDir === "asc";
}

/* 수진 추가 : 추가 완료 알림(토스트) */
function showToast(message) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

/* 수진 추가 : 팝업 키보드 사용성 (Tab 가두기 + 닫으면 포커스 복귀) */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let lastOpener = null;

function rememberOpener() {
  lastOpener = document.activeElement;
}

function restoreFocus() {
  if (lastOpener && typeof lastOpener.focus === "function") lastOpener.focus();
  lastOpener = null;
}

function trapTab(e) {
  if (e.key !== "Tab") return;
  const modal = document.querySelector(".modal.is-open");
  if (!modal) return;

  const items = [...modal.querySelectorAll(FOCUSABLE)].filter(
    (el) => el.getClientRects().length > 0,
  );
  if (items.length === 0) return;

  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;

  if (e.shiftKey && (active === first || !modal.contains(active))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (active === last || !modal.contains(active))) {
    e.preventDefault();
    first.focus();
  }
}

function syncFilterBadge() {
  const badge = document.getElementById("activeFilterBadge");
  if (!badge) return;

  const count = getActiveFilterCount(filterQuery);
  badge.textContent = String(count);
  badge.hidden = count === 0;

  // 수진 추가 : 필터가 걸려 있을 때만 "필터 해제" 버튼 표시
  const clearBtn = document.getElementById("clearFilterBtn");
  if (clearBtn) clearBtn.hidden = count === 0;
}

function populateCategoryOptions() {
  const categorySelect = document.getElementById("filter-category");
  if (!categorySelect) return;

  const categories = getUniqueCategories(todos);
  categorySelect.innerHTML = `<option value="all">전체 카테고리</option>`;

  categories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    categorySelect.appendChild(option);
  });

  categorySelect.value = categories.includes(filterQuery.category)
    ? filterQuery.category
    : "all";
}

function syncFilterModalFromQuery() {
  const categorySelect = document.getElementById("filter-category");
  if (categorySelect) {
    categorySelect.value = filterQuery.category || "all";
  }

  document
    .querySelectorAll('input[name="filter-priority"]')
    .forEach((checkbox) => {
      checkbox.checked = (filterQuery.priorities || []).includes(
        checkbox.value,
      );
    });

  document
    .querySelectorAll('input[name="filter-status"]')
    .forEach((checkbox) => {
      checkbox.checked = (filterQuery.statuses || []).includes(checkbox.value);
    });
}

function openFilterModal() {
  const filterModal = document.getElementById("filter-modal");
  if (!filterModal) return;

  populateCategoryOptions();
  syncFilterModalFromQuery();
  rememberOpener();
  filterModal.classList.add("is-open");
  document.getElementById("filter-category")?.focus();
}

function closeFilterModal() {
  const filterModal = document.getElementById("filter-modal");
  if (!filterModal) return;

  filterModal.classList.remove("is-open");
  restoreFocus();
}

function updateApp() {
  syncFilterBadge();
  renderSummaryBar(todos, filterQuery);
  const visibleTodos = applyQuery(todos, filterQuery);
  saveView();

  // 저장된 데이터가 있을 때만 보드를 동적 렌더링하고,
  // 초기 빈 상태일 때는 index.html의 샘플 카드를 유지합니다.
  if (todos.length > 0) {
    const isFiltered =
      filterQuery.keyword.trim() !== "" ||
      getActiveFilterCount(filterQuery) > 0;
    renderColumns(visibleTodos, todos, isFiltered);
  }
}

function initEvents() {
  const sortMenu = document.getElementById("sortMenu");
  const sortAscCheckbox = document.getElementById("sortAsc");
  const searchKeyword = document.getElementById("searchKeyword");
  const filterToggleBtn = document.getElementById("filterToggleBtn");
  const filterModal = document.getElementById("filter-modal");
  const filterForm = document.getElementById("filter-form");
  const filterResetBtn = document.getElementById("filter-reset");
  const todoContainer = document.querySelector(".todo-container");

  sortMenu?.addEventListener("change", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement)) return;

    if (target.name === "sortBy") {
      filterQuery.sortBy = target.value;
      updateApp();
    } else if (target.id === "sortAsc") {
      filterQuery.sortDir = target.checked ? "asc" : "desc";
      updateApp();
    }
  });

  if (sortAscCheckbox instanceof HTMLInputElement) {
    filterQuery.sortDir = sortAscCheckbox.checked ? "asc" : "desc";
  }

  searchKeyword?.addEventListener("input", (e) => {
    filterQuery.keyword = e.target.value;
    updateApp();
  });

  // 필터 버튼 클릭 시 팝업 열기
  filterToggleBtn?.addEventListener("click", () => {
    openFilterModal();
  });

  // 수진 추가 : 필터 해제 버튼
  if (filterToggleBtn && !document.getElementById("clearFilterBtn")) {
    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.id = "clearFilterBtn";
    clearBtn.className = "filter-clear-btn";
    clearBtn.textContent = "필터 해제";
    clearBtn.hidden = true;
    filterToggleBtn.after(clearBtn);

    clearBtn.addEventListener("click", () => {
      filterQuery.category = "all";
      filterQuery.priorities = [];
      filterQuery.statuses = [];
      syncFilterModalFromQuery();
      updateApp();
      showToast("필터를 해제했어요");
    });
  }

  document.addEventListener("keydown", trapTab);

  // 닫기 버튼([data-close]) 또는 모달 바깥 클릭 시 닫기
  filterModal?.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target === filterModal) {
      closeFilterModal();
    }
  });

  // ESC 키로 필터 팝업 닫기
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && filterModal?.classList.contains("is-open")) {
      closeFilterModal();
    }
  });

  // 필터 초기화
  filterResetBtn?.addEventListener("click", () => {
    filterQuery.category = "all";
    filterQuery.priorities = [];
    filterQuery.statuses = [];
    syncFilterModalFromQuery();
    updateApp();
  });

  // 필터 적용하기
  filterForm?.addEventListener("submit", (e) => {
    e.preventDefault();

    const categorySelect = document.getElementById("filter-category");
    const selectedPriorities = [
      ...document.querySelectorAll('input[name="filter-priority"]:checked'),
    ].map((el) => el.value);
    const selectedStatuses = [
      ...document.querySelectorAll('input[name="filter-status"]:checked'),
    ].map((el) => el.value);

    filterQuery.category = categorySelect ? categorySelect.value : "all";
    filterQuery.priorities = selectedPriorities;
    filterQuery.statuses = selectedStatuses;

    updateApp();
    closeFilterModal();
  });

  todoContainer?.addEventListener("click", (e) => {
    const deleteBtn = e.target.closest('[data-action="delete"]');
    if (!deleteBtn) return;
    const card = deleteBtn.closest("[data-id]");
    if (!card) return;

    todos = deleteTodo(todos, card.dataset.id);
    saveTodos(todos);
    updateApp();
  });

  // 포스트잇 상태변경
  todoContainer?.addEventListener("click", (e) => {
    const option = e.target.closest(".postit-status-options [data-status]");
    if (!option) return;

    const card = option.closest(".postit[data-id]");
    if (!card) return;

    const id = card.dataset.id;
    const nextStatus = option.dataset.status;

    const updatedTodos = updateTodoStatus(todos, id, nextStatus);

    const details = option.closest("details");
    if (details) details.open = false;

    if (updatedTodos === todos) return;

    todos = updatedTodos;
    saveTodos(todos);
    updateApp();
  });
}

/* ---------- 새 할 일 추가 / 수정 (단일 모달 컨트롤러) ---------- */
function syncDateFields(noDates) {
  document
    .querySelectorAll("#create-modal .date-fields input")
    .forEach((el) => {
      el.disabled = noDates;
    });
  const wrap = document.querySelector("#create-modal .date-fields");
  if (wrap) wrap.hidden = noDates;
}

function createTodoFromForm(form) {
  const data = new FormData(form);
  const noDates = document.getElementById("no-dates")?.checked !== false;
  const now = new Date().toISOString();
  const status = data.get("status") || "todo";

  return {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    title: String(data.get("title") || "").trim(),
    description: String(data.get("description") || "").trim(),
    category: String(data.get("category") || "")
      .trim()
      .replace(/^#+\s*/, ""),
    status,
    priority: data.get("priority") || "high",
    periodStart: noDates
      ? null
      : document.getElementById("start-date")?.value || null,
    periodEnd: noDates
      ? null
      : document.getElementById("due-date")?.value || null,
    startDate: noDates
      ? null
      : document.getElementById("start-date")?.value || null,
    dueDate: noDates
      ? null
      : document.getElementById("due-date")?.value || null,

    createdAt: now,
    updatedAt: now,
    completedAt: status === "done" ? now : null,
  };
}

function initAddTodo() {
  const addBtn = document.getElementById("addTodoBtn");
  const searchKeyword = document.getElementById("searchKeyword");
  const modal = document.getElementById("create-modal");
  const form = document.getElementById("create-form");
  const titleInput = document.getElementById("task-title");
  const detailInput = document.getElementById("task-description");
  const noDates = document.getElementById("no-dates");

  function setModalHeader({ eyebrowText, titleText, buttonText }) {
    if (!modal) return;
    const eyebrow = modal.querySelector(".eyebrow");
    const modalTitle = modal.querySelector(".modal-title");
    const saveBtn = modal.querySelector("#save-task");
    if (eyebrow) eyebrow.textContent = eyebrowText;
    if (modalTitle) modalTitle.textContent = titleText;
    if (saveBtn) saveBtn.textContent = buttonText;
  }

  function openCreateModal(prefillTitle = "") {
    if (!modal || !form || !titleInput) return;

    editingTodoId = null;
    form.reset();
    setModalHeader({
      eyebrowText: "A NEW NOTE",
      titleText: "새 할 일",
      buttonText: "추가하기",
    });

    const trimmed = String(prefillTitle || "")
      .trim()
      .slice(0, 30);
    titleInput.value = trimmed;

    const titleCounter = document.getElementById("title-length");
    if (titleCounter) titleCounter.textContent = String(trimmed.length);

    const descCounter = document.getElementById("description-length");
    if (descCounter) descCounter.textContent = "0";

    syncDateFields(noDates?.checked !== false);
    rememberOpener();
    modal.classList.add("is-open");
    titleInput.focus();
    titleInput.setSelectionRange(
      titleInput.value.length,
      titleInput.value.length,
    );
  }

  function openEditModal(todo) {
    if (!modal || !form || !titleInput || !todo) return;

    editingTodoId = todo.id;
    form.reset();
    setModalHeader({
      eyebrowText: "NOTE EDIT",
      titleText: "할 일 수정",
      buttonText: "수정하기",
    });

    titleInput.value = todo.title || "";
    if (detailInput) detailInput.value = todo.description || "";

    const titleCounter = document.getElementById("title-length");
    if (titleCounter)
      titleCounter.textContent = String(titleInput.value.length);

    const descCounter = document.getElementById("description-length");
    if (descCounter) {
      descCounter.textContent = String((detailInput?.value || "").length);
    }

    const catField = form.querySelector('[name="category"]');
    if (catField) catField.value = todo.category || "";

    const prioRadio = form.querySelector(
      `input[name="priority"][value="${todo.priority || "medium"}"]`,
    );
    if (prioRadio) prioRadio.checked = true;

    const statusRadio = form.querySelector(
      `input[name="status"][value="${todo.status || "todo"}"]`,
    );
    if (statusRadio) statusRadio.checked = true;

    const endDateVal = todo.periodEnd || todo.dueDate || "";
    const hasDates = Boolean(todo.periodStart || todo.startDate || endDateVal);
    if (noDates) noDates.checked = !hasDates;
    syncDateFields(!hasDates);

    const startInput = document.getElementById("start-date");
    const dueInput = document.getElementById("due-date");
    if (startInput) startInput.value = todo.periodStart || todo.startDate || "";
    if (dueInput) dueInput.value = endDateVal;

    rememberOpener();
    modal.classList.add("is-open");
    titleInput.focus();
  }

  function closeCreateModal() {
    editingTodoId = null;
    modal?.classList.remove("is-open");
    setModalHeader({
      eyebrowText: "A NEW NOTE",
      titleText: "새 할 일",
      buttonText: "추가하기",
    });
    restoreFocus();
  }

  searchKeyword?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.isComposing && searchKeyword.value.trim()) {
      e.preventDefault();
      openCreateModal(searchKeyword.value);
    }
  });

  addBtn?.addEventListener("click", () =>
    openCreateModal(searchKeyword?.value || ""),
  );

  document.addEventListener("click", (e) => {
    const editButton = e.target.closest('[data-action="edit"]');
    if (!editButton) return;
    const li = editButton.closest("li[data-id]");
    const targetId = editButton.dataset.id || li?.dataset.id;
    const targetTodo = todos.find((item) => item.id === targetId);
    if (targetTodo) openEditModal(targetTodo);
  });

  modal?.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target === modal)
      closeCreateModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal?.classList.contains("is-open"))
      closeCreateModal();
  });

  titleInput?.addEventListener("input", () => {
    const counter = document.getElementById("title-length");
    if (counter) counter.textContent = String(titleInput.value.length);
  });

  detailInput?.addEventListener("input", () => {
    const counter = document.getElementById("description-length");
    if (counter) counter.textContent = String(detailInput.value.length);
  });

  noDates?.addEventListener("change", () => syncDateFields(noDates.checked));

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const draft = createTodoFromForm(form);
    if (!draft.title) {
      titleInput.focus();
      return;
    }

    if (editingTodoId) {
      todos = updateTodo(todos, editingTodoId, draft);
      saveTodos(todos);
      closeCreateModal();
      updateApp();
      showToast(`"${draft.title}" 수정됐어요`);
      return;
    }

    todos = [draft, ...todos];
    saveTodos(todos);

    filterQuery.keyword = "";
    if (searchKeyword) searchKeyword.value = "";

    closeCreateModal();
    updateApp();

    const where = STATUS_LABEL[draft.status] || "진행 예정";
    showToast(`"${draft.title}" 추가됐어요 · ${where} 칸에서 확인하세요`);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderTodayDate();
  restoreView();
  initEvents();
  initAddTodo();
  updateApp();
  saveTodos(todos);
});
//* 수진 (필터 ) */

/* 수현 (바디 상단 ) 시작 */
function updateCurrentDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  const weekdays = [
    "일요일",
    "월요일",
    "화요일",
    "수요일",
    "목요일",
    "금요일",
    "토요일",
  ];
  const weekday = weekdays[today.getDay()];

  document.getElementById("currentYear").textContent = year;
  document.getElementById("currentMonth").textContent = month;
  document.getElementById("currentDay").textContent = day;
  document.getElementById("currentWeekday").textContent = weekday;
}

updateCurrentDate();
/* 수현 (바디 상단 ) 끝 */

// 김어진 - 포스트잇 목록
const todoTabs = document.querySelectorAll(".todo-tab");
const todoColumns = document.querySelectorAll(".todo-column");

todoTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.target;

    todoTabs.forEach((item) => {
      item.classList.remove("active");
    });
    tab.classList.add("active");

    todoColumns.forEach((column) => {
      column.classList.remove("active");
    });
    document.querySelector(`.${target}`).classList.add("active");
  });
});

// 포스트잇 상태 바꾸기 (UI 이동 + 데이터 저장 통합)
document.addEventListener("click", (e) => {
  const option = e.target.closest(".postit-status-options li");
  if (!option) return;

  const selectedStatus = option.textContent.trim();
  const statusLists = {
    "진행 예정": ".todo-section",
    "진행 중": ".inProgress-section",
    완료: ".done-section",
  };
  const statusMap = {
    "진행 예정": "todo",
    "진행 중": "inProgress",
    완료: "done",
  };

  const targetSelector = statusLists[selectedStatus];
  if (!targetSelector) return;

  const details = option.closest(".postit-status-wrapper");
  const li = details?.closest("li");
  if (!li) return;

  const targetSection = document.querySelector(targetSelector);
  const targetUl = targetSection?.matches("ul")
    ? targetSection
    : targetSection?.querySelector(".todo-list");
  if (!targetUl) return;

  const statusText = li.querySelector(".postit-status-txt");
  if (statusText) {
    statusText.textContent = selectedStatus;
  }

  if (li.parentElement !== targetUl) {
    targetUl.appendChild(li);
  }

  if (details) details.open = false;

  const nextStatus = option.dataset.status || statusMap[selectedStatus];
  const todoId = li.dataset.id;
  if (todoId && nextStatus) {
    todos = updateTodoStatus(todos, todoId, nextStatus);
    saveTodos(todos);
    updateApp();
  }
});
