import * as XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';

// Kolla i DigitalWorkplace
const dwDir = './data/DigitalWorkplace';
const dwFiles = fs.readdirSync(dwDir).filter(f => f.endsWith('.xlsx'));

console.log('🔍 Kollar kolumnnamn i DigitalWorkplace filer...\n');

if (dwFiles.length > 0) {
  const firstFile = path.join(dwDir, dwFiles[0]);
  console.log(`📁 ${dwFiles[0]}`);
  
  const data = fs.readFileSync(firstFile);
  const workbook = XLSX.read(data, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
  
  if (jsonData.length > 0) {
    const headers = Object.keys(jsonData[0]);
    console.log('\n📋 Alla kolumner:');
    headers.forEach((h, i) => console.log(`  ${i+1}. "${h}"`));
    
    // Sök efter kategori-relaterade kolumner
    console.log('\n🎯 Kategori-relaterade kolumner:');
    const categoryHeaders = headers.filter(h => 
      h.toLowerCase().includes('kategori') || 
      h.toLowerCase().includes('category') ||
      h.toLowerCase().includes('produkt')
    );
    categoryHeaders.forEach(h => console.log(`  ✓ "${h}"`));
    
    // Visa exempel på data
    if (categoryHeaders.length > 0) {
      console.log('\n📊 Exempel på data från första kategori-kolumnen:');
      const exampleCol = categoryHeaders[0];
      const uniqueValues = [...new Set(jsonData.map(row => row[exampleCol]).filter(Boolean))];
      uniqueValues.slice(0, 10).forEach(v => console.log(`  - ${v}`));
      if (uniqueValues.length > 10) {
        console.log(`  ... och ${uniqueValues.length - 10} unika värden till`);
      }
      console.log(`\n  Totalt: ${uniqueValues.length} unika värden`);
    }
  }
}

// Kolla i HybridPlattforms också
console.log('\n\n🔍 Kollar kolumnnamn i HybridPlattforms filer...\n');

const hpDir = './data/HybridPlattforms';
const hpFiles = fs.readdirSync(hpDir).filter(f => f.endsWith('.xlsx'));

if (hpFiles.length > 0) {
  const firstFile = path.join(hpDir, hpFiles[0]);
  console.log(`📁 ${hpFiles[0]}`);
  
  const data = fs.readFileSync(firstFile);
  const workbook = XLSX.read(data, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
  
  if (jsonData.length > 0) {
    const headers = Object.keys(jsonData[0]);
    
    // Sök efter kategori-relaterade kolumner
    console.log('\n🎯 Kategori-relaterade kolumner:');
    const categoryHeaders = headers.filter(h => 
      h.toLowerCase().includes('kategori') || 
      h.toLowerCase().includes('category') ||
      h.toLowerCase().includes('produkt')
    );
    categoryHeaders.forEach(h => console.log(`  ✓ "${h}"`));
  }
}
