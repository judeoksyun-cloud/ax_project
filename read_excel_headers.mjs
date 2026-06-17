import xlsx from "xlsx";

try {
  const workbook = xlsx.readFile("data/budget_requests_stress_test_v2.updated.xlsx");
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
  if (data.length > 0) {
    console.log("Headers for sheet", sheetName, ":");
    console.log(data[0]);
  } else {
    console.log("Sheet is empty.");
  }
} catch (e) {
  console.error("Error:", e.message);
}
