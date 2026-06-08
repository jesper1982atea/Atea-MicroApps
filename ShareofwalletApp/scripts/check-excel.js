import XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '../data');

// Hitta första Excel-filen i någon av källmapparna
const sources = ['HybridPlattforms', 'DigitalWorkplace'];
let excelFile = null;
let sourceName = null;

for (const source of sources) {
  const sourceDir = path.join(dataDir, source);
  if (fs.existsSync(sourceDir)) {
    const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.xlsx'));
    if (files.length > 0) {
      excelFile = path.join(sourceDir, files[0]);
      sourceName = source;
      break;
    }
  }
}

if (!excelFile) {
  console.error('❌ Ingen Excel-fil hittades i datakällorna');
  process.exit(1);
}

console.log(`📊 Analyserar Excel-fil från ${sourceName}: ${path.basename(excelFile)}\n`);

const workbook = XLSX.readFile(excelFile);
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const jsonData = XLSX.utils.sheet_to_json(worksheet);

console.log(`Antal ark: ${workbook.SheetNames.length}`);
console.log(`Aktivt ark: ${sheetName}`);
console.log(`Antal rader: ${jsonData.length}\n`);

console.log('=== ALLA KOLUMNNAMN ===');
if (jsonData.length > 0) {
  const columns = Object.keys(jsonData[0]);
  columns.forEach((col, index) => {
    console.log(`${index + 1}. "${col}"`);
  });
}

console.log('\n=== EXEMPEL PÅ DATA (första 3 raderna) ===');
if (jsonData.length > 0) {
  jsonData.slice(0, 3).forEach((row, index) => {
    console.log(`\nRad ${index + 1}:`);
    console.log('  MfrName:', row.MfrName);
    console.log('  CatLevel_Id4:', row.catID_Level_4);
    console.log('  Under produktgrupp:', row['Under produktgrupp']);
    console.log('  Radbelopp SEK:', row['Radbelopp\n(SEK)'] || row['Radbelopp SEK']);
  });

  console.log('\n=== KONTROLL AV NYCKELKOLUMNER ===');
  console.log('✓ MfrName finns:', jsonData[0].hasOwnProperty('MfrName'));
  console.log('✓ CatLevel_Id4 finns:', jsonData[0].hasOwnProperty('catID_Level_4'));
  console.log('✓ Under produktgrupp finns:', jsonData[0].hasOwnProperty('Under produktgrupp'));
  console.log('✓ Radbelopp SEK finns:', jsonData[0].hasOwnProperty('Radbelopp SEK') || jsonData[0].hasOwnProperty('Radbelopp\n(SEK)'));

  console.log('\n=== UNIKA VÄRDEN ===');
  const uniqueMfr = [...new Set(jsonData.map(r => r.MfrName))].filter(Boolean);
  const uniqueCat = [...new Set(jsonData.map(r => r.catID_Level_4))].filter(Boolean);
  const uniqueProdGroup = [...new Set(jsonData.map(r => r['Under produktgrupp']))].filter(Boolean);
  console.log(`Antal unika tillverkare (MfrName): ${uniqueMfr.length}`);
  console.log(`Antal unika kategorier (catID_Level_4): ${uniqueCat.length}`);
  console.log(`Antal unika produktgrupper (Under produktgrupp): ${uniqueProdGroup.length}`);

  console.log('\n=== EXEMPEL PÅ TILLVERKARE (första 10) ===');
  uniqueMfr.slice(0, 10).forEach(mfr => console.log(`  - ${mfr}`));

  console.log('\n=== EXEMPEL PÅ KATEGORIER (första 10) ===');
  uniqueCat.slice(0, 10).forEach(cat => console.log(`  - ${cat}`));

  console.log('\n=== EXEMPEL PÅ PRODUKTGRUPPER (första 10) ===');
  uniqueProdGroup.slice(0, 10).forEach(pg => console.log(`  - ${pg}`));
} else {
  console.log('⚠️  Ingen data i filen (0 rader)');
}
