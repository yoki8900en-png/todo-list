//* 수진 (필터 ) */
import { loadTodos, saveTodos } from "./storage.js";
import { changeTodoStatus, deleteTodo } from "./todos.js";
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

/*  수진 추가 : 필터·정렬·검색 상태 저장/복원 */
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

/*  수진 추가 : 추가 완료 알림(토스트) */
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

/*  수진 추가 : 팝업 키보드 사용성 (Tab 가두기 + 닫으면 포커스 복귀) */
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
  rememberOpener(); //  수진 추가
  filterModal.classList.add("is-open");
  document.getElementById("filter-category")?.focus();
}

function closeFilterModal() {
  const filterModal = document.getElementById("filter-modal");
  if (!filterModal) return;

  filterModal.classList.remove("is-open");
  restoreFocus(); // 수진 추가
}

function updateApp() {
  syncFilterBadge();
  renderSummaryBar(todos, filterQuery);
  const visibleTodos = applyQuery(todos, filterQuery);
  saveView(); //  수진 추가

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

  document.addEventListener("keydown", trapTab); // 수진 추가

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

  todoContainer?.addEventListener("change", (e) => {
    const select = e.target.closest('[data-action="status"]');
    if (!select) return;
    const card = select.closest("[data-id]");
    if (!card) return;

    todos = changeTodoStatus(todos, card.dataset.id, select.value);
    saveTodos(todos);
    updateApp();
  });
}

/* ---------- 새 할 일 추가 (검색창 글자 → + 새 할 일) ---------- */
function openCreateModal(prefillTitle = "") {
  const modal = document.getElementById("create-modal");
  const form = document.getElementById("create-form");
  if (!modal || !form) return;

  form.reset();
  const titleInput = document.getElementById("task-title");
  const counter = document.getElementById("title-length");
  const noDates = document.getElementById("no-dates");

  // 검색창에 적어둔 글자를 제목으로 가져오기 (최대 30자)

  syncDateFields(noDates?.checked !== false);
  rememberOpener(); //  수진 추가
  modal.classList.add("is-open");
  titleInput.focus();
  titleInput.setSelectionRange(
    titleInput.value.length,
    titleInput.value.length,
  );
}

function closeCreateModal() {
  document.getElementById("create-modal")?.classList.remove("is-open");
  restoreFocus(); // 수진 추가
}

// '일정 없음' 체크 상태에 따라 날짜 입력 활성/비활성 (비활성이면 required 검사 제외)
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
    startDate: noDates
      ? ""
      : document.getElementById("start-date")?.value || "",
    dueDate: noDates ? "" : document.getElementById("due-date")?.value || "",
    createdAt: now,
    updatedAt: now,
    completedAt: status === "done" ? now : "",
  };
}

function initAddTodo() {
  const addBtn = document.getElementById("addTodoBtn");
  const modal = document.getElementById("create-modal");
  const form = document.getElementById("create-form");
  const titleInput = document.getElementById("task-title");
  const detailInput = document.getElementById("task-description");
  const noDates = document.getElementById("no-dates");

  addBtn?.addEventListener("click", () =>
    openCreateModal(searchKeyword?.value || ""),
  );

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
    const todo = createTodoFromForm(form);
    if (!todo.title) {
      titleInput.focus();
      return;
    }

    todos = [todo, ...todos];
    saveTodos(todos);

    // 새 카드가 보이도록 검색어/필터 해제
    filterQuery.keyword = "";
    if (searchKeyword) searchKeyword.value = "";

    closeCreateModal();
    updateApp();

    //  수진 추가 : 추가 완료 알림
    const where = STATUS_LABEL[todo.status] || "진행 예정";
    showToast(`"${todo.title}" 추가됐어요 · ${where} 칸에서 확인하세요`);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderTodayDate();
  restoreView(); //   수진 추가
  initEvents();
  initAddTodo();
  updateApp();
  saveTodos(todos);
});
//* 수진 (필터 ) */

