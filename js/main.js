//* 수진 (필터 ) */
import { loadTodos, saveTodos } from "./storage.js";
import { createTodo, deleteTodo, updateTodo } from "./todos.js";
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

function getInitialTodos() {
  const saved = loadTodos();
  if (saved === null) {
    const initial = createTodo([], {
      title: "Todo List 시작하기",
      description:
        "제목에는 할 일을 짧게 요약하고 상세 내용에는 구체적인 계획을 적어요. (공백 포함 최대 128자)",
      category: "첫방문",
      priority: "medium",
      status: "inProgress",
    });
    saveTodos(initial);
    return initial;
  }

  // 이전버전의 상태와 날짜필드를 읽을 때 한번만 사용
  return saved.map(({ periodStart, periodEnd, ...item }) => {
    const status = STATUS_ALIAS[item.status] || item.status;
    const { startDate = periodStart ?? null, dueDate = periodEnd ?? null } =
      item;
    return {
      ...item,
      status: Object.hasOwn(STATUS_LABEL, status) ? status : "todo",
      startDate,
      dueDate,
    };
  });
}
let todos = getInitialTodos();
const filterQuery = createFilterQuery();
let editingTodoId = null;
let lockDetailScroll = () => {};
let openEditTodo = () => {}; // initAddTodo 가 채워 줍니다 (수정 모달 열기)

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
function showToast(message, action) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.append(toast);
  }
  toast.replaceChildren(document.createTextNode(message));
  toast.classList.toggle("has-action", Boolean(action));
  // action = { label, onClick } 이 있으면 토스트 안에 버튼 표시 (예: 되돌리기)
  if (action) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-action";
    btn.textContent = action.label;
    btn.addEventListener("click", () => {
      toast.classList.remove("show");
      action.onClick();
    });
    toast.append(btn);
  }
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(
    () => toast.classList.remove("show"),
    action ? 5000 : 2600,
  );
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
  const isFiltered =
    filterQuery.keyword.trim() !== "" || getActiveFilterCount(filterQuery) > 0;
  renderColumns(visibleTodos, todos, isFiltered);
}

function setTodos(nextTodos) {
  todos = nextTodos;
  saveTodos(todos);
  updateApp();
}
// 날짜가 없거나 잘못된 값이면 "-" (Invalid Date 방지)
function formatDateTime(value) {
  const date = new Date(value);
  return value && !Number.isNaN(date.getTime())
    ? date.toLocaleString("ko-KR")
    : "-";
}

