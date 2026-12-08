//* 수진 (필터 ) */
import { generateTodoId, loadTodos, saveTodos } from "./storage.js";
import { createTodo, deleteTodo, updateTodo } from "./todos.js";
import {
  applyQuery,
  createFilterQuery,
  getActiveFilterCount,
  getUniqueCategories,
} from "./query.js";
import { renderColumns, renderSummaryBar, renderTodayDate } from "./render.js";

const STATUS_ALIAS = {
  upcoming: "todo",
  scheduled: "todo",
  "in-progress": "inProgress",
  ongoing: "inProgress",
  completed: "done",
};

const STATUS_LABEL = {
  todo: "진행 예정",
  inProgress: "진행 중",
  done: "완료",
};

const PRIORITY_LABEL = {
  high: "높음",
  medium: "보통",
  low: "낮음",
};

const ALLOWED_SORT_BY = [
  "createdAt",
  "updatedAt",
  "completedAt",
  "priority",
  "title",
];

function normalizeTodoList(list) {
  if (!Array.isArray(list)) return [];

  const seenIds = new Set();

  return list.map(({ periodStart, periodEnd, ...item }) => {
    const mappedStatus = STATUS_ALIAS[item.status] || item.status;
    const status = Object.hasOwn(STATUS_LABEL, mappedStatus)
      ? mappedStatus
      : "todo";

    let id =
      typeof item.id === "string" && item.id.trim() !== ""
        ? item.id.trim()
        : item.id !== undefined &&
            item.id !== null &&
            String(item.id).trim() !== ""
          ? String(item.id).trim()
          : generateTodoId();

    if (seenIds.has(id)) {
      id = generateTodoId();
    }
    seenIds.add(id);

    const category =
      typeof item.category === "string" && item.category.trim() !== ""
        ? item.category.trim()
        : "기타";

    return {
      ...item,
      id,
      category,
      status,
      startDate: item.startDate ?? periodStart ?? null,
      dueDate: item.dueDate ?? periodEnd ?? null,
      completedAt: status === "done" ? (item.completedAt ?? null) : null,
    };
  });
}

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

  return normalizeTodoList(saved);
}

let todos = getInitialTodos();
const filterQuery = createFilterQuery();
let editingTodoId = null;
let activeMobileTabStatus = null;
let lockDetailScroll = () => {};
let openEditTodo = () => {};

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
      const safeSortBy = ALLOWED_SORT_BY.includes(saved.sortBy)
        ? saved.sortBy
        : "createdAt";

      Object.assign(filterQuery, {
        keyword: typeof saved.keyword === "string" ? saved.keyword : "",
        category: typeof saved.category === "string" ? saved.category : "all",
        priorities: Array.isArray(saved.priorities) ? saved.priorities : [],
        statuses: Array.isArray(saved.statuses) ? saved.statuses : [],
        sortBy: safeSortBy,
        sortDir: saved.sortDir === "asc" ? "asc" : "desc",
      });
    }
  } catch (error) {
    console.warn("보기 상태 불러오기 오류:", error);
  }

  if (
    filterQuery.category !== "all" &&
    !getUniqueCategories(todos).includes(filterQuery.category)
  ) {
    filterQuery.category = "all";
  }

  const search = document.getElementById("searchKeyword");
  if (search instanceof HTMLInputElement) {
    search.value = filterQuery.keyword;
  }

  const sortRadio = document.querySelector(
    `input[name="sortBy"][value="${filterQuery.sortBy}"]`,
  );
  if (sortRadio instanceof HTMLInputElement) {
    sortRadio.checked = true;
  }

  const asc = document.getElementById("sortAsc");
  if (asc instanceof HTMLInputElement) {
    asc.checked = filterQuery.sortDir === "asc";
  }
}

/* 수진 추가 : 알림(토스트) - 사라진 뒤 클릭/포커스 방지 */
function showToast(message, action) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.append(toast);
  }

  const hideToast = () => {
    toast.classList.remove("show");
    toast.style.pointerEvents = "none";
    toast.style.visibility = "hidden";
    toast.querySelectorAll("button").forEach((btn) => {
      btn.disabled = true;
      btn.tabIndex = -1;
    });
  };

  toast.replaceChildren(document.createTextNode(message));
  toast.classList.toggle("has-action", Boolean(action));
  toast.style.pointerEvents = "auto";
  toast.style.visibility = "visible";

  if (action) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast-action";
    btn.textContent = action.label;
    btn.addEventListener("click", () => {
      clearTimeout(showToast.timer);
      hideToast();
      action.onClick();
    });
    toast.append(btn);
  }

  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(hideToast, action ? 5000 : 2600);
}

