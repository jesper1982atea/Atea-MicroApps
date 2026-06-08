import XLSX from 'xlsx';
import fs from 'fs';

const file = './data/HybridPlattforms/Sales-2025.xlsx';

console.log('🔍 Debuggar HybridPlattforms/Sales-2025.xlsx\n');

// Testa olika metoder att läsa filen
console.log('Metod 1: Standard readFile');
try {
  const workbook = XLSX.readFile(file);
  console.log('  ✓ Workbook läst');
  console.log('  ✓ Sheets:', workbook.SheetNames);
  
  if (workbook.SheetNames.length > 0) {
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    console.log('  ✓ Worksheet:', sheetName);
    console.log('  ✓ Ref:', worksheet['!ref']);
    
    if (worksheet['!ref']) {
      const range = XLSX.utils.decode_range(worksheet['!ref']);
      console.log(`  ✓ Range: ${range.s.r} till ${range.e.r} (${range.e.r - range.s.r + 1} rader)`);
      console.log(`  ✓ Kolumner: ${range.s.c} till ${range.e.c} (${range.e.c - range.s.c + 1} kolumner)`);
    }
    
    console.log('\n  Testar sheet_to_json...');
    const jsonData = XLSX.utils.sheet_to_json(worksheet);
    console.log(`  ✓ Antal rader JSON: ${jsonData.length}`);
    
    if (jsonData.length > 0) {
      console.log('\n  Första raden:');
      console.log('    MfrName:', jsonData[0].MfrName);
      console.log('    Under produktgrupp:', jsonData[0]['Under produktgrupp']);
      console.log('    catID_Level_4:', jsonData[0].catID_Level_4);
    } else {
      console.log('  ⚠️  JSON-data är tom!');
      
      // Prova läsa cellerna direkt
      console.log('\n  Testar läsa celler direkt...');
      if (worksheet['A1']) console.log('    A1:', worksheet['A1'].v);
      if (worksheet['A2']) console.log('    A2:', worksheet['A2'].v);
      if (worksheet['M1']) console.log('    M1 (Under produktgrupp?):', worksheet['M1'].v);
      if (worksheet['M2']) console.log('    M2:', worksheet['M2'].v);
    }
  }
} catch (err) {
  console.error('  ❌ Fel:', err.message);
}

console.log('\n\nMetod 2: readFile med options');
try {
  const workbook = XLSX.readFile(file, { 
    cellDates: false,
    cellStyles: false 
  });
  console.log('  ✓ Workbook läst med options');
  
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Testa read med options
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
    raw: false,
    defval: null 
  });
  
  console.log(`  ✓ JSON med options: ${jsonData.length} rader`);
  
  if (jsonData.length > 0) {
    console.log('    Kolumner:', Object.keys(jsonData[0]).length);
  }
} catch (err) {
  console.error('  ❌ Fel:', err.message);
}

console.log('\n\nFil info:');
const stats = fs.statSync(file);
console.log(`  Filstorlek: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
console.log(`  Senast ändrad: ${stats.mtime}`);
