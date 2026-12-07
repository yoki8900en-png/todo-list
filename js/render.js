//* 수진 (필터 ) */
export function renderTodayDate(now = new Date()) {
  const yearEl = document.getElementById("currentYear");
  const monthEl = document.getElementById("currentMonth");
  const dayEl = document.getElementById("currentDay");
  const weekdayEl = document.getElementById("currentWeekday");

  const weekdays = [
    "일요일",
    "월요일",
    "화요일",
    "수요일",
    "목요일",
    "금요일",
    "토요일",
  ];

  if (yearEl) yearEl.textContent = String(now.getFullYear());
  if (monthEl)
    monthEl.textContent = String(now.getMonth() + 1).padStart(2, "0");
  if (dayEl) dayEl.textContent = String(now.getDate()).padStart(2, "0");
  if (weekdayEl) weekdayEl.textContent = weekdays[now.getDay()];
}

export function renderSummaryBar(allTodos, query) {
  const total = allTodos.length;
  const todoCount = allTodos.filter((item) => item.status === "todo").length;
  const inProgressCount = allTodos.filter(
    (item) => item.status === "inProgress",
  ).length;
  const doneCount = allTodos.filter((item) => item.status === "done").length;

  // 달성률 = 완료 ÷ 전체 (정수로 반올림). 전부 완료해야 100%
  const rate = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  const progressEl = document.getElementById("achievementProgress");
  const fillEl = document.getElementById("achievementFill");
  const rateEl = document.getElementById("achievementRate");

  if (progressEl) progressEl.setAttribute("aria-valuenow", String(rate));
  if (fillEl) fillEl.style.width = `${rate}%`;
  if (rateEl) rateEl.textContent = `${rate}%`;

  const allEl = document.getElementById("countAll");
  const todoEl = document.getElementById("countTodo");
  const progressCountEl = document.getElementById("countInProgress");
  const doneEl = document.getElementById("countDone");

  if (allEl) allEl.textContent = String(total);
  if (todoEl) todoEl.textContent = String(todoCount);
  if (progressCountEl) progressCountEl.textContent = String(inProgressCount);
  if (doneEl) doneEl.textContent = String(doneCount);
}

// ★ 수진 추가 (1): allTodos / isFiltered 를 받아 "검색 결과 없음" 안내를 구분
export function renderColumns(
  visibleTodos,
  allTodos = visibleTodos,
  isFiltered = false,
) {
  const inProgressList = document.querySelector(
    ".inProgress-section .todo-list",
  );
  const todoList = document.querySelector(".todo-section .todo-list");
  const doneList = document.querySelector(".done-section .todo-list");

  if (!inProgressList || !todoList || !doneList) return;

  const grouped = {
    inProgress: visibleTodos.filter((item) => item.status === "inProgress"),
    todo: visibleTodos.filter((item) => item.status === "todo"),
    done: visibleTodos.filter((item) => item.status === "done"),
  };

  // 이 칸에 원래 할 일이 있는데 필터/검색 때문에 비었다면 true
  const hiddenByFilter = (status) =>
    isFiltered && allTodos.some((item) => item.status === status);

  fillColumn(
    inProgressList,
    grouped.inProgress,
    "진행 중",
    "inProgress",
    hiddenByFilter("inProgress"),
  );
  fillColumn(
    todoList,
    grouped.todo,
    "진행 예정",
    "todo",
    hiddenByFilter("todo"),
  );
  fillColumn(doneList, grouped.done, "완료", "done", hiddenByFilter("done"));
}

const EMPTY_TEXT = {
  inProgress: {
    title: "진행 중인 일이 없어요",
    desc: "중요도가 높은 것부터 시작해 보세요.",
    hint: "진행 상태를 진행 중으로 선택하면 이곳에 표시돼요.",
  },
  todo: {
    title: "아직 예정된 일이 없어요",
    desc: "새로운 계획을 천천히 적어보세요.",
    hint: "진행 상태를 '진행 예정'으로 바꾸면 이곳에 표시돼요.",
  },
  done: {
    title: "완료한 일이 없어요",
    desc: "작은 일 하나부터 완료해볼까요?",
    hint: "진행 상태를 완료로 바꾸면 이곳에 표시돼요.",
  },
};