function syncFilterBadge() {
  const badge = document.getElementById("activeFilterBadge");
  if (!badge) return;

  const count = getActiveFilterCount(filterQuery);
  badge.textContent = String(count);
  badge.hidden = count === 0;

  const clearBtn = document.getElementById("clearFilterBtn");
  if (clearBtn) clearBtn.hidden = count === 0;
}

function populateCategoryOptions() {
  const categorySelect = document.getElementById("filter-category");
  if (!(categorySelect instanceof HTMLSelectElement)) return;

  const categories = getUniqueCategories(todos);
  categorySelect.replaceChildren();

  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.textContent = "전체 카테고리";
  categorySelect.append(allOption);

  categories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    categorySelect.append(option);
  });

  categorySelect.value = categories.includes(filterQuery.category)
    ? filterQuery.category
    : "all";
}

function syncFilterModalFromQuery() {
  const categorySelect = document.getElementById("filter-category");
  if (categorySelect instanceof HTMLSelectElement) {
    categorySelect.value = filterQuery.category || "all";
  }

  document
    .querySelectorAll('input[name="filter-priority"]')
    .forEach((checkbox) => {
      if (checkbox instanceof HTMLInputElement) {
        checkbox.checked = (filterQuery.priorities || []).includes(
          checkbox.value,
        );
      }
    });

  document
    .querySelectorAll('input[name="filter-status"]')
    .forEach((checkbox) => {
      if (checkbox instanceof HTMLInputElement) {
        checkbox.checked = (filterQuery.statuses || []).includes(
          checkbox.value,
        );
      }
    });
}

function openFilterModal() {
  const filterModal = document.getElementById("filter-modal");
  if (!(filterModal instanceof HTMLDialogElement) || filterModal.open) return;

  populateCategoryOptions();
  syncFilterModalFromQuery();
  filterModal.showModal();
  document.getElementById("filter-category")?.focus();
}

function closeFilterModal() {
  const filterModal = document.getElementById("filter-modal");
  if (!(filterModal instanceof HTMLDialogElement) || !filterModal.open) return;

  filterModal.close();
}

function updateApp() {
  syncFilterBadge();
  renderSummaryBar(todos, filterQuery);
  const visibleTodos = applyQuery(todos, filterQuery);
  saveView();

  const isFiltered =
    filterQuery.keyword.trim() !== "" || getActiveFilterCount(filterQuery) > 0;
  renderColumns(visibleTodos, todos, isFiltered);
}

// 다른 탭과 충돌하지 않도록 저장 직전 최신 storage와 병합
function mergeWithLatestStorage(nextTodos) {
  const latestRaw = loadTodos();
  if (!Array.isArray(latestRaw)) return nextTodos;

  const latestTodos = normalizeTodoList(latestRaw);
  const prevMap = new Map(todos.map((t) => [String(t.id), t]));
  const nextMap = new Map(nextTodos.map((t) => [String(t.id), t]));
  const latestMap = new Map(latestTodos.map((t) => [String(t.id), t]));

  const merged = [];
  const seen = new Set();

  // 새로 추가된 항목(nextTodos에만 있는 id)을 앞쪽에 반영
  for (const item of nextTodos) {
    const id = String(item.id);
    if (!prevMap.has(id) && !latestMap.has(id)) {
      merged.push(item);
      seen.add(id);
    }
  }

  // 기존/최신 스토리지 항목을 기준으로 수정·삭제 반영
  for (const latestItem of latestTodos) {
    const id = String(latestItem.id);
    if (seen.has(id)) continue;

    const prevItem = prevMap.get(id);
    const nextItem = nextMap.get(id);

    if (prevItem && !nextItem) {
      // 이 탭에서 삭제한 항목
      continue;
    }

    if (nextItem && prevItem && nextItem.updatedAt !== prevItem.updatedAt) {
      // 이 탭에서 수정한 항목
      merged.push(nextItem);
    } else {
      merged.push(latestItem);
    }
    seen.add(id);
  }

  return merged;
}

