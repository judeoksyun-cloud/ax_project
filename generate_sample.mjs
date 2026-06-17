import fs from "fs";
import xlsx from "xlsx";

function generateSample() {
  const filePath = "data/sample_input.xlsx";
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = xlsx.utils.sheet_to_json(sheet, { header: 1 });

  // Reset to original 2 rows before appending 8
  const baseRows = rows.slice(0, 3); // row 0 is headers, row 1 and 2 are data
  const headers = baseRows[0];
  const baseRow = baseRows[1]; 
  
  const finalRows = [...baseRows];

  // Map correctly
  const idIdx = headers.indexOf("테스트ID");
  const nameIdx = headers.indexOf("업무명");
  const reqAmountIdx = headers.indexOf("신청금액");
  const y2024Idx = headers.indexOf("'24年");
  const typeIdx = headers.indexOf("신규업무");
  const ownerIdx = headers.indexOf("담당자");

  const suffixes = [
    " 추가 도입", " 클라우드 전환", " 디자인 개편", " 보안 강화", " 라이선스 갱신",
    " 신규 기획", " 마케팅 비용", " 시스템 고도화"
  ];
  const owners = ["김재무", "이운영", "박개발", "최기획", "정디자인", "강마케팅", "조영업", "윤인사"];

  for (let i = 1; i <= 8; i++) {
    const newRow = [...baseRow]; // copy from row 1
    
    if (idIdx !== -1) newRow[idIdx] = `NEW-SAMP-10${i}`;
    
    if (nameIdx !== -1 && newRow[nameIdx]) {
      newRow[nameIdx] = String(newRow[nameIdx]).replace(/ \d+.*$/, "") + suffixes[i - 1];
    }
    
    if (reqAmountIdx !== -1 && typeof newRow[reqAmountIdx] === "number") {
      newRow[reqAmountIdx] = Math.round(newRow[reqAmountIdx] * (0.8 + Math.random() * 0.5));
    }
    if (y2024Idx !== -1 && typeof newRow[y2024Idx] === "number") {
      newRow[y2024Idx] = Math.round(newRow[y2024Idx] * (0.8 + Math.random() * 0.5));
    }

    if (typeIdx !== -1) {
      newRow[typeIdx] = i % 3 === 0 ? "신규" : "기존";
    }

    if (ownerIdx !== -1) {
      newRow[ownerIdx] = owners[i - 1];
    }

    finalRows.push(newRow);
  }

  const newSheet = xlsx.utils.aoa_to_sheet(finalRows);
  workbook.Sheets[sheetName] = newSheet;
  xlsx.writeFile(workbook, filePath);
  
  console.log(`Successfully rewrote file. Total rows: ${finalRows.length - 1}`);
}

try {
  generateSample();
} catch (e) {
  console.error(e);
}
