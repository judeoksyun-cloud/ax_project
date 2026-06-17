import fs from "fs";

// 1. Update index.html
let html = fs.readFileSync("dashboard/index.html", "utf8");

// Extract the board-panel
const boardPanelMatch = html.match(/<section class="board-panel">[\s\S]*?<\/section>/);
const boardPanelHtml = boardPanelMatch[1] || boardPanelMatch[0];
html = html.replace(/<section class="board-panel">[\s\S]*?<\/section>\s*/, "");

// Modify board-panel for sidebar (remove padding/box-shadow via class or inline, add sidebar-section class)
const modifiedBoardPanel = boardPanelHtml
  .replace(/<section class="board-panel">/, '<section class="sidebar-section" id="sidebar-board-panel">')
  .replace(/<h2>업무 흐름 보드<\/h2>/, '<h2>업무 흐름 보드</h2>')
  .replace(/<div class="section-header">/, '<div class="section-header" style="margin-bottom: 12px;">');

// Extract the AI filters
html = html.replace(/<section class="sidebar-section">\s*<h2>AI 분석 결과<\/h2>\s*<div id="level-filter-list" class="filter-list"><\/div>\s*<\/section>/, "");
html = html.replace(/<section class="sidebar-section">\s*<h2>AI 신뢰도<\/h2>\s*<div id="confidence-filter-list" class="filter-list"><\/div>\s*<\/section>/, "");

// Insert the modified board-panel into the sidebar (after 역할 선택)
html = html.replace(
  /(<section class="sidebar-section">\s*<h2>역할 선택<\/h2>[\s\S]*?<\/section>)/,
  `$1\n\n          ${modifiedBoardPanel}`
);

// Add the new top-filter-panel inside table-panel
const topFilterHtml = `
            <div id="top-filter-panel" class="top-filter-panel">
              <div class="top-filters-row">
                <div class="top-filter-group">
                  <h2 class="filter-label">AI 분석결과</h2>
                  <div id="level-filter-list" class="filter-list horizontal"></div>
                </div>
                <div class="top-filter-group">
                  <h2 class="filter-label">AI 신뢰도</h2>
                  <div id="confidence-filter-list" class="filter-list horizontal"></div>
                </div>
              </div>
            </div>`;

html = html.replace(
  /<section class="table-panel">\s*<div class="section-header table-header">/,
  `<section class="table-panel">\n${topFilterHtml}\n            <div class="section-header table-header">`
);

fs.writeFileSync("dashboard/index.html", html, "utf8");

// 2. Update styles.css
let css = fs.readFileSync("dashboard/styles.css", "utf8");

css = css.replace(/--board-panel-height: 0px;/, '--top-filter-height: 0px;');
css = css.replace(/var\(--board-panel-height\)/g, 'var(--top-filter-height)');

// Remove .board-panel sticky behavior
css = css.replace(/\.board-panel \{\s*position: sticky;\s*top: var\(--sticky-top\);\s*z-index: 7;\s*box-shadow: 0 6px 18px rgba\(15, 23, 42, 0\.06\);\s*\}/, 
`.board-panel {
  /* moved to sidebar, no longer sticky here */
}`);

// Add top-filter-panel styles
css += `
.top-filter-panel {
  position: sticky;
  top: var(--sticky-top);
  z-index: 7;
  background: var(--panel);
  padding: 12px 16px;
  border-bottom: 1px solid var(--line);
  margin: -16px -16px 16px -16px;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
}

.top-filters-row {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

@media (min-width: 1100px) {
  .top-filters-row {
    flex-direction: row;
    align-items: center;
    gap: 32px;
  }
}

.top-filter-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.filter-label {
  font-size: 13px;
  font-weight: 700;
  margin: 0;
  color: var(--text);
  white-space: nowrap;
}

.filter-list.horizontal {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-list.horizontal .filter-item {
  width: auto;
  padding: 6px 12px;
  gap: 8px;
  margin-bottom: 0;
}
`;

fs.writeFileSync("dashboard/styles.css", css, "utf8");

// 3. Update app.js
let js = fs.readFileSync("dashboard/app.js", "utf8");

// Update syncStickyLayout
js = js.replace(
  /const boardHeight = elements\.boardPanel\?\.offsetHeight \|\| 0;/,
  `const topFilterHeight = document.getElementById("top-filter-panel")?.offsetHeight || 0;`
);
js = js.replace(
  /document\.documentElement\.style\.setProperty\("--board-panel-height", \`\$\{boardHeight\}px\`\);/,
  `document.documentElement.style.setProperty("--top-filter-height", \`\$\{topFilterHeight\}px\`);`
);

fs.writeFileSync("dashboard/app.js", js, "utf8");

console.log("Layout restructuring completed successfully.");
