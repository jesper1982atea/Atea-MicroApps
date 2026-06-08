import XLSX from 'xlsx';

const file = './data/HybridPlattforms/Sales-2025.xlsx';

console.log('🔍 Testar läsning av HybridPlattforms/Sales-2025.xlsx\n');

try {
  console.log('Metod 1: readFile med cellDates');
  const wb1 = XLSX.readFile(file, { cellDates: true });
  console.log('  Sheets:', wb1.SheetNames);
  const ws1 = wb1.Sheets[wb1.SheetNames[0]];
  console.log('  Worksheet:', typeof ws1);
  console.log('  Ref:', ws1 ? ws1['!ref'] : 'undefined');
  
  if (ws1 && ws1['!ref']) {
    const range = XLSX.utils.decode_range(ws1['!ref']);
    console.log(`  Rader: ${range.e.r + 1}`);
    console.log(`  Kolumner: ${range.e.c + 1}`);
    
    // Testa läsa med olika options
    console.log('\n  Testar sheet_to_json...');
    const json1 = XLSX.utils.sheet_to_json(ws1);
    console.log(`  Resultat: ${json1.length} rader`);
    
    if (json1.length === 0) {
      console.log('\n  Försöker med header: 1...');
      const json2 = XLSX.utils.sheet_to_json(ws1, { header: 1 });
      console.log(`  Resultat: ${json2.length} rader`);
      
      if (json2.length > 0) {
        console.log('\n  Första raden (headers):');
        console.log('  ', json2[0].slice(0, 15));
        
        if (json2.length > 1) {
          console.log('\n  Andra raden (data):');
          console.log('  ', json2[1].slice(0, 15));
        }
      }
    } else {
      console.log('\n  Första raden:');
      const keys = Object.keys(json1[0]);
      console.log('  Kolumner:', keys.slice(0, 10));
      console.log('\n  Data:');
      keys.slice(0, 5).forEach(k => {
        console.log(`    ${k}: ${json1[0][k]}`);
      });
    }
  }
  
} catch (err) {
  console.error('❌ Fel:', err.message);
}

console.log('\n---\n');

try {
  console.log('Metod 2: readFile utan options');
  const wb2 = XLSX.readFile(file);
  const ws2 = wb2.Sheets[wb2.SheetNames[0]];
  
  if (ws2 && ws2['!ref']) {
    console.log('  Ref:', ws2['!ref']);
    const json = XLSX.utils.sheet_to_json(ws2, { defval: null });
    console.log(`  Rader: ${json.length}`);
    
    if (json.length > 0) {
      console.log('  ✅ Data kan läsas!');
      console.log('  Kolumner:', Object.keys(json[0]).length);
    }
  } else {
    console.log('  ❌ Inget worksheet eller ref');
  }
  
} catch (err) {
  console.error('❌ Fel:', err.message);
}
