import XLSX from 'xlsx';

const file = './data/HybridPlattforms/Sales-2025.xlsx';

console.log('📊 Testar att läsa HybridPlattforms/Sales-2025.xlsx\n');

try {
  console.log('Läser fil med optimerade inställningar...');
  const workbook = XLSX.readFile(file, { 
    cellStyles: false, 
    cellFormula: false, 
    cellHTML: false,
    sheetStubs: false
  });
  
  const sheetName = workbook.SheetNames[0];
  console.log('✓ Sheet name:', sheetName);
  
  const worksheet = workbook.Sheets[sheetName];
  const range = XLSX.utils.decode_range(worksheet['!ref']);
  
  console.log('✓ Range:', worksheet['!ref']);
  console.log('✓ Antal rader (från range):', range.e.r + 1);
  console.log('✓ Antal kolumner:', range.e.c + 1);
  
  // Läs endast första 5 rader för test
  console.log('\nLäser första 5 raderna...');
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { range: 0, header: 1, defval: '' });
  
  console.log('✓ Antal rader lästa:', jsonData.length);
  
  if (jsonData.length > 0) {
    console.log('\n=== HEADERS (rad 1) ===');
    const headers = jsonData[0];
    console.log('Kolumn 13:', headers[12]);
    console.log('Kolumn 21 (MfrName?):', headers[20]);
    console.log('Kolumn 34 (catID_Level_4?):', headers[33]);
    
    if (jsonData.length > 1) {
      console.log('\n=== DATA (rad 2) ===');
      const row = jsonData[1];
      console.log('Kolumn 13 (Under produktgrupp):', row[12]);
      console.log('Kolumn 21 (MfrName):', row[20]);
      console.log('Kolumn 34 (catID_Level_4):', row[33]);
    }
  }
  
  console.log('\n✅ Filen kan läsas korrekt!');
  console.log('Problemet är troligen att den är för stor för sheet_to_json med default settings.');
  
} catch (err) {
  console.error('❌ Fel:', err.message);
  console.error(err.stack);
}
