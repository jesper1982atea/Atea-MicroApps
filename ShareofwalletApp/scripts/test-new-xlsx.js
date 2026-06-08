import * as XLSX from 'xlsx';
import { readFileSync } from 'fs';

const filePath = '/Users/jesper.andersson/devprojects/node/ShareofwalletApp/data/HybridPlattforms/Sales-2025.xlsx';

console.log('🔍 Testar med nya XLSX 0.20.3\n');

try {
  // Läs fil som buffer
  const data = readFileSync(filePath);
  console.log(`✓ Läste ${(data.length / 1024 / 1024).toFixed(2)} MB`);
  
  // Parse med XLSX.read
  const workbook = XLSX.read(data, { type: 'buffer' });
  console.log('✓ Workbook parsed');
  console.log('  Sheets:', workbook.SheetNames);
  
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  console.log('  Worksheet type:', typeof worksheet);
  
  if (worksheet && worksheet['!ref']) {
    console.log('  ✅ Ref:', worksheet['!ref']);
    
    const range = XLSX.utils.decode_range(worksheet['!ref']);
    console.log(`  ✅ Rader: ${range.e.r + 1}`);
    console.log(`  ✅ Kolumner: ${range.e.c + 1}`);
    
    // Läs data
    console.log('\n  Läser JSON...');
    const jsonData = XLSX.utils.sheet_to_json(worksheet);
    console.log(`  ✅ JSON: ${jsonData.length} rader`);
    
    if (jsonData.length > 0) {
      console.log('\n  Första raden:');
      const keys = Object.keys(jsonData[0]);
      console.log('    Antal kolumner:', keys.length);
      console.log('    Headers (10 första):', keys.slice(0, 10));
      
      // Hitta Under produktgrupp
      const prodGroupIdx = keys.findIndex(k => k.includes('Under produktgrupp') || k.includes('produktgrupp'));
      const mfrIdx = keys.findIndex(k => k === 'MfrName');
      
      console.log('\n    Hitta kolumner:');
      console.log('      MfrName index:', mfrIdx, '→', keys[mfrIdx]);
      console.log('      Produktgrupp index:', prodGroupIdx, '→', keys[prodGroupIdx]);
      
      if (prodGroupIdx >= 0) {
        const prodGroupCol = keys[prodGroupIdx];
        console.log('\n    ✅ Under produktgrupp finns!');
        console.log('    Värde rad 1:', jsonData[0][prodGroupCol]);
        console.log('    Värde rad 2:', jsonData[1] ? jsonData[1][prodGroupCol] : 'N/A');
        
        // Räkna unika produktgrupper
        const groups = [...new Set(jsonData.map(r => r[prodGroupCol]))].filter(Boolean);
        console.log(`\n  📊 Unika produktgrupper: ${groups.length}`);
        console.log('  Exempel (10 första):');
        groups.slice(0, 10).forEach(g => console.log(`    - ${g}`));
      }
    }
  } else {
    console.log('  ❌ Worksheet har ingen !ref');
  }
  
} catch (err) {
  console.error('❌ Fel:', err.message);
  console.error(err.stack);
}
