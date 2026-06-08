// Testa med en annan approach - använd buffer istället
import XLSX from 'xlsx';
import fs from 'fs';

const file = './data/HybridPlattforms/Sales-2025.xlsx';

console.log('🔍 Testar läsa fil som buffer\n');

try {
  const data = fs.readFileSync(file);
  console.log(`  ✓ Läste ${(data.length / 1024 / 1024).toFixed(2)} MB från disk`);
  
  console.log('  Parsar med XLSX.read...');
  const workbook = XLSX.read(data, { 
    type: 'buffer',
    cellDates: true,
    cellStyles: false,
    cellFormula: false,
    cellHTML: false
  });
  
  console.log('  ✓ Workbook parsad');
  console.log('  ✓ Sheets:', workbook.SheetNames);
  
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  console.log('  ✓ Worksheet type:', typeof worksheet);
  console.log('  ✓ Worksheet keys:', Object.keys(worksheet).slice(0, 10));
  
  if (worksheet['!ref']) {
    console.log('  ✓ Ref:', worksheet['!ref']);
    
    const range = XLSX.utils.decode_range(worksheet['!ref']);
    console.log(`  ✓ Range: ${range.e.r + 1} rader, ${range.e.c + 1} kolumner`);
    
    // Läs första 100 rader för test
    console.log('\n  Läser första 100 rader som test...');
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
      range: { s: { r: 0, c: 0 }, e: { r: 100, c: 50 } },
      raw: false,
      defval: ''
    });
    
    console.log(`  ✅ Läste ${jsonData.length} testrader!`);
    
    if (jsonData.length > 0) {
      console.log('\n  Första raden:');
      const keys = Object.keys(jsonData[0]);
      console.log('    Antal kolumner:', keys.length);
      console.log('    Kolumn 13:', keys[12]);
      console.log('    Kolumn 21:', keys[20]);
      console.log('    Kolumn 34:', keys[33]);
      
      console.log('\n  Värden från första dataraden:');
      console.log('    Kolumn 13:', jsonData[0][keys[12]]);
      console.log('    Kolumn 21:', jsonData[0][keys[20]]);
      console.log('    Kolumn 34:', jsonData[0][keys[33]]);
    }
  } else {
    console.log('  ❌ Ingen !ref property');
    console.log('  Properties:', Object.keys(worksheet));
  }
  
} catch (err) {
  console.error('  ❌ Fel:', err.message);
  console.error(err.stack);
}
