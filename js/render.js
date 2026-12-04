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
  const scheduledCount = allTodos.filter(
    (item) => item.status === "scheduled",
  ).length;
  const ongoingCount = allTodos.filter(
    (item) => item.status === "ongoing",
  ).length;
  const doneCount = allTodos.filter((item) => item.status === "done").length;

  const rate = total === 0 ? 0 : Math.round((doneCount / total) * 1000) / 10;

  const progressEl = document.getElementById("achievementProgress");
  const fillEl = document.getElementById("achievementFill");
  const rateEl = document.getElementById("achievementRate");

  if (progressEl) progressEl.setAttribute("aria-valuenow", String(rate));
  if (fillEl) fillEl.style.width = `${rate}%`;
  if (rateEl) rateEl.textContent = `${rate}%`;

  const allEl = document.getElementById("countAll");
  const todoEl = document.getElementById("countScheduled");
  const progressCountEl = document.getElementById("countOngoing");
  const doneEl = document.getElementById("countDone");

  if (allEl) allEl.textContent = String(total);
  if (todoEl) todoEl.textContent = String(scheduledCount);
  if (progressCountEl) progressCountEl.textContent = String(ongoingCount);
  if (doneEl) doneEl.textContent = String(doneCount);

  const badgeEl = document.getElementById("activeFilterBadge");
  if (badgeEl && query) {
    let activeCount = 0;
    if (query.category !== "all") activeCount += 1;
    if (query.priority !== "all") activeCount += 1;
    badgeEl.textContent = String(activeCount);
    badgeEl.hidden = activeCount === 0;
  }
}

export function renderColumns(visibleTodos) {
  const ongoingList = document.querySelector(".ongoing-section .todo-list");
  const scheduledList = document.querySelector(".scheduled-section .todo-list");
  const doneList = document.querySelector(".done-section .todo-list");

  if (!ongoingList || !scheduledList || !doneList) return;

  const grouped = {
    ongoing: visibleTodos.filter((item) => item.status === "ongoing"),
    scheduled: visibleTodos.filter((item) => item.status === "scheduled"),
    done: visibleTodos.filter((item) => item.status === "done"),
  };

  fillColumn(ongoingList, grouped.ongoing, "진행 중", "ongoing");
  fillColumn(scheduledList, grouped.scheduled, "진행 예정", "scheduled");
  fillColumn(doneList, grouped.done, "완료", "done");
}

function fillColumn(listEl, items, statusLabel, currentStatus) {
  listEl.innerHTML = "";

  if (items.length === 0) {
    const emptyLi = document.createElement("li");
    emptyLi.className = "none-box";

    const h3 = document.createElement("h3");
    h3.textContent = `아직 ${statusLabel} 일이 없어요`;

    const p = document.createElement("p");
    p.textContent = "새로운 할 일을 추가하거나 상태를 변경해 보세요.";

    emptyLi.append(h3, p);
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

    const content = document.createElement("div");
    content.className = "postit-content";

    const h4 = document.createElement("h4");
    h4.textContent = item.title;

    const desc = document.createElement("p");
    desc.textContent = item.description || "";

    content.append(h4, desc);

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
      { value: "scheduled", text: "진행 예정" },
      { value: "ongoing", text: "진행 중" },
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

    li.append(top, content, bottom);
    listEl.append(li);
  });
}
//* 수진 (필터 ) */

// 김어진
// 상태 변경 옵션을 클릭하면 자동으로 닫힘
document.addEventListener("click", (event) => {
  const item = event.target.closest(".postit-status-options li");

  if (!item) return;

  item.closest("details").removeAttribute("open");
});