function openDetailModal(todo) {
  const modal = document.getElementById("detail-modal");

  if (!modal || modal.open) return;

  const priorityLabel = {
    high: "높음",
    medium: "보통",
    low: "낮음",
  };

  // 상세보기 중인 할 일의 ID 저장
  modal.dataset.id = todo.id;

  // 할 일 제목
  modal.querySelector(".target-name").textContent = todo.title;

  // 카테고리, 우선순위, 진행 상태
  document.getElementById("detail-meta").textContent =
    `${todo.category || "기타"} / 우선순위 ${priorityLabel[todo.priority] ?? "-"} / ${STATUS_LABEL[todo.status] ?? "-"}`;

  // 상세 내용
  document.getElementById("detail-description").textContent =
    todo.description || "상세 내용이 없어요.";

  // 등록일
  document.getElementById("detail-created").textContent = formatDateTime(
    todo.createdAt,
  );

  // 수정일
  document.getElementById("detail-corrected").textContent = formatDateTime(
    todo.updatedAt,
  );

  // 완료일
  document.getElementById("detail-completed").textContent = todo.completedAt
    ? formatDateTime(todo.completedAt)
    : "아직 완료하지 않았어요.";

  // 상세보기 모달 열기
  lockDetailScroll();
  modal.showModal();

  modal.querySelector("[data-close]")?.focus();
}
function initMobileStickyControls() {
  const filterControls = document.querySelector(".filter-controls");
  const todoTabs = document.querySelector(".todo-tabs");

  if (!filterControls || !todoTabs) return;

  // 기존 부모 요소 저장
  const originalParent = filterControls.parentElement;

  // 상단 고정 영역 생성
  const stickyArea = document.createElement("div");
  stickyArea.className = "mobile-sticky-controls";

  // 진행 상태 탭 앞에 고정 영역 삽입
  todoTabs.before(stickyArea);
  stickyArea.append(todoTabs);

  const mobileMedia = window.matchMedia("(max-width: 767px)");

  function updateLayout() {
    if (mobileMedia.matches) {
      // 모바일: 정렬, 필터, 검색, 새 할 일을 탭과 함께 배치
      stickyArea.prepend(filterControls);
    } else {
      // PC: 기존 위치로 복귀
      originalParent.append(filterControls);
    }
  }

  updateLayout();

  mobileMedia.addEventListener("change", updateLayout);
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
  document.addEventListener("click", (e) => {
    const openDropdowns = document.querySelectorAll("details[open]");

    openDropdowns.forEach((dropdown) => {
      if (!dropdown.contains(e.target)) {
        dropdown.open = false;
      }
    });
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

  filterModal?.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target === filterModal) {
      closeFilterModal();
    }
  });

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

  // ===== 카드 영역 클릭: 리스너 하나에서 data-action 으로 나눠 처리 =====
  const deleteModal = document.getElementById("delete-modal");
  const deleteTaskName = document.getElementById("delete-task-name");
  const confirmDelete = document.getElementById("confirm-delete");
  const detailModal = document.getElementById("detail-modal");

  let deletingTodoId = null;
  let previousOverflow = "";
  let detailPreviousOverflow = "";

  const findTodo = (id) => todos.find((item) => item.id === id);

  function openDeleteModal(todo) {
    if (!todo || deleteModal.open) return;
    deletingTodoId = todo.id;
    deleteTaskName.textContent = todo.title;
    previousOverflow = document.body.style.overflow;
    deleteModal.showModal();
    document.body.style.overflow = "hidden";
    // 실수로 삭제하지 않도록 취소 버튼에 포커스
    deleteModal.querySelector("[data-close]")?.focus();
  }

  function changeStatus(id, nextStatus, optionEl) {
    const details = optionEl.closest("details");
    if (details) details.open = false;
    if (optionEl.getAttribute("aria-current") === "true") return;
    setTodos(updateTodo(todos, id, { status: nextStatus }));
  }

  todoContainer?.addEventListener("click", (e) => {
    const card = e.target.closest(".postit[data-id]");
    if (!card) return;
    const todo = findTodo(card.dataset.id);
    if (!todo) return;

    if (e.target.closest('[data-action="delete"]'))
      return openDeleteModal(todo);
    if (e.target.closest('[data-action="edit"]')) return openEditTodo(todo);

    const option = e.target.closest(".postit-status-options [data-status]");
    if (option) return changeStatus(todo.id, option.dataset.status, option);

    // 상태변경 메뉴(summary 등)를 누른 경우는 상세보기 제외
    if (e.target.closest(".postit-status-wrapper")) return;

    openDetailModal(todo);
  });

  // 카드에 포커스를 두고 Enter / Space → 상세보기
  todoContainer?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.matches(".postit[data-id]")) {
      e.preventDefault();
      const todo = findTodo(e.target.dataset.id);
      if (todo) openDetailModal(todo);
    }
  });

  // ===== 삭제 모달 =====
  confirmDelete?.addEventListener("click", () => {
    const targetTodo = findTodo(deletingTodoId);
    if (!targetTodo) return;

    const oldIndex = todos.findIndex((item) => item.id === targetTodo.id);
    setTodos(deleteTodo(todos, targetTodo.id));
    deleteModal.close();
    document.getElementById("addTodoBtn")?.focus();

    // 되돌리기: 지운 자리에 그대로 다시 끼워 넣습니다
    showToast(`"${targetTodo.title}" 삭제됐어요`, {
      label: "되돌리기",
      onClick: () => {
        const next = [...todos];
        next.splice(Math.min(oldIndex, next.length), 0, targetTodo);
        setTodos(next);
        showToast(`"${targetTodo.title}" 복구했어요`);
      },
    });
  });

  deleteModal?.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target === deleteModal) {
      deleteModal.close();
    }
  });

  // 닫혔을 때 초기화 (ESC 포함)
  deleteModal?.addEventListener("close", () => {
    deletingTodoId = null;
    document.body.style.overflow = previousOverflow;
  });

  // ===== 상세보기 모달 =====
  detailModal?.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]") || e.target === detailModal) {
      detailModal.close();
    }
  });

  document.getElementById("detail-edit")?.addEventListener("click", () => {
    const targetTodo = findTodo(detailModal.dataset.id);
    if (!targetTodo) return;
    // 상세보기가 닫힌 뒤에 수정 모달 열기
    detailModal.addEventListener("close", () => openEditTodo(targetTodo), {
      once: true,
    });
    detailModal.close();
  });

  detailModal?.addEventListener("close", () => {
    document.body.style.overflow = detailPreviousOverflow;
    delete detailModal.dataset.id;
  });

  // 상세보기를 열 때 배경 스크롤 잠금 (openDetailModal 에서 호출)
  lockDetailScroll = () => {
    detailPreviousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  };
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

function readTodoForm(form) {
  const data = new FormData(form);
  return {
    title: data.get("title").trim(),
    description: data.get("description").trim(),
    category: data
      .get("category")
      .trim()
      .replace(/^#+\s*/, ""),
    status: data.get("status"),
    priority: data.get("priority"),
    startDate: data.get("startDate"),
    dueDate: data.get("dueDate"),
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

    const hasDates = Boolean(todo.startDate || todo.dueDate);
    if (noDates) noDates.checked = !hasDates;
    syncDateFields(!hasDates);

    const startInput = document.getElementById("start-date");
    const dueInput = document.getElementById("due-date");
    if (startInput) startInput.value = todo.startDate || "";
    if (dueInput) dueInput.value = todo.dueDate || "";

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

  addBtn?.addEventListener("click", () =>
    openCreateModal(searchKeyword?.value || ""),
  );
  openEditTodo = openEditModal; // initEvents 의 카드 클릭 핸들러에서 사용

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

    const draft = readTodoForm(form);
    if (!draft.title) {
      titleInput.focus();
      return;
    }

    if (editingTodoId) {
      setTodos(updateTodo(todos, editingTodoId, draft));
      closeCreateModal();
      showToast(`"${draft.title}" 수정됐어요`);
      return;
    }

    filterQuery.keyword = "";
    if (searchKeyword) searchKeyword.value = "";

    closeCreateModal();
    setTodos(createTodo(todos, draft));

    const where = STATUS_LABEL[draft.status] || "진행 예정";
    showToast(`"${draft.title}" 추가됐어요 · ${where} 칸에서 확인하세요`);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderTodayDate();
  restoreView();
  initEvents();
  initAddTodo();
  initMobileStickyControls();
  updateApp();
  saveTodos();
});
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
