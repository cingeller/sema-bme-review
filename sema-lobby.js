(() => {
  "use strict";
  const workbenchAnchors = new Set([
    "today", "progress", "review", "materials", "recall", "summary",
    "study-plan", "all-courses", "catalog", "storage-note",
    "bme6123", "bme6145", "bme6111", "bme6101", "bme5110",
  ]);
  const anchor = location.hash.slice(1);
  if (workbenchAnchors.has(anchor) || new URLSearchParams(location.search).has("day")) {
    location.replace("study-workbench.html" + location.search + location.hash);
    return;
  }

  const time = document.getElementById("lobby-time");
  const format = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  function updateTime() {
    const now = new Date();
    time.dateTime = now.toISOString();
    time.textContent = format.format(now);
  }
  updateTime();
  window.setInterval(updateTime, 30000);
})();
