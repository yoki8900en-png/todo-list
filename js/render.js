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
    closeBtn.innerHTML = `<svg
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

    top.append(tag, closeBtn);

    // const info = document.createElement("div");
    // info.className = "postit-info";

    // const dateText = document.createElement("span");
    // dateText.textContent = formatCardDate(item);

    // const priority = document.createElement("div");
    // priority.className = "postit-priority";
    // priority.textContent = PRIORITY_LABEL[item.priority] || "";

    // info.append(dateText, priority);

    const content = document.createElement("div");
    content.className = "postit-content";

    const h3 = document.createElement("h3");
    h3.textContent = item.title;

    const desc = document.createElement("p");
    desc.textContent = item.description || "";

    content.append(h3, desc);

    const info = document.createElement("div");
    info.className = "postit-info";

    const infoSpan = document.createElement("span");
    console.log(item.id, item.periodEnd);
    if (item.periodEnd === undefined) {
      infoSpan.textContent = "완료기한: 없음";
    } else {
      const targetDate = new Date(item.periodEnd);

      targetDate.setHours(0, 0, 0, 0);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (targetDate === today) {
        infoSpan.textContent = "완료기한: 오늘";
      } else {
        const year = targetDate.getFullYear();
        const month = String(targetDate.getMonth() + 1).padStart(2, "0");
        const day = String(targetDate.getDate()).padStart(2, "0");
        infoSpan.textContent = `완료기한: ${year}-${month}-${day}`;
      }
    }
    const postitPriority = document.createElement("div");
    postitPriority.className = "postit-priority";
    let count = 0;
    switch (item.priority) {
      case "high": {
        count = 2;
        break;
      }
      case "medium": {
        count = 1;
        break;
      }
      default: {
        count = 0;
      }
    }
    for (let i = 0; i < count; i++) {
      postitPriority.innerHTML = `<svg
                    width="23"
                    height="24"
                    viewBox="0 0 23 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    xmlns:xlink="http://www.w3.org/1999/xlink"
                  >
                    <rect
                      width="23"
                      height="24"
                      fill="url(#pattern0_2021_3326)"
                    />
                    <defs>
                      <pattern
                        id="pattern0_2021_3326"
                        patternContentUnits="objectBoundingBox"
                        width="1"
                        height="1"
                      >
                        <use
                          xlink:href="#image0_2021_3326"
                          transform="matrix(0.00694444 0 0 0.00665509 0 -0.00245949)"
                        />
                      </pattern>
                      <image
                        id="image0_2021_3326"
                        width="144"
                        height="151"
                        preserveAspectRatio="none"
                        xlink:href="data:image/png;base64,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"
                      />
                    </defs>
                  </svg>
      `;
    }
    info.append(infoSpan, postitPriority);

    const bottom = document.createElement("div");
    bottom.className = "postit-bottom";

    const statusBadge = document.createElement("span");
    statusBadge.className = "postit-status-txt";
    statusBadge.textContent = statusLabel;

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
                        <path
                          d="M0.112656 0.104609L5 4.13779L9.88739 0.104609"
                          stroke="#746950"
                        />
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
    // const firstStatusOption = document.createElement("li");
    // firstStatusOption.textContent = "진행 중";
    // const secondStatusOption = document.createElement("li");
    // secondStatusOption.textContent = "진행 예정";
    // const thirdStatusOption = document.createElement("li");
    // thirdStatusOption.textContent = "완료";

    // postitStatusOptions.append(
    //   firstStatusOption,
    //   secondStatusOption,
    //   thirdStatusOption,
    // );

    postitStatusWrapper.append(postitStatusDisplay, postitStatusOptions);
    // const select = document.createElement("select");
    // select.className = "postit-status-select";
    // select.dataset.action = "status";
    // select.setAttribute("aria-label", "상태 변경");

    // [
    //   { value: "todo", text: "진행 예정" },
    //   { value: "inProgress", text: "진행 중" },
    //   { value: "done", text: "완료" },
    // ].forEach((opt) => {
    //   const optionEl = document.createElement("option");
    //   optionEl.value = opt.value;
    //   optionEl.textContent = opt.text;
    //   if (opt.value === currentStatus) optionEl.selected = true;
    //   select.append(optionEl);
    // });

    actions.append(editBtn, postitStatusWrapper);
    bottom.append(statusBadge, actions);

    li.append(top, content, info, bottom);
    listEl.append(li);
  });
}
//* 수진 (필터 ) */
