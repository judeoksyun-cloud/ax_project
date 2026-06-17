import fs from "fs";

// 1. Update index.html
let html = fs.readFileSync("dashboard/index.html", "utf8");

// Remove the paragraph under workflow board in sidebar
html = html.replace(
  /<div class="section-header" style="margin-bottom: 12px;">\s*<div>\s*<h2>업무 흐름 보드<\/h2>\s*<p>각 흐름을 클릭하면 아래 신청건 목록이 해당 상태만 보이도록 바뀝니다\.<\/p>\s*<\/div>/,
  `<div class="section-header" style="margin-bottom: 12px;">
                <div>
                  <h2 style="margin: 0; font-size: 14px; color: var(--muted);">업무 흐름 보드</h2>
                </div>`
);

fs.writeFileSync("dashboard/index.html", html, "utf8");

// 2. Update app.js
let js = fs.readFileSync("dashboard/app.js", "utf8");

// Remove the board caption from renderBoard
js = js.replace(
  /<p class="board-caption">[\s\S]*?<\/p>/,
  ""
);

fs.writeFileSync("dashboard/app.js", js, "utf8");

// 3. Update styles.css
let css = fs.readFileSync("dashboard/styles.css", "utf8");

// Update workflow board to be vertical
css = css.replace(
  /\.workflow-board \{\s*display: flex;\s*gap: 12px;\s*overflow-x: auto;\s*padding-bottom: 8px;\s*\}/,
  `.workflow-board {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: 0;
}`
);

// Update board-column height/width padding
css = css.replace(
  /\.board-column \{\s*flex: 1 0 140px;\s*display: flex;\s*flex-direction: column;\s*align-items: flex-start;\s*text-align: left;\s*background: var\(--panel\);\s*border: 1px solid var\(--line\);\s*border-radius: 8px;\s*padding: 12px 14px;\s*cursor: pointer;\s*transition: all 0\.2s;\s*box-shadow: 0 1px 2px rgba\(0, 0, 0, 0\.02\);\s*\}/,
  `.board-column {
  width: 100%;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 6px;
  padding: 8px 12px;
  cursor: pointer;
  transition: all 0.2s;
}`
);

// Update board-head to be row and minimal
css = css.replace(
  /\.board-head \{\s*display: flex;\s*align-items: center;\s*justify-content: space-between;\s*width: 100%;\s*margin-bottom: 8px;\s*gap: 8px;\s*\}/,
  `.board-head {
  display: flex;
  align-items: center;
  gap: 8px;
}`
);

// Remove existing horizontal filter styles to inject new ones
css = css.replace(/\.filter-list\.horizontal \{\s*display: flex;\s*flex-direction: row;\s*flex-wrap: wrap;\s*gap: 8px;\s*\}/, "");
css = css.replace(/\.filter-list\.horizontal \.filter-item \{\s*width: auto;\s*padding: 6px 12px;\s*gap: 8px;\s*margin-bottom: 0;\s*\}/, "");

// Top filters row layout
css = css.replace(
  /\.top-filters-row \{\s*display: flex;\s*flex-direction: column;\s*gap: 12px;\s*\}/,
  `.top-filters-row {
  display: flex;
  flex-direction: column;
  gap: 16px;
}`
);

// Inject beautiful horizontal filter styles
css += `
.filter-list.horizontal {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 4px;
}

.filter-list.horizontal .filter-item {
  width: auto;
  display: inline-flex;
  align-items: center;
  padding: 6px 12px;
  margin-bottom: 0;
  border-radius: 20px;
  border: 1px solid transparent;
  background: transparent;
  box-shadow: none;
  font-size: 13px;
  font-weight: 500;
  color: var(--muted);
  gap: 6px;
}

.filter-list.horizontal .filter-item:hover {
  background: var(--bg);
  border-color: var(--line);
}

.filter-list.horizontal .filter-item.is-active {
  background: #f0fdf4;
  border-color: #bbf7d0;
  color: #166534;
  font-weight: 700;
}

/* Adjust confidence active color separately if we want, or keep generic */
.top-filter-group:nth-child(2) .filter-list.horizontal .filter-item.is-active {
  background: #eff6ff;
  border-color: #bfdbfe;
  color: #1e40af;
}

.filter-list.horizontal .menu-count {
  background: rgba(0,0,0,0.06);
  color: var(--muted);
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 10px;
  font-size: 11px;
}

.filter-list.horizontal .filter-item.is-active .menu-count {
  background: rgba(0,0,0,0.1);
  color: inherit;
}
`;

fs.writeFileSync("dashboard/styles.css", css, "utf8");

console.log("UI updates completed.");
