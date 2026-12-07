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
    const endDateValue = item.periodEnd || item.dueDate || "";
    if (!endDateValue) {
      infoSpan.textContent = "완료기한: 없음";
    } else {
      const targetDate = new Date(endDateValue);
      targetDate.setHours(0, 0, 0, 0);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (Number.isNaN(targetDate.getTime())) {
        infoSpan.textContent = "완료기한: 없음";
      } else if (targetDate.getTime() === today.getTime()) {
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
      case "high":
        count = 2;
        break;
      case "medium":
        count = 1;
        break;
      default:
        count = 0;
    }

    const prioritySvg = `<svg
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
                        xlink:href="data:image/png;base64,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VgChCyAJEzIdmyajllwEiEI9bgASEnCGZSolkFoJxjppdxdzcDMbHR3H+/Bka+HUei5k8m03Tg4cPRyKVOtLUrrfPr5evrPAEp2YWRNZETOX4g2cennnz9Zc/vDpxr1VeWO3PWExpyhhggQNdVlBdWkW5bJPF1SIKtfq2rpbkrn9/hu4MP1jLL1/07+24444L73r6095+5+nnv/yS33+48e57z86mK9zW/W33H9z2k7eOvP9e/a43f3Dz9N88u56b6dveqY+99cH3/cV1z53+l9l37z585s3n3z/76a9s+2d/194/73363z/421e+58P9T1r3k95922+60T335Q8//m/33n/+Z+/5/r6L/u771x/901v2+l/5i4Nvf+8j3/35x/8s+a3yD2/50e2vfP1/fvj3b9vbfv/R80/42f88cM7fPnX1l3/9w93P23j39q9+97s37+17/uMf/843T33617t/d/Vff2Hve4996o33Pf3733vyG1627/v7f7/0wZ0P3/nK7f/6F/e/+q3P7L3g3135+n/81D7/+q3PPvfX77vn3O+f/oV/uv89p88c7P745O0/uu/2G940/c+7X7fn339w77/v6+n/8v4nf/1H/3h8/X395+1758T3nv30t73h+f/wQ3/83oPf/a4f/5P7/ub+21+z/843b3v74O17/w/R24f/L/0/AQAA//8DAF7V208AAAAASUVORK5CYII="
                      />
                    </defs>
                  </svg>`;

    for (let i = 0; i < count; i++) {
      postitPriority.insertAdjacentHTML("beforeend", prioritySvg);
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

    actions.append(editBtn, postitStatusWrapper);
    bottom.append(statusBadge, actions);

    li.append(top, content, info, bottom);
    listEl.append(li);
  });
}
//* 수진 (필터 ) */