function setTodos(nextTodos, { mergeLatest = true } = {}) {
  const candidate = mergeLatest ? mergeWithLatestStorage(nextTodos) : nextTodos;
  const saved = saveTodos(candidate);
  if (!saved) {
    showToast("저장 공간이 부족하거나 오류로 저장하지 못했어요.");
    return false;
  }

  todos = candidate;
  updateApp();
  return true;
}

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) ? date.toLocaleDateString("ko-KR") : "-";
}

function openDetailModal(todo) {
  const modal = document.getElementById("detail-modal");
  if (!(modal instanceof HTMLDialogElement) || modal.open || !todo) return;

  modal.dataset.id = String(todo.id);

  const targetNameEl = modal.querySelector(".target-name");
  if (targetNameEl) targetNameEl.textContent = todo.title;

  const metaEl = document.getElementById("detail-meta");
  if (metaEl) {
    metaEl.textContent = `${todo.category || "기타"} / 우선순위 ${PRIORITY_LABEL[todo.priority] ?? "-"} / ${STATUS_LABEL[todo.status] ?? "-"}`;
  }

  const descEl = document.getElementById("detail-description");
  if (descEl) descEl.textContent = todo.description || "상세 내용이 없어요.";

  const startEl = document.getElementById("detail-start-date");
  if (startEl) startEl.textContent = formatDateTime(todo.startDate);

  const dueEl = document.getElementById("detail-due-date");
  if (dueEl) dueEl.textContent = formatDateTime(todo.dueDate);

  const createdEl = document.getElementById("detail-created");
  if (createdEl) createdEl.textContent = formatDateTime(todo.createdAt);

  const correctedEl = document.getElementById("detail-corrected");
  if (correctedEl) correctedEl.textContent = formatDateTime(todo.updatedAt);

  const completedEl = document.getElementById("detail-completed");
  if (completedEl) {
    completedEl.textContent = todo.completedAt
      ? formatDateTime(todo.completedAt)
      : "아직 완료하지 않았어요.";
  }

  lockDetailScroll();
  modal.showModal();
  modal.querySelector("[data-close]")?.focus();
}

function initTheme() {
  const themeSwitch = document.getElementById("theme-switch");
  if (!themeSwitch) return;

  const THEME_KEY = "little_notes_theme_v1";

  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme === "vintage" || savedTheme === "white") {
      const radio = document.getElementById(savedTheme);
      if (radio instanceof HTMLInputElement) {
        radio.checked = true;
      }
    }
  } catch (error) {
    console.warn("테마 복원 오류:", error);
  }

  themeSwitch.addEventListener("change", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement) || target.name !== "theme")
      return;

    try {
      localStorage.setItem(THEME_KEY, target.value);
    } catch (error) {
      console.warn("테마 저장 오류:", error);
    }
  });
}

