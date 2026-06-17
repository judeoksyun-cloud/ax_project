import fs from "fs";

let css = fs.readFileSync("dashboard/styles.css", "utf8");

// 1. Remove grid styles from workflow-board and make it flex-column
css = css.replace(
  /\.workflow-board \{\s*display: grid;\s*grid-template-columns: repeat\(7, minmax\(140px, 1fr\)\);\s*gap: 12px;\s*margin-top: 14px;\s*\}/,
  `.workflow-board {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}`
);

// 2. Remove media query override for workflow-board
css = css.replace(
  /  \.workflow-board \{\s*grid-template-columns: repeat\(3, minmax\(160px, 1fr\)\);\s*\}\s*/,
  ""
);

// 3. Update field-select padding and font-size
css = css.replace(
  /\.field-select,\s*\.search-input,\s*\.memo-entry input \{\s*width: 100%;\s*padding: 10px 12px;\s*color: var\(--text\);\s*\}/,
  `.search-input,
.memo-entry input {
  width: 100%;
  padding: 10px 12px;
  color: var(--text);
}

.field-select {
  width: 100%;
  padding: 6px 10px;
  color: var(--text);
  font-size: 13px;
}`
);

// 4. Make top-filters-row vertical
css = css.replace(
  /@media \(min-width: 1100px\) \{\s*\.top-filters-row \{\s*flex-direction: row;\s*align-items: center;\s*gap: 32px;\s*\}\s*\}/,
  `/* Removed horizontal layout for top filters */`
);

// 5. Update top-filters-row gap
css = css.replace(
  /\.top-filters-row \{\s*display: flex;\s*flex-direction: column;\s*gap: 16px;\s*\}/,
  `.top-filters-row {
  display: flex;
  flex-direction: column;
  gap: 12px;
}`
);

// 6. Update top-filter-panel to reduce padding since they are stacked
css = css.replace(
  /\.top-filter-panel \{\s*position: sticky;\s*top: var\(--sticky-top\);\s*z-index: 7;\s*background: var\(--panel\);\s*padding: 12px 16px;\s*border-bottom: 1px solid var\(--line\);\s*margin: -16px -16px 16px -16px;\s*box-shadow: 0 4px 12px rgba\(15, 23, 42, 0\.04\);\s*\}/,
  `.top-filter-panel {
  position: sticky;
  top: var(--sticky-top);
  z-index: 7;
  background: var(--panel);
  padding: 16px 20px;
  border-bottom: 1px solid var(--line);
  margin: -16px -16px 16px -16px;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.04);
}`
);

fs.writeFileSync("dashboard/styles.css", css, "utf8");
console.log("UI updates 2 completed.");
