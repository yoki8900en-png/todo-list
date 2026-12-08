//* 수진 (화면 오늘 날짜 및 통계) */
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
  if (monthEl) {
    monthEl.textContent = String(now.getMonth() + 1).padStart(2, "0");
  }
  if (dayEl) dayEl.textContent = String(now.getDate()).padStart(2, "0");
  if (weekdayEl) weekdayEl.textContent = weekdays[now.getDay()];
}

export function renderSummaryBar(allTodos, query) {
  const safeTodos = Array.isArray(allTodos) ? allTodos : [];
  const total = safeTodos.length;
  const todoCount = safeTodos.filter((item) => item.status === "todo").length;
  const inProgressCount = safeTodos.filter(
    (item) => item.status === "inProgress",
  ).length;
  const doneCount = safeTodos.filter((item) => item.status === "done").length;

  const rate = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  const progressEl = document.getElementById("achievementProgress");
  const fillEl = document.getElementById("achievementFill");
  const rateEl = document.getElementById("achievementRate");

  if (progressEl) progressEl.setAttribute("aria-valuenow", String(rate));
  if (fillEl instanceof HTMLElement) fillEl.style.width = `${rate}%`;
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

  const safeVisible = Array.isArray(visibleTodos) ? visibleTodos : [];
  const safeAll = Array.isArray(allTodos) ? allTodos : safeVisible;

  const grouped = {
    inProgress: safeVisible.filter((item) => item.status === "inProgress"),
    todo: safeVisible.filter((item) => item.status === "todo"),
    done: safeVisible.filter((item) => item.status === "done"),
  };

  const columnLabels = [
    {
      className: "inProgress-section",
      label: "진행 중",
      count: grouped.inProgress.length,
    },
    {
      className: "todo-section",
      label: "진행 예정",
      count: grouped.todo.length,
    },
    {
      className: "done-section",
      label: "완료",
      count: grouped.done.length,
    },
  ];

  columnLabels.forEach(({ className, label, count }) => {
    const heading = document.querySelector(`.${className} h2`);
    const tab = document.querySelector(`.todo-tab[data-target="${className}"]`);

    if (heading) {
      heading.textContent = `${label} (${count})`;
    }

    if (tab) {
      tab.textContent = `${label} (${count})`;
    }
  });

  const hiddenByFilter = (status) =>
    Boolean(isFiltered) && safeAll.some((item) => item.status === status);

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

// 중요도 별 마크업 (고유 ID 없이 깔끔하게 재사용)
const priorirySvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="#E5A93C" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M12 2.5L14.9 8.4L21.4 9.3L16.7 13.9L17.8 20.4L12 17.3L6.2 20.4L7.3 13.9L2.6 9.3L9.1 8.4L12 2.5Z" />
</svg>`;

function createPriorityStarElement() {
  const tpl = document.createElement("template");
  tpl.innerHTML = priorirySvg.trim();
  return tpl.content.firstElementChild;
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
    hint: "진행 상태를 진행 예정으로 바꾸면 이곳에 표시돼요.",
  },
  done: {
    title: "완료한 일이 없어요",
    desc: "작은 일 하나부터 완료해볼까요?",
    hint: "진행 상태를 완료로 바꾸면 이곳에 표시돼요.",
  },
};

const DELETE_ICON_SVG = `<svg
  width="17"
  height="17"
  viewBox="0 0 17 17"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
>
  <path
    d="M15.496 16.744L8.37201 9.64601L1.27401 16.744L9.53674e-06 15.496L7.12401 8.37201L9.53674e-06 1.27401L1.27401 1.00136e-05L8.37201 7.12401L15.496 1.00136e-05L16.744 1.24801L9.64601 8.37201L16.744 15.496L15.496 16.744Z"
    fill="#776D58"
  />
</svg>`;

const STATUS_ARROW_SVG = `<svg
  class="postit-status-arrow"
  width="10"
  height="5"
  viewBox="0 0 10 5"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
>
  <path
    d="M0.112656 0.104609L5 4.13779L9.88739 0.104609"
    stroke="#746950"
  />
</svg>`;

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) ? date.toLocaleDateString("ko-KR") : "-";
}

//* 수진 (필터 ) */

// 용현 포스트잇 생성
function fillColumn(
  listEl,
  items,
  statusLabel,
  currentStatus,
  noResult = false,
) {
  listEl.replaceChildren();

  if (items.length === 0) {
    const empty = noResult
      ? {
          title: "검색 결과가 없어요",
          desc: "다른 검색어나 필터로 찾아보세요.",
          hint: "검색어를 지우거나 필터를 초기화해서 전체 목록을 확인해 보세요.",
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

  const now = new Date();
  const todayText = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  items.forEach((item) => {
    const postit = document.createElement("li");
    postit.className = "postit";
    postit.dataset.id = String(item.id);
    postit.tabIndex = 0;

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
    closeBtn.innerHTML = DELETE_ICON_SVG;

    top.append(tag, closeBtn);

    const content = document.createElement("div");
    content.className = "postit-content";

    const postitTitle = document.createElement("h3");
    postitTitle.textContent = item.title;

    const postitDesc = document.createElement("p");
    postitDesc.textContent = item.description || "";

    content.append(postitTitle, postitDesc);

    const info = document.createElement("div");
    info.className = "postit-info";

    const infoSpan = document.createElement("span");
    const dueText = String(item.dueDate || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueText)) {
      infoSpan.textContent = "완료기한: 없음";
    } else {
      infoSpan.textContent =
        dueText === todayText ? "완료기한: 오늘" : `완료기한: ${dueText}`;
      if (dueText < todayText && currentStatus !== "done") {
        infoSpan.textContent += " · 기한 지남";
        infoSpan.classList.add("is-overdue");
      }
    }

    const postitPriority = document.createElement("div");
    postitPriority.className = "postit-priority";
    const starCount =
      item.priority === "high" ? 2 : item.priority === "medium" ? 1 : 0;
    for (let i = 0; i < starCount; i++) {
      const starEl = createPriorityStarElement();
      if (starEl) postitPriority.append(starEl);
    }

    info.append(infoSpan, postitPriority);

    const bottom = document.createElement("div");
    bottom.className = "postit-bottom";

    const dateInfo = document.createElement("div");
    dateInfo.className = "postit-dates";

    const createdDate = document.createElement("p");
    createdDate.textContent = `등록일: ${formatDate(item.createdAt)}`;
    dateInfo.append(createdDate);

    if (item.status === "done") {
      const completedDate = document.createElement("p");
      completedDate.textContent = `완료일: ${formatDate(item.completedAt)}`;
      dateInfo.append(completedDate);
    } else if (item.updatedAt !== item.createdAt && item.updatedAt !== null) {
      const updatedDate = document.createElement("p");
      updatedDate.textContent = `수정일: ${formatDate(item.updatedAt)}`;
      dateInfo.append(updatedDate);
    }

    const actions = document.createElement("div");
    actions.className = "postit-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.dataset.action = "edit";
    editBtn.textContent = "수정하기";

    const postitStatusWrapper = document.createElement("details");
    postitStatusWrapper.className = "postit-status-wrapper";

    const postitStatusDisplay = document.createElement("summary");
    postitStatusDisplay.className = "postit-status-display";

    postitStatusDisplay.innerHTML = `<span>상태변경</span> <svg
  class="postit-status-arrow"
  width="10"
  height="5"
  viewBox="0 0 10 5"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
>
  <g transform="translate(0, 5) scale(1, -1)">
    <path
      d="M0.112656 0.104609L5 4.13779L9.88739 0.104609"
      stroke="#746950"
    />
  </g>
</svg>`;

    const postitStatusOptions = document.createElement("ul");
    postitStatusOptions.className = "postit-status-options";

    const statusOptions = [
      { value: "inProgress", text: "진행 중" },
      { value: "todo", text: "진행 예정" },
      { value: "done", text: "완료" },
    ];

    statusOptions.forEach(({ value, text }) => {
      const option = document.createElement("li");

      const optButton = document.createElement("button");
      optButton.className = "opt-button";
      optButton.type = "button";
      optButton.dataset.status = value;
      optButton.textContent = text;

      if (value === currentStatus) {
        optButton.setAttribute("aria-current", "true");
      }

      option.append(optButton);
      postitStatusOptions.append(option);
    });

    postitStatusWrapper.append(postitStatusDisplay, postitStatusOptions);

    actions.append(editBtn, postitStatusWrapper);
    bottom.append(dateInfo, actions);

    postit.append(top, content, info, bottom);
    listEl.append(postit);
  });
}
// 용현 포스트잇 생성 끝