function initMobileStickyControls() {
  const filterControls = document.querySelector(".filter-controls");
  const todoTabs = document.querySelector(".todo-tabs");

  if (!filterControls || !todoTabs) return;

  const originalParent = filterControls.parentElement;
  if (!originalParent) return;

  const stickyArea = document.createElement("div");
  stickyArea.className = "mobile-sticky-controls";

  todoTabs.before(stickyArea);
  stickyArea.append(todoTabs);

  const mobileMedia = window.matchMedia("(max-width: 767px)");

  function updateLayout() {
    if (mobileMedia.matches) {
      stickyArea.prepend(filterControls);
    } else {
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

  // 다른 탭에서 localStorage가 바뀌었을 때 현재 탭 동기화
  window.addEventListener("storage", (e) => {
    if (e.key === "little_notes_todos_v1") {
      const latest = loadTodos();
      todos = latest === null ? [] : normalizeTodoList(latest);
      updateApp();
    } else if (e.key === VIEW_KEY) {
      restoreView();
      updateApp();
    }
  });

  sortMenu?.addEventListener("change", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement)) return;

    if (target.name === "sortBy" && ALLOWED_SORT_BY.includes(target.value)) {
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
      if (e.target instanceof Node && !dropdown.contains(e.target)) {
        dropdown.open = false;
      }
    });
  });

  if (sortAscCheckbox instanceof HTMLInputElement) {
    filterQuery.sortDir = sortAscCheckbox.checked ? "asc" : "desc";
  }

  searchKeyword?.addEventListener("input", (e) => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement)) return;
    filterQuery.keyword = target.value;
    updateApp();
  });

  filterToggleBtn?.addEventListener("click", () => {
    openFilterModal();
  });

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

  if (filterModal instanceof HTMLDialogElement) {
    filterModal.addEventListener("click", (e) => {
      if (
        e.target instanceof Element &&
        (e.target.closest("[data-close]") || e.target === filterModal)
      ) {
        closeFilterModal();
      }
    });
  }

  filterResetBtn?.addEventListener("click", () => {
    filterQuery.category = "all";
    filterQuery.priorities = [];
    filterQuery.statuses = [];
    syncFilterModalFromQuery();
    updateApp();
  });

  filterForm?.addEventListener("submit", (e) => {
    e.preventDefault();

    const categorySelect = document.getElementById("filter-category");
    const selectedPriorities = [
      ...document.querySelectorAll('input[name="filter-priority"]:checked'),
    ]
      .filter((el) => el instanceof HTMLInputElement)
      .map((el) => el.value);

    const selectedStatuses = [
      ...document.querySelectorAll('input[name="filter-status"]:checked'),
    ]
      .filter((el) => el instanceof HTMLInputElement)
      .map((el) => el.value);

    filterQuery.category =
      categorySelect instanceof HTMLSelectElement
        ? categorySelect.value
        : "all";
    filterQuery.priorities = selectedPriorities;
    filterQuery.statuses = selectedStatuses;

    updateApp();
    closeFilterModal();
  });

  const deleteModal = document.getElementById("delete-modal");
  const deleteTaskName = document.getElementById("delete-task-name");
  const confirmDelete = document.getElementById("confirm-delete");
  const detailModal = document.getElementById("detail-modal");

  let deletingTodoId = null;
  let previousOverflow = "";
  let detailPreviousOverflow = "";

  const findTodo = (id) => todos.find((item) => String(item.id) === String(id));

  function openDeleteModal(todo) {
    if (
      !todo ||
      !(deleteModal instanceof HTMLDialogElement) ||
      deleteModal.open
    ) {
      return;
    }
    deletingTodoId = String(todo.id);
    if (deleteTaskName) deleteTaskName.textContent = todo.title;

    const warnEl = deleteModal.querySelector(".delete-warning, .modal-desc");
    if (warnEl && warnEl.textContent?.includes("복구할 수 없습니다")) {
      warnEl.textContent =
        "삭제한 할 일은 하단 알림에서 5초 이내에 되돌릴 수 있어요.";
    }

    previousOverflow = document.body.style.overflow;
    deleteModal.showModal();
    document.body.style.overflow = "hidden";
    deleteModal.querySelector("[data-close]")?.focus();
  }

  function changeStatus(id, nextStatus, optionEl) {
    const details = optionEl.closest("details");
    if (details) details.open = false;
    if (!nextStatus || optionEl.getAttribute("aria-current") === "true") return;
    setTodos(updateTodo(todos, id, { status: nextStatus }));
  }

  todoContainer?.addEventListener("click", (e) => {
    if (!(e.target instanceof Element)) return;

    const card = e.target.closest(".postit[data-id]");
    if (!(card instanceof HTMLElement)) return;

    const todo = findTodo(card.dataset.id);
    if (!todo) return;

    if (e.target.closest('[data-action="delete"]')) {
      return openDeleteModal(todo);
    }
    if (e.target.closest('[data-action="edit"]')) {
      return openEditTodo(todo);
    }

    const option = e.target.closest(".postit-status-options [data-status]");
    if (option instanceof HTMLElement) {
      return changeStatus(todo.id, option.dataset.status, option);
    }

    if (e.target.closest(".postit-status-wrapper")) return;

    openDetailModal(todo);
  });

  todoContainer?.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (
      e.target instanceof HTMLElement &&
      e.target.matches(".postit[data-id]")
    ) {
      e.preventDefault();
      const todo = findTodo(e.target.dataset.id);
      if (todo) openDetailModal(todo);
    }
  });

  confirmDelete?.addEventListener("click", () => {
    const targetTodo = findTodo(deletingTodoId);
    if (!targetTodo) return;

    const oldIndex = todos.findIndex(
      (item) => String(item.id) === String(targetTodo.id),
    );
    const saved = setTodos(deleteTodo(todos, targetTodo.id));
    if (!saved) return;

    if (deleteModal instanceof HTMLDialogElement && deleteModal.open) {
      deleteModal.close();
    }
    document.getElementById("addTodoBtn")?.focus();

    showToast(`"${targetTodo.title}" 삭제됐어요`, {
      label: "되돌리기",
      onClick: () => {
        const next = [...todos];
        next.splice(
          Math.min(Math.max(oldIndex, 0), next.length),
          0,
          targetTodo,
        );
        if (setTodos(next)) {
          showToast(`"${targetTodo.title}" 복구했어요`);
        }
      },
    });
  });

  if (deleteModal instanceof HTMLDialogElement) {
    deleteModal.addEventListener("click", (e) => {
      if (
        e.target instanceof Element &&
        (e.target.closest("[data-close]") || e.target === deleteModal) &&
        deleteModal.open
      ) {
        deleteModal.close();
      }
    });

    deleteModal.addEventListener("close", () => {
      deletingTodoId = null;
      document.body.style.overflow = previousOverflow;
    });
  }

  if (detailModal instanceof HTMLDialogElement) {
    detailModal.addEventListener("click", (e) => {
      if (
        e.target instanceof Element &&
        (e.target.closest("[data-close]") || e.target === detailModal) &&
        detailModal.open
      ) {
        detailModal.close();
      }
    });

    document.getElementById("detail-edit")?.addEventListener("click", () => {
      const targetTodo = findTodo(detailModal.dataset.id);
      if (!targetTodo) return;

      if (detailModal.open) {
        detailModal.addEventListener("close", () => openEditTodo(targetTodo), {
          once: true,
        });
        detailModal.close();
      } else {
        openEditTodo(targetTodo);
      }
    });

    detailModal.addEventListener("close", () => {
      document.body.style.overflow = detailPreviousOverflow;
      delete detailModal.dataset.id;
    });
  }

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
      if (el instanceof HTMLInputElement) {
        el.disabled = noDates;
      }
    });
  const wrap = document.querySelector("#create-modal .date-fields");
  if (wrap instanceof HTMLElement) wrap.hidden = noDates;
}

