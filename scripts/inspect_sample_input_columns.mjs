import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const inputPath = "data/sample_input.xlsx";
const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);

const summary = await workbook.inspect({
  kind: "workbook,sheet,table,region",
  tableMaxRows: 12,
  tableMaxCols: 30,
  tableMaxCellChars: 80,
  maxChars: 12000,
});

console.log(summary.ndjson);