/* 수현 (바디 상단 ) 시작 */
// 현재 날짜 및 요일 표시
function updateCurrentDate() {
  // 현재 날짜 가져오기
  const today = new Date();

  // 날짜 정보 가져오기
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  // 요일 정보 가져오기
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

  // HTML 요소에 날짜 적용
  document.getElementById("currentYear").textContent = year;
  document.getElementById("currentMonth").textContent = month;
  document.getElementById("currentDay").textContent = day;
  document.getElementById("currentWeekday").textContent = weekday;
}

// 함수 실행
updateCurrentDate();

/* 수현 (바디 상단 ) 끝 */

// 김어진 - 포스트잇 목록
// 탭으로 상태 목록을 변경하는 js
const todoTabs = document.querySelectorAll(".todo-tab");
const todoColumns = document.querySelectorAll(".todo-column");

todoTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    // 클릭한 탭의 대상 섹션 가져오기
    const target = tab.dataset.target;

    // 모든 탭의 active 제거
    todoTabs.forEach((item) => {
      item.classList.remove("active");
    });

    // 클릭한 탭에 active 추가
    tab.classList.add("active");

    // 모든 섹션의 active 제거
    todoColumns.forEach((column) => {
      column.classList.remove("active");
    });

    // 선택한 섹션에 active 추가
    document.querySelector(`.${target}`).classList.add("active");
  });
});

// 포스트잇 상태 바꾸기
// 상태 변경 이벤트
document.addEventListener("click", (e) => {
  // 드롭다운의 상태 항목을 클릭했는지 확인
  const option = e.target.closest(".postit-status-options li");

  if (!option) return;

  // 선택한 상태
  const selectedStatus = option.textContent.trim();

  // 상태별 목록 선택자
  const statusLists = {
    "진행 예정": ".todo-section",
    "진행 중": ".inProgress-section",
    완료: ".done-section",
  };

  const targetSelector = statusLists[selectedStatus];

  if (!targetSelector) return;

  // 클릭한 드롭다운
  const details = option.closest(".postit-status-wrapper");

  // 포스트잇이 들어 있는 li 찾기
  const li = details.closest("li");

  if (!li) return;

  // 이동할 ul 찾기
  // 상태 클래스가 ul 자체에 있는 경우와
  // 부모 요소에 있는 경우 모두 대응
  const targetSection = document.querySelector(targetSelector);

  const targetUl = targetSection.matches("ul")
    ? targetSection
    : targetSection.querySelector(".todo-list");

  if (!targetUl) return;

  // 포스트잇 내부 상태 텍스트 변경
  const statusText = li.querySelector(".postit-status-txt");

  if (statusText) {
    statusText.textContent = selectedStatus;
  }

  // 포스트잇 이동
  if (li.parentElement !== targetUl) {
    targetUl.appendChild(li);
  }

  // 드롭다운 닫기
  details.open = false;
});

//수정하기 버튼 이벤트
let editingTodoId = null;

document.addEventListener("click", (e) => {
  const editButton = e.target.closest('[data-action="edit"]');

  if (!editButton) return;

  const li = editButton.closest("li");
  editingTodoId = li?.dataset.id;

  const modal = document.querySelector("#create-modal");

  modal.querySelector(".eyebrow").textContent = "NOTE EDIT";
  modal.querySelector(".modal-title").textContent = "할 일 수정";
  modal.querySelector("#save-task").textContent = "수정하기";

  modal.showModal();
});

form?.addEventListener("submit", (e) => {
  e.preventDefault();

  const todo = createTodoFromForm(form);

  if (!todo.title) {
    titleInput.focus();
    return;
  }

  const saveButton = document.querySelector("#save-task");

  if (saveButton.textContent.trim() === "수정하기") {
    // 수정하기 버튼이면 선택한 Todo 수정
    todos = updateTodo(todos, editingTodoId, todo);
  } else {
    // 추가하기 버튼이면 새 Todo 생성
    todos = [todo, ...todos];
  }

  saveTodos(todos);

  filterQuery.keyword = "";
  if (searchKeyword) searchKeyword.value = "";

  closeCreateModal();

  // 수정 모드 초기화
  editingTodoId = null;

  const modal = document.querySelector("#create-modal");
  modal.querySelector(".eyebrow").textContent = "A NEW NOTE";
  modal.querySelector(".modal-title").textContent = "새 할 일";
  saveButton.textContent = "추가하기";

  updateApp();
});
