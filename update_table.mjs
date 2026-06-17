import fs from "fs";

// 1. Update index.html
let html = fs.readFileSync("dashboard/index.html", "utf8");

// Extract the <th> rows
const theadMatch = html.match(/<tr>\s*(<th>[\s\S]*?<\/th>\s*)*<\/tr>/);
if (theadMatch) {
  let theadHtml = theadMatch[0];
  // Remove <th>담당자</th> from its current position
  theadHtml = theadHtml.replace(/\s*<th>담당자<\/th>/, "");
  // Insert <th>담당자</th> after <th>부서</th>
  theadHtml = theadHtml.replace(/<th>부서<\/th>/, "<th>부서</th>\n                    <th>담당자</th>");
  html = html.replace(theadMatch[0], theadHtml);
  fs.writeFileSync("dashboard/index.html", html, "utf8");
}

// 2. Update app.js
let js = fs.readFileSync("dashboard/app.js", "utf8");

// Change colspan="11" to colspan="12"
js = js.replace(/colspan="11"/g, 'colspan="12"');

// Reorder table columns in renderTable
const oldRowHtml = `
          <td>\${escapeHtml(item.testId)}</td>
          <td>\${renderRequestTypeBadge(item.requestType)}</td>
          <td>\${renderInlineBadge(getDisplayedWorkflowStatus(item))}</td>
          <td>\${escapeHtml(item.departmentName)}</td>
          <td>\${escapeHtml(item.workName)}</td>
          <td>\${escapeHtml(item.accountName)}</td>
          <td>\${escapeHtml(formatMoney(item.requestedAmount))}</td>
          <td class="\${item.requestExcess >= 0 ? "negative" : "positive"}">\${escapeHtml(formatPct(item.requestExcess))}</td>
          <td>\${renderInlineBadge(getDisplayedAiLevel(item))}</td>
          <td>\${renderConfidenceLight(item.aiConfidence)}</td>
          <td>\${escapeHtml(item.ownerName)}</td>
          <td>\${escapeHtml(getDisplayedNextAction(item))}</td>`;

const newRowHtml = `
          <td>\${escapeHtml(item.testId)}</td>
          <td>\${renderRequestTypeBadge(item.requestType)}</td>
          <td>\${renderTableStatusBadge(getDisplayedWorkflowStatus(item))}</td>
          <td>\${escapeHtml(item.departmentName)}</td>
          <td>\${escapeHtml(item.ownerName)}</td>
          <td>\${escapeHtml(item.workName)}</td>
          <td>\${escapeHtml(item.accountName)}</td>
          <td>\${escapeHtml(formatMoney(item.requestedAmount))}</td>
          <td class="\${item.requestExcess >= 0 ? "negative" : "positive"}">\${escapeHtml(formatPct(item.requestExcess))}</td>
          <td>\${renderInlineBadge(getDisplayedAiLevel(item))}</td>
          <td>\${renderConfidenceLight(item.aiConfidence)}</td>
          <td>\${escapeHtml(getDisplayedNextAction(item))}</td>`;

js = js.replace(oldRowHtml, newRowHtml);

// Add renderTableStatusBadge function
const statusBadgeFunc = `
function renderTableStatusBadge(status) {
  const meta = BOARD_STATUS_META[status];
  let displayLabel = status;
  if (meta && meta.markerType === "number") {
    displayLabel = \`\${meta.marker}\${status}\`;
  }
  return renderInlineBadge(displayLabel);
}

function renderInlineBadge`;

js = js.replace(/function renderInlineBadge/, statusBadgeFunc);

fs.writeFileSync("dashboard/app.js", js, "utf8");

console.log("Table columns reordered and status numbers added.");
