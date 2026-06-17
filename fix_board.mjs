import fs from "fs";

let css = fs.readFileSync("dashboard/styles.css", "utf8");

// 1. Rewrite .board-column to flex row
css = css.replace(
  /\.board-column \{\s*appearance: none;\s*display: block;\s*width: 100%;\s*text-align: left;\s*color: var\(--text\);\s*font: inherit;\s*border: 1px solid var\(--line\);\s*border-radius: 8px;\s*background: var\(--panel\);\s*padding: 12px 16px;\s*cursor: pointer;\s*transition: all 0\.2s;\s*\}/,
  `.board-column {
  appearance: none;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  text-align: left;
  color: var(--text);
  font: inherit;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--panel);
  padding: 8px 12px;
  cursor: pointer;
  transition: all 0.2s;
}`
);

// 2. Rewrite .board-head to remove flex-col inner structure if any, or just adjust it
css = css.replace(
  /\.board-head \{\s*display: flex;\s*align-items: center;\s*justify-content: space-between;\s*width: 100%;\s*margin-bottom: 4px;\s*gap: 8px;\s*\}/,
  `.board-head {
  display: flex;
  align-items: center;
  gap: 8px;
}`
);

fs.writeFileSync("dashboard/styles.css", css, "utf8");
console.log("Fixed board-column layout.");
