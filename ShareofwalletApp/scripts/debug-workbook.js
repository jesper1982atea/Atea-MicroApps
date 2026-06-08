import * as XLSX from 'xlsx';
import { readFileSync } from 'fs';

const filePath = '/Users/jesper.andersson/devprojects/node/ShareofwalletApp/data/HybridPlattforms/Sales-2025.xlsx';

try {
  const data = readFileSync(filePath);
  const workbook = XLSX.read(data, { type: 'buffer' });
  
  console.log('Workbook properties:');
  console.log('  SheetNames:', workbook.SheetNames);
  console.log('  Sheets keys:', Object.keys(workbook.Sheets));
  console.log('  Sheets:', workbook.Sheets);
  
  const sheetName = workbook.SheetNames[0];
  console.log(`\nAccessing worksheet['${sheetName}']:`);
  const ws = workbook.Sheets[sheetName];
  console.log('  Result:', ws);
  console.log('  Type:', typeof ws);
  console.log('  Is null?', ws === null);
  console.log('  Is undefined?', ws === undefined);
  
} catch (err) {
  console.error('Fel:', err.message);
}