const PRIORITY_LABEL = { high: "높음", medium: "보통", low: "낮음" };

// 마감일이 있으면 "~ 12.10", 없으면 등록일(오늘이면 "오늘")
function formatCardDate(item) {
  const fmt = (d) =>
    `${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
  if (item.dueDate) {
    const due = new Date(item.dueDate);
    if (!Number.isNaN(due.getTime())) return `~ ${fmt(due)}`;
  }
  const created = new Date(item.createdAt);
  if (Number.isNaN(created.getTime())) return "";
  return created.toDateString() === new Date().toDateString()
    ? "오늘"
    : `${created.getFullYear()}.${fmt(created)}`;
}

function fillColumn(
  listEl,
  items,
  statusLabel,
  currentStatus,
  noResult = false,
) {
  listEl.innerHTML = "";

  if (items.length === 0) {
    const empty = noResult
      ? {
          title: "검색 결과가 없어요",
          desc: "다른 검색어나 필터로 찾아보세요.",
          hint: "필터 해제 버튼으로 조건을 한 번에 풀 수 있어요.",
        }
      : EMPTY_TEXT[currentStatus];
    const emptyLi = document.createElement("li");
    emptyLi.className = "empty-list";

    const h3 = document.createElement("h3");
    h3.textContent = empty.title;

    const p = document.createElement("p");
    p.textContent = empty.desc;

    const span = document.createElement("span");
    span.textContent = empty.hint;

    emptyLi.append(h3, p, span);
    listEl.append(emptyLi);
    return;
  }

  items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "postit";
    li.dataset.id = item.id;

    const top = document.createElement("div");
    top.className = "postit-top";

    const tag = document.createElement("span");
    tag.className = "postit-tag";
    tag.textContent = `#${item.category || "기타"}`;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "postit-close-btn";
    closeBtn.dataset.action = "delete";
    closeBtn.setAttribute("aria-label", "할 일 삭제");
    closeBtn.textContent = "×";

    top.append(tag, closeBtn);

    const info = document.createElement("div");
    info.className = "postit-info";

    const dateText = document.createElement("span");
    dateText.textContent = formatCardDate(item);

    const priority = document.createElement("div");
    priority.className = "postit-priority";
    priority.textContent = PRIORITY_LABEL[item.priority] || "";

    info.append(dateText, priority);

    const content = document.createElement("div");
    content.className = "postit-content";

    const h3 = document.createElement("h3");
    h3.textContent = item.title;

    const desc = document.createElement("p");
    desc.textContent = item.description || "";

    content.append(h3, desc);

    const bottom = document.createElement("div");
    bottom.className = "postit-bottom";

    const statusBadge = document.createElement("span");
    statusBadge.className = "postit-status";
    statusBadge.textContent = statusLabel;

    const actions = document.createElement("div");
    actions.className = "postit-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.dataset.action = "edit";
    editBtn.textContent = "수정하기";

    const select = document.createElement("select");
    select.className = "postit-status-select";
    select.dataset.action = "status";
    select.setAttribute("aria-label", "상태 변경");

    [
      { value: "todo", text: "진행 예정" },
      { value: "inProgress", text: "진행 중" },
      { value: "done", text: "완료" },
    ].forEach((opt) => {
      const optionEl = document.createElement("option");
      optionEl.value = opt.value;
      optionEl.textContent = opt.text;
      if (opt.value === currentStatus) optionEl.selected = true;
      select.append(optionEl);
    });

    actions.append(editBtn, select);
    bottom.append(statusBadge, actions);

    li.append(top, content, info, bottom);
    listEl.append(li);
  });
}
//* 수진 (필터 ) */
