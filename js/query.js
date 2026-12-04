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
    priority: "all",
    sortBy: "createdAt",
    sortDir: "desc", // "desc" | "asc"
  };
}

export function applyQuery(todos, query) {
  const kw = (query.keyword || "").trim().toLowerCase();

  const filtered = todos.filter((item) => {
    const matchKeyword =
      !kw ||
      (item.title && item.title.toLowerCase().includes(kw)) ||
      (item.description && item.description.toLowerCase().includes(kw));

    const matchCategory =
      query.category === "all" || item.category === query.category;

    const matchPriority =
      query.priority === "all" || item.priority === query.priority;

    return matchKeyword && matchCategory && matchPriority;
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
