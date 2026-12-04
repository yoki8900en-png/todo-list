//* 수진 (필터 ) */
import { loadTodos, saveTodos } from "./storage.js";
import { changeTodoStatus, deleteTodo } from "./todos.js";
import { applyQuery, createFilterQuery } from "./query.js";
import { renderColumns, renderSummaryBar, renderTodayDate } from "./render.js";

let todos = loadTodos();
const filterQuery = createFilterQuery();

function updateApp() {
  renderSummaryBar(todos, filterQuery);
  const visibleTodos = applyQuery(todos, filterQuery);

  // 저장된 데이터가 있을 때만 보드를 동적 렌더링하고,
  // 초기 빈 상태일 때는 index.html의 샘플 카드를 유지합니다.
  if (todos.length > 0) {
    renderColumns(visibleTodos);
  }
}

function initEvents() {
  const sortMenu = document.getElementById("sortMenu");
  const sortAscCheckbox = document.getElementById("sortAsc");
  const searchKeyword = document.getElementById("searchKeyword");
  const filterToggleBtn = document.getElementById("filterToggleBtn");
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

  filterToggleBtn?.addEventListener("click", () => {
    console.log("필터 버튼 클릭", filterQuery);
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

document.addEventListener("DOMContentLoaded", () => {
  renderTodayDate();
  initEvents();
  updateApp();
  saveTodos(todos);
});
//* 수진 (필터 ) */
