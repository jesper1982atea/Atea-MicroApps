import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const inputFile = path.join(__dirname, '../data/HybridPlattforms.broken/Sales-2025.xlsx');
const outputDir = path.join(__dirname, '../data/HybridPlattforms');

console.log('🔄 Konverterar HybridPlattforms/Sales-2025.xlsx med ExcelJS\n');

async function convertFile() {
  try {
    const workbook = new ExcelJS.Workbook();
    
    console.log('📖 Läser Excel-fil...');
    await workbook.xlsx.readFile(inputFile);
    
    console.log('✓ Fil läst!');
    console.log('✓ Antal worksheets:', workbook.worksheets.length);
    
    const worksheet = workbook.worksheets[0];
    console.log('✓ Worksheet:', worksheet.name);
    console.log('✓ Antal rader:', worksheet.rowCount);
    console.log('✓ Antal kolumner:', worksheet.columnCount);
    
    // Läs headers från första raden
    const headerRow = worksheet.getRow(1);
    const headers = [];
    headerRow.eachCell((cell, colNumber) => {
      headers[colNumber - 1] = cell.value;
    });
    
    console.log('\n📋 Headers (första 15):');
    headers.slice(0, 15).forEach((h, i) => console.log(`  ${i + 1}. ${h}`));
    
    // Hitta viktiga kolumner
    const colMfrName = headers.indexOf('MfrName') + 1;
    const colCatLevel = headers.indexOf('catID_Level_4') + 1;
    const colUnderProd = headers.indexOf('Under produktgrupp') + 1;
    const colRadbelopp = headers.findIndex(h => h && h.toString().includes('Radbelopp')) + 1;
    const colTB = headers.findIndex(h => h && h.toString().includes('TB')) + 1;
    const colAntal = headers.indexOf('Antal') + 1;
    
    console.log('\n🔍 Kolumn-index:');
    console.log('  MfrName:', colMfrName);
    console.log('  catID_Level_4:', colCatLevel);
    console.log('  Under produktgrupp:', colUnderProd);
    console.log('  Radbelopp (SEK):', colRadbelopp);
    console.log('  TB (SEK):', colTB);
    console.log('  Antal:', colAntal);
    
    if (!colUnderProd) {
      console.log('\n⚠️  "Under produktgrupp" hittades inte i headers!');
      console.log('   Alla headers:');
      headers.forEach((h, i) => console.log(`    ${i + 1}. "${h}"`));
      return;
    }
    
    console.log('\n✅ Alla nödvändiga kolumner hittade!');
    console.log('   HybridPlattforms-filen kan läsas med ExcelJS');
    console.log('   Den innehåller "Under produktgrupp"-data');
    
    // Läs lite testdata
    console.log('\n📊 Testdata (rad 2-4):');
    for (let rowNum = 2; rowNum <= 4; rowNum++) {
      const row = worksheet.getRow(rowNum);
      console.log(`\n  Rad ${rowNum}:`);
      console.log(`    MfrName: ${row.getCell(colMfrName).value}`);
      console.log(`    Under produktgrupp: ${row.getCell(colUnderProd).value}`);
      console.log(`    Radbelopp: ${row.getCell(colRadbelopp).value}`);
    }
    
    console.log('\n✅ ExcelJS kan läsa filen korrekt!');
    console.log('💡 Vi kan uppdatera convert-excel.js att använda ExcelJS för HybridPlattforms');
    
  } catch (err) {
    console.error('❌ Fel:', err.message);
    console.error(err.stack);
  }
}

convertFile();
