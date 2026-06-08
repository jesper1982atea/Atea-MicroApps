import XLSX from 'xlsx';

const file = './data/HybridPlattforms/Sales-2025.xlsx';

console.log('🔍 Testar nya inställningar för HybridPlattforms\n');

try {
  console.log('Läser med optimerade settings...');
  const workbook = XLSX.readFile(file, {
    cellDates: true,
    cellStyles: false,
    cellFormula: false,
    cellHTML: false,
    sheetStubs: false,
    bookDeps: false,
    bookSheets: false,
    bookProps: false
  });
  
  console.log('  ✓ Workbook läst');
  
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  console.log('  ✓ Sheet:', sheetName);
  console.log('  ✓ Ref:', worksheet['!ref']);
  
  if (worksheet['!ref']) {
    const range = XLSX.utils.decode_range(worksheet['!ref']);
    console.log(`  ✓ Totalt ${range.e.r + 1} rader i filen`);
    
    console.log('\n  Läser JSON-data...');
    const jsonData = XLSX.utils.sheet_to_json(worksheet, {
      raw: false,
      defval: ''
    });
    
    console.log(`  ✅ Läste ${jsonData.length} rader!`);
    
    if (jsonData.length > 0) {
      console.log('\n  Första raden:');
      const firstRow = jsonData[0];
      console.log('    MfrName:', firstRow.MfrName);
      console.log('    Under produktgrupp:', firstRow['Under produktgrupp']);
      console.log('    catID_Level_4:', firstRow.catID_Level_4);
      console.log('    Radbelopp (SEK):', firstRow['Radbelopp\n(SEK)']);
      
      console.log('\n  Unika produktgrupper (första 10):');
      const groups = [...new Set(jsonData.map(r => r['Under produktgrupp']))].filter(Boolean);
      console.log(`    Totalt: ${groups.length} unika`);
      groups.slice(0, 10).forEach(g => console.log(`      - ${g}`));
    }
  } else {
    console.log('  ⚠️  Ingen !ref hittades');
  }
  
} catch (err) {
  console.error('  ❌ Fel:', err.message);
  console.error(err.stack);
}
