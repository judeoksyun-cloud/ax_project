import fs from "fs";
import xlsx from "xlsx";

function copySample() {
  const sourcePath = "data/budget_requests_stress_test_v2.updated.xlsx";
  const targetPath = "data/sample_input.xlsx";

  const sourceWb = xlsx.readFile(sourcePath);
  const targetWb = xlsx.readFile(targetPath);

  const sourceRows = xlsx.utils.sheet_to_json(sourceWb.Sheets[sourceWb.SheetNames[0]], { header: 1 });
  const targetRows = xlsx.utils.sheet_to_json(targetWb.Sheets[targetWb.SheetNames[0]], { header: 1 });

  const targetHeaders = targetRows[0];
  const sourceHeaders = sourceRows[0];

  console.log("Target Headers:", targetHeaders.length, targetHeaders);
  console.log("Source Headers:", sourceHeaders.length, sourceHeaders);

  // Take the first 3 rows of target (header + 2 original)
  const baseTargetRows = targetRows.slice(0, 3);
  
  // Pick 8 diverse rows from source
  // We'll pick rows that have different divisions, new/existing
  const sourceDataRows = sourceRows.slice(1);
  const picked = [];
  
  // Try to pick a mix of new/existing and different departments
  for (const row of sourceDataRows) {
    if (picked.length >= 8) break;
    // skip empty rows
    if (!row[0]) continue;
    
    // just pick every 10th row to get variety
    picked.push(row);
  }

  // Actually, let's just pick specific indices to ensure variety
  const indicesToPick = [10, 25, 45, 60, 75, 85, 95, 105];
  const finalPicked = indicesToPick.map(i => sourceDataRows[i]).filter(Boolean);

  // If columns match, just push
  // Let's assume columns match exactly or we need to map them
  // The user said "budget_requests_stress_test_v2.updated 이걸 참고해서"
  
  for (const row of finalPicked) {
    // We map by header name
    const newRow = [];
    for (let i = 0; i < targetHeaders.length; i++) {
      const headerName = targetHeaders[i];
      const sourceIdx = sourceHeaders.indexOf(headerName);
      if (sourceIdx !== -1) {
        newRow[i] = row[sourceIdx];
      } else {
        newRow[i] = null;
      }
    }
    // Change ID slightly so it's recognized as sample
    const idIdx = targetHeaders.indexOf("테스트ID");
    if (idIdx !== -1 && newRow[idIdx]) {
      newRow[idIdx] = `SAMP-${newRow[idIdx]}`;
    }
    baseTargetRows.push(newRow);
  }

  const newSheet = xlsx.utils.aoa_to_sheet(baseTargetRows);
  targetWb.Sheets[targetWb.SheetNames[0]] = newSheet;
  xlsx.writeFile(targetWb, targetPath);
  
  console.log(`Copied ${finalPicked.length} rows. Total: ${baseTargetRows.length - 1}`);
}

try {
  copySample();
} catch (e) {
  console.error(e);
}
