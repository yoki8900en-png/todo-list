//* 수진 (필터 ) */
const PRIORITY_SCORE = {
  high: 3,
  medium: 2,
  low: 1,
};

export function createFilterQuery() {
  return {
    keyword: "",
    category: "all",
    priorities: [], // ["high", "medium", "low"]
    statuses: [], // ["in-progress", "upcoming", "done"]
    sortBy: "createdAt",
    sortDir: "desc", // "desc" | "asc"
  };
}

export function getUniqueCategories(todos = []) {
  const set = new Set();
  todos.forEach((item) => {
    if (item.category && item.category !== "all") {
      set.add(item.category);
    }
  });
  return [...set];
}

export function getActiveFilterCount(query) {
  let count = 0;
  if (query.category && query.category !== "all") count += 1;
  if (Array.isArray(query.priorities) && query.priorities.length > 0) {
    count += query.priorities.length;
  }
  if (Array.isArray(query.statuses) && query.statuses.length > 0) {
    count += query.statuses.length;
  }
  return count;
}

export function applyQuery(todos, query) {
  const kw = (query.keyword || "").trim().toLowerCase();
  const priorities = query.priorities || [];
  const statuses = query.statuses || [];

  const filtered = todos.filter((item) => {
    // ★ 수진 추가 (5): "#업무"처럼 #로 시작하면 카테고리(태그)로 검색
    const isTagSearch = kw.startsWith("#");
    const tagKw = isTagSearch ? kw.slice(1).trim() : "";
    const matchKeyword = isTagSearch
      ? !tagKw || (item.category && item.category.toLowerCase().includes(tagKw))
      : !kw ||
        (item.title && item.title.toLowerCase().includes(kw)) ||
        (item.description && item.description.toLowerCase().includes(kw));

    const matchCategory =
      !query.category ||
      query.category === "all" ||
      item.category === query.category;

    const matchPriority =
      priorities.length === 0 || priorities.includes(item.priority);

    const matchStatus = statuses.length === 0 || statuses.includes(item.status);

    return matchKeyword && matchCategory && matchPriority && matchStatus;
  });

  const dir = query.sortDir === "asc" ? 1 : -1;

  return [...filtered].sort((a, b) => {
    if (query.sortBy === "title") {
      return (a.title || "").localeCompare(b.title || "", "ko") * dir;
    }
    if (query.sortBy === "priority") {
      return (
        ((PRIORITY_SCORE[a.priority] || 0) -
          (PRIORITY_SCORE[b.priority] || 0)) *
        dir
      );
    }
    const timeA = a[query.sortBy] ? new Date(a[query.sortBy]).getTime() : 0;
    const timeB = b[query.sortBy] ? new Date(b[query.sortBy]).getTime() : 0;
    return (timeA - timeB) * dir;
  });
}
//* 수진 (필터 ) */
