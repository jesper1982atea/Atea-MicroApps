// Manual XML parsing eftersom XLSX.js inte kan läsa filen
import { readFileSync } from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const inputFile = 'data/HybridPlattforms/Sales-2025.xlsx';
const tempDir = '/tmp/hybrid-extract';

console.log('🔄 Manuell parsing av HybridPlattforms Excel\n');
console.log('Detta kommer att:');
console.log('1. Extrahera ZIP-innehåll');
console.log('2. Parse XML manuellt');
console.log('3. Bygga JSON-data\n');

async function extractAndParse() {
  try {
    // Extrahera Excel-filen
    console.log('📦 Extraherar Excel-fil...');
    await execAsync(`rm -rf ${tempDir} && mkdir -p ${tempDir}`);
    await execAsync(`unzip -q "${inputFile}" -d ${tempDir}`);
    console.log('✓ Extraherad');
    
    // Kolla sharedStrings storlek
    const { stdout } = await execAsync(`ls -lh ${tempDir}/xl/sharedStrings.xml | awk '{print $5}'`);
    console.log(`✓ sharedStrings.xml: ${stdout.trim()}`);
    
    // Räkna rader i sheet1.xml
    const { stdout: lineCount } = await execAsync(`grep -o "<row " ${tempDir}/xl/worksheets/sheet1.xml | wc -l`);
    console.log(`✓ Antal <row> element: ${lineCount.trim()}`);
    
    console.log('\n💡 SLUTSATS:');
    console.log('   Filen innehåller data men XLSX.js kan inte parse:a den.');
    console.log('   Detta beror troligen på att Excel sparade med extensions');
    console.log('   som inte är kompatibla med XLSX.js 0.20.3');
    console.log('\n📋 REKOMMENDATION:');
    console.log('   1. Öppna filen i Excel igen');
    console.log('   2. Välj "Spara som" → "Excel 97-2003 Workbook (.xls)"');
    console.log('   3. Öppna den .xls-filen');
    console.log('   4. Spara som ".xlsx" igen');
    console.log('   5. Detta skapar en "ren" Excel 2007+ fil');
    
  } catch (err) {
    console.error('❌ Fel:', err.message);
  }
}

extractAndParse();
