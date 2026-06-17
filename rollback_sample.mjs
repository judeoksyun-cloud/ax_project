import fs from "fs";
import xlsx from "xlsx";

function rollbackSample() {
  const filePath = "data/sample_input.xlsx";
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = xlsx.utils.sheet_to_json(sheet, { header: 1 });

  // Original file had 2 rows of data (plus 1 header row)
  const baseRows = rows.slice(0, 3);

  const newSheet = xlsx.utils.aoa_to_sheet(baseRows);
  workbook.Sheets[sheetName] = newSheet;
  xlsx.writeFile(workbook, filePath);
  
  console.log(`Rolled back file. Total rows: ${baseRows.length - 1}`);
}

try {
  rollbackSample();
} catch (e) {
  console.error(e);
}
