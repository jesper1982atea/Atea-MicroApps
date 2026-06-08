import * as XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';

// Kolla första filen
const firstFile = './data/DigitalWorkplace/Sales-2024-Apr.xlsx';

console.log('🔍 Analyserar S:a-rader i Excel-filen\n');
console.log(`📁 ${firstFile}\n`);

const data = fs.readFileSync(firstFile);
const workbook = XLSX.read(data, { type: 'buffer' });
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];
const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

console.log(`Total antal rader: ${jsonData.length.toLocaleString('sv-SE')}\n`);

// Hitta rader där något fält är "S:a"
const saRows = jsonData.filter(row => 
  Object.values(row).some(val => val === 'S:a')
);

console.log(`Rader med "S:a": ${saRows.length}\n`);

if (saRows.length > 0) {
  console.log('📊 Exempel på första S:a-raden:\n');
  const firstSaRow = saRows[0];
  Object.entries(firstSaRow).forEach(([key, val]) => {
    if (val === 'S:a' || val) {
      console.log(`  ${key}: ${val}`);
    }
  });
  
  // Kolla om det är summeringsrader
  console.log('\n💡 Analys:');
  if (firstSaRow.MfrName === 'S:a') {
    console.log('  ✓ Detta är summeringsrader (totaler)');
    console.log('  ✓ Ska filtreras bort från importen');
  }
  
  // Visa hur många vanliga rader som finns
  const normalRows = jsonData.filter(row => row.MfrName !== 'S:a');
  console.log(`\n📈 Normala datarader: ${normalRows.length.toLocaleString('sv-SE')}`);
  console.log(`📉 S:a summeringsrader: ${saRows.length.toLocaleString('sv-SE')}`);
}