function syncDateConstraints() {
  const startInput = document.getElementById("start-date");
  const dueInput = document.getElementById("due-date");
  if (
    !(startInput instanceof HTMLInputElement) ||
    !(dueInput instanceof HTMLInputElement)
  ) {
    return;
  }

  dueInput.min = startInput.value || "";
  startInput.max = dueInput.value || "";

  if (startInput.value && dueInput.value && startInput.value > dueInput.value) {
    dueInput.setCustomValidity("종료일은 시작일보다 빠를 수 없어요.");
  } else {
    dueInput.setCustomValidity("");
  }
}

function readTodoForm(form) {
  const data = new FormData(form);
  return {
    title: String(data.get("title") || "").trim(),
    description: String(data.get("description") || "").trim(),
    category:
      String(data.get("category") || "")
        .trim()
        .replace(/^#+\s*/, "") || "기타",
    status: String(data.get("status") || "todo"),
    priority: String(data.get("priority") || "high"),
    startDate: String(data.get("startDate") || ""),
    dueDate: String(data.get("dueDate") || ""),
  };
}

function initAddTodo() {
  const addBtn = document.getElementById("addTodoBtn");
  const modal = document.getElementById("create-modal");
  const form = document.getElementById("create-form");
  const titleInput = document.getElementById("task-title");
  const detailInput = document.getElementById("task-description");
  const noDates = document.getElementById("no-dates");
  const startInput = document.getElementById("start-date");
  const dueInput = document.getElementById("due-date");

  let isSubmitting = false;

  function setModalHeader({ eyebrowText, titleText, buttonText }) {
    if (!modal) return;
    const eyebrow = modal.querySelector(".eyebrow");
    const modalTitle = modal.querySelector(".modal-title");
    const saveBtn = modal.querySelector("#save-task");
    if (eyebrow) eyebrow.textContent = eyebrowText;
    if (modalTitle) modalTitle.textContent = titleText;
    if (saveBtn) saveBtn.textContent = buttonText;
  }

  function resetModalState() {
    editingTodoId = null;
    isSubmitting = false;
    setModalHeader({
      eyebrowText: "A NEW NOTE",
      titleText: "새 할 일",
      buttonText: "추가하기",
    });
  }

  function openCreateModal() {
    if (
      !(modal instanceof HTMLDialogElement) ||
      !(form instanceof HTMLFormElement) ||
      !(titleInput instanceof HTMLInputElement) ||
      modal.open
    ) {
      return;
    }

    editingTodoId = null;
    isSubmitting = false;
    form.reset();
    setModalHeader({
      eyebrowText: "A NEW NOTE",
      titleText: "새 할 일",
      buttonText: "추가하기",
    });

    if (activeMobileTabStatus) {
      const tabStatusRadio = form.querySelector(
        `input[name="status"][value="${activeMobileTabStatus}"]`,
      );
      if (tabStatusRadio instanceof HTMLInputElement) {
        tabStatusRadio.checked = true;
      }
    }

    const titleCounter = document.getElementById("title-length");
    if (titleCounter) titleCounter.textContent = "0";

    const descCounter = document.getElementById("description-length");
    if (descCounter) descCounter.textContent = "0";

    const checkedNoDates =
      noDates instanceof HTMLInputElement ? noDates.checked : true;
    syncDateFields(checkedNoDates);
    syncDateConstraints();

    modal.showModal();
    titleInput.focus();
  }

  function closeCreateModal() {
    resetModalState();
    if (modal instanceof HTMLDialogElement && modal.open) {
      modal.close();
    }
  }

  if (modal instanceof HTMLDialogElement) {
    modal.addEventListener("close", resetModalState);

    modal.addEventListener("click", (e) => {
      if (
        e.target instanceof Element &&
        (e.target.closest("[data-close]") || e.target === modal)
      ) {
        closeCreateModal();
      }
    });
  }

  function openEditModal(todo) {
    if (
      !(modal instanceof HTMLDialogElement) ||
      !(form instanceof HTMLFormElement) ||
      !(titleInput instanceof HTMLInputElement) ||
      modal.open ||
      !todo
    ) {
      return;
    }

    editingTodoId = todo.id;
    isSubmitting = false;
    form.reset();
    setModalHeader({
      eyebrowText: "NOTE EDIT",
      titleText: "할 일 수정",
      buttonText: "수정하기",
    });

    titleInput.value = todo.title || "";
    if (detailInput instanceof HTMLTextAreaElement) {
      detailInput.value = todo.description || "";
    }

    const titleCounter = document.getElementById("title-length");
    if (titleCounter) {
      titleCounter.textContent = String(titleInput.value.length);
    }

    const descCounter = document.getElementById("description-length");
    if (descCounter) {
      descCounter.textContent = String(
        detailInput instanceof HTMLTextAreaElement
          ? detailInput.value.length
          : 0,
      );
    }

    const catField = form.querySelector('[name="category"]');
    if (
      catField instanceof HTMLInputElement ||
      catField instanceof HTMLSelectElement
    ) {
      catField.value = todo.category || "기타";
    }

    const prioRadio = form.querySelector(
      `input[name="priority"][value="${todo.priority || "medium"}"]`,
    );
    if (prioRadio instanceof HTMLInputElement) prioRadio.checked = true;

    const statusRadio = form.querySelector(
      `input[name="status"][value="${todo.status || "todo"}"]`,
    );
    if (statusRadio instanceof HTMLInputElement) statusRadio.checked = true;

    const hasDates = Boolean(todo.startDate || todo.dueDate);
    if (noDates instanceof HTMLInputElement) {
      noDates.checked = !hasDates;
    }
    syncDateFields(!hasDates);

    if (startInput instanceof HTMLInputElement) {
      startInput.value = todo.startDate ? todo.startDate.slice(0, 10) : "";
    }
    if (dueInput instanceof HTMLInputElement) {
      dueInput.value = todo.dueDate ? todo.dueDate.slice(0, 10) : "";
    }
    syncDateConstraints();

    modal.showModal();
    titleInput.focus();
  }

  addBtn?.addEventListener("click", () => openCreateModal());
  openEditTodo = openEditModal;

  titleInput?.addEventListener("input", () => {
    const counter = document.getElementById("title-length");
    if (counter && titleInput instanceof HTMLInputElement) {
      counter.textContent = String(titleInput.value.length);
    }
  });

  detailInput?.addEventListener("input", () => {
    const counter = document.getElementById("description-length");
    if (counter && detailInput instanceof HTMLTextAreaElement) {
      counter.textContent = String(detailInput.value.length);
    }
  });

  noDates?.addEventListener("change", () => {
    if (noDates instanceof HTMLInputElement) {
      syncDateFields(noDates.checked);
    }
  });

  startInput?.addEventListener("change", syncDateConstraints);
  dueInput?.addEventListener("change", syncDateConstraints);

  if (form instanceof HTMLFormElement) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      if (
        isSubmitting ||
        !(modal instanceof HTMLDialogElement) ||
        !modal.open
      ) {
        return;
      }

      const draft = readTodoForm(form);
      if (!draft.title) {
        if (titleInput instanceof HTMLInputElement) titleInput.focus();
        return;
      }

      const isNoDates =
        noDates instanceof HTMLInputElement ? noDates.checked : false;
      const startVal = isNoDates ? "" : draft.startDate;
      const dueVal = isNoDates ? "" : draft.dueDate;

      if (startVal && dueVal && startVal > dueVal) {
        showToast("종료일은 시작일보다 빠를 수 없어요.");
        if (dueInput instanceof HTMLInputElement) {
          dueInput.setCustomValidity("종료일은 시작일보다 빠를 수 없어요.");
          dueInput.reportValidity();
          dueInput.focus();
        }
        return;
      }

      if (dueInput instanceof HTMLInputElement) {
        dueInput.setCustomValidity("");
      }

      isSubmitting = true;
      const normalizedDraft = {
        ...draft,
        startDate: startVal,
        dueDate: dueVal,
      };

      if (editingTodoId) {
        const updated = setTodos(
          updateTodo(todos, editingTodoId, normalizedDraft),
        );
        if (!updated) {
          isSubmitting = false;
          return;
        }
        closeCreateModal();
        showToast(`"${normalizedDraft.title}" 수정됐어요`);
        return;
      }

      const created = setTodos(createTodo(todos, normalizedDraft));
      if (!created) {
        isSubmitting = false;
        return;
      }

      closeCreateModal();

      const where = STATUS_LABEL[normalizedDraft.status] || "진행 예정";
      const hasSearchOrFilter =
        filterQuery.keyword.trim() !== "" ||
        getActiveFilterCount(filterQuery) > 0;

      if (hasSearchOrFilter) {
        showToast(
          `"${normalizedDraft.title}" 추가됐어요 · ${where} 칸 (현재 필터/검색 중)`,
          {
            label: "검색·필터 초기화",
            onClick: () => {
              filterQuery.keyword = "";
              filterQuery.category = "all";
              filterQuery.priorities = [];
              filterQuery.statuses = [];
              const searchEl = document.getElementById("searchKeyword");
              if (searchEl instanceof HTMLInputElement) searchEl.value = "";
              syncFilterModalFromQuery();
              updateApp();
            },
          },
        );
      } else {
        showToast(
          `"${normalizedDraft.title}" 추가됐어요 · ${where} 칸에서 확인하세요`,
        );
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderTodayDate();
  restoreView();
  initEvents();
  initAddTodo();
  initTheme();
  initMobileStickyControls();

  updateApp();
});

// 김어진 - 포스트잇 목록 + 모바일 탭 상태 연동
const todoTabs = document.querySelectorAll(".todo-tab");
const todoColumns = document.querySelectorAll(".todo-column");

function getStatusFromTabTarget(target) {
  if (!target) return null;
  if (target.includes("inProgress")) return "inProgress";
  if (target.includes("done")) return "done";
  if (target.includes("todo")) return "todo";
  return null;
}

todoTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    if (!(tab instanceof HTMLElement)) return;
    const target = tab.dataset.target;
    if (!target) return;

    todoTabs.forEach((item) => {
      item.classList.remove("active");
    });
    tab.classList.add("active");

    todoColumns.forEach((column) => {
      column.classList.remove("active");
    });
    document.querySelector(`.${target}`)?.classList.add("active");

    if (window.matchMedia("(max-width: 767px)").matches) {
      activeMobileTabStatus = getStatusFromTabTarget(target);
    }
  });
});
