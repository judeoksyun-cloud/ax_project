import fs from "fs";

let content = fs.readFileSync("dashboard/app.js", "utf8");

// 1. state.filters.confidence = "전체"
content = content.replace(
  /level: "전체",/,
  `level: "전체",
    confidence: "전체",`
);

// 2. captureElements
content = content.replace(
  /elements\.levelFilterList = document\.getElementById\("level-filter-list"\);/,
  `elements.levelFilterList = document.getElementById("level-filter-list");
  elements.confidenceFilterList = document.getElementById("confidence-filter-list");`
);

// 3. filterRecords logic (around line 1070)
content = content.replace(
  /\.filter\(\(record\) => state\.filters\.level === "전체" \|\| getDisplayedAiLevel\(record\) === state\.filters\.level\)/,
  `.filter((record) => state.filters.level === "전체" || getDisplayedAiLevel(record) === state.filters.level)
    .filter((record) => state.filters.confidence === "전체" || (record.aiConfidence || "대기") === state.filters.confidence)`
);

// 4. reset points
content = content.replace(
  /state\.filters\.level = "전체";\n  state\.filters\.division = "전체";/g,
  `state.filters.level = "전체";
  state.filters.confidence = "전체";
  state.filters.division = "전체";`
);
content = content.replace(
  /state\.filters\.level = "전체";\n    state\.filters\.workflowStatus = "전체";/g,
  `state.filters.level = "전체";
    state.filters.confidence = "전체";
    state.filters.workflowStatus = "전체";`
);

// 5. renderAll addition
content = content.replace(
  /renderLevelFilters\(workingRecords\);/,
  `renderLevelFilters(workingRecords);
  renderConfidenceFilters(workingRecords);`
);

// 6. renderConfidenceFilters implementation
const confidenceFilterImpl = `
function renderConfidenceFilters(records) {
  const counts = countBy(records, (item) => item.aiConfidence || "대기");
  const confLevels = ["전체", "높음", "중간", "낮음", "대기"];
  const rows = confLevels.map((conf) => {
    const count = conf === "전체" ? records.length : counts[conf] || 0;
    const active = state.filters.confidence === conf ? " is-active" : "";
    return \`<button class="filter-item\${active}" data-confidence="\${escapeHtml(conf)}"><span>\${renderConfidenceLight(conf === "대기" ? undefined : conf)} \${escapeHtml(conf)}</span><span class="menu-count">\${count}</span></button>\`;
  }).join("");
  if (elements.confidenceFilterList) {
    elements.confidenceFilterList.innerHTML = rows;
    elements.confidenceFilterList.querySelectorAll("[data-confidence]").forEach((button) => {
      button.addEventListener("click", () => {
        state.filters.confidence = button.dataset.confidence;
        renderAll();
      });
    });
  }
}
`;

content = content.replace(
  /function renderBoard/,
  `${confidenceFilterImpl}\nfunction renderBoard`
);

fs.writeFileSync("dashboard/app.js", content, "utf8");
console.log("Updated app.js with confidence filters");
