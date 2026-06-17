import fs from "fs";

let content = fs.readFileSync("dashboard/app.js", "utf8");

// 1. Update Constants
content = content.replace(
  /const LEVEL_ORDER = \["전체", "검토전", "위험", "주의", "신규검토", "보완필요", "중점검토", "구분확인필요", "정상"\];/,
  `const LEVEL_ORDER = ["전체", "검토전", "반려", "감액", "근거보완필요", "증액", "승인"];`
);

content = content.replace(
  /const LEVEL_PRIORITY = \{[\s\S]*?\};\n/,
  `const LEVEL_PRIORITY = {
  검토전: 7,
  반려: 6,
  감액: 5,
  근거보완필요: 4,
  증액: 3,
  승인: 2,
};
`
);

content = content.replace(
  /const LEVEL_LABEL_CLASS = \{[\s\S]*?\};\n/,
  `const LEVEL_LABEL_CLASS = {
  검토전: "badge badge-gray",
  반려: "badge badge-risk",
  감액: "badge badge-risk",
  근거보완필요: "badge badge-rework",
  증액: "badge badge-caution",
  승인: "badge badge-normal",
};
`
);

// 2. Add elements
content = content.replace(
  /detailLevelBadge: document\.getElementById\("detail-level-badge"\),/,
  `detailLevelBadge: document.getElementById("detail-level-badge"),
  detailConfidenceChip: document.getElementById("detail-confidence-chip"),
  detailConfidenceReason: document.getElementById("detail-confidence-reason"),`
);

// 3. Update renderTable
content = content.replace(
  /<td>\$\{renderInlineBadge\(getDisplayedAiLevel\(item\)\)\}<\/td>/,
  `<td>\${renderInlineBadge(getDisplayedAiLevel(item))}</td>
          <td>\${renderConfidenceLight(item.aiConfidence)}</td>`
);

// 4. Update renderDetail null state
content = content.replace(
  /elements\.detailRouteChip\.textContent = "-";/,
  `elements.detailRouteChip.textContent = "-";
    if (elements.detailConfidenceChip) elements.detailConfidenceChip.textContent = "-";
    if (elements.detailConfidenceReason) elements.detailConfidenceReason.textContent = "-";`
);

// 5. Update renderDetail active state
content = content.replace(
  /elements\.detailRouteChip\.textContent = record\.reviewRoute;/,
  `elements.detailRouteChip.textContent = record.reviewRoute;
  if (elements.detailConfidenceChip) elements.detailConfidenceChip.innerHTML = renderConfidenceLight(record.aiConfidence) + " " + escapeHtml(record.aiConfidence || "-");
  if (elements.detailConfidenceReason) elements.detailConfidenceReason.textContent = record.aiConfidenceReason || "-";`
);

// 6. Add renderConfidenceLight and update renderInlineBadge
content = content.replace(
  /function renderInlineBadge\(label\) \{[\s\S]*?return `<span class="\$\{className\}">\$\{escapeHtml\(label\)\}<\/span>`;\n\}/,
  `function renderInlineBadge(label) {
  const className = /반려|감액/.test(label)
    ? "badge badge-risk"
    : /증액/.test(label)
      ? "badge badge-caution"
      : /보완/.test(label)
        ? "badge badge-rework"
        : /승인|확정/.test(label)
          ? "badge badge-normal"
          : "badge badge-gray";
  return \`<span class="\${className}">\${escapeHtml(label)}</span>\`;
}

function renderConfidenceLight(confidence) {
  if (confidence === "높음") return \`<span title="높음">🟢</span>\`;
  if (confidence === "중간") return \`<span title="중간">🟡</span>\`;
  if (confidence === "낮음") return \`<span title="낮음">🔴</span>\`;
  return \`<span title="대기">⚪</span>\`;
}`
);

// 7. Update fallback derivations if they exist
content = content.replace(
  /if \(aiLevel === "위험" \|\| aiLevel === "주의"\) \{/g,
  `if (aiLevel === "반려" || aiLevel === "감액") {`
);
content = content.replace(
  /if \(aiLevel === "위험" \|\| aiLevel === "중점검토"\) \{/g,
  `if (aiLevel === "반려" || aiLevel === "감액") {`
);

fs.writeFileSync("dashboard/app.js", content, "utf8");
console.log("app.js updated successfully");
