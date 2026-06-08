import * as XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '../data');
const publicDir = path.join(__dirname, '../public/data');
const checksumFile = path.join(publicDir, '.checksum');

// Datakällor
const dataSources = ['DigitalWorkplace', 'HybridPlattforms', 'AppleCrt'];

// Skapa public/data mappar om de inte finns
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

dataSources.forEach(source => {
  const sourceDir = path.join(publicDir, source);
  if (!fs.existsSync(sourceDir)) {
    fs.mkdirSync(sourceDir, { recursive: true });
  }
});

// Beräkna checksum för Excel-filer i en källa
const calculateChecksum = (files, sourceDir) => {
  const hash = crypto.createHash('md5');
  files.sort().forEach(file => {
    const filePath = path.join(sourceDir, file);
    const stats = fs.statSync(filePath);
    hash.update(`${file}-${stats.mtime.getTime()}-${stats.size}`);
  });
  return hash.digest('hex');
};

// Funktion för att konvertera en datakälla
const convertDataSource = (sourceName) => {
  const sourceDataDir = path.join(dataDir, sourceName);
  const sourcePublicDir = path.join(publicDir, sourceName);
  const sourceChecksumFile = path.join(sourcePublicDir, '.checksum');
  
  // Kontrollera om källmapp finns
  if (!fs.existsSync(sourceDataDir)) {
    console.log(`⚠️  Mapp ${sourceName} finns inte i data/`);
    return null;
  }
  
  // Läs alla Excel-filer i källans mapp
  const excelFiles = fs.readdirSync(sourceDataDir).filter(file => 
    file.endsWith('.xlsx') || file.endsWith('.xls')
  );
  
  if (excelFiles.length === 0) {
    console.log(`⚠️  Inga Excel-filer hittades i data/${sourceName}`);
    return null;
  }
  
  // Kontrollera checksum
  const currentChecksum = calculateChecksum(excelFiles, sourceDataDir);
  let previousChecksum = '';
  if (fs.existsSync(sourceChecksumFile)) {
    previousChecksum = fs.readFileSync(sourceChecksumFile, 'utf8');
  }
  
  if (currentChecksum === previousChecksum) {
    console.log(`✅ ${sourceName}: Data är redan konverterad (inga ändringar)`);
    return null;
  }
  
  return { excelFiles, sourceDataDir, sourcePublicDir, sourceChecksumFile, currentChecksum };
};

// Konvertera varje datakälla
const sourcesToConvert = dataSources
  .map(source => ({ name: source, info: convertDataSource(source) }))
  .filter(s => s.info !== null);

if (sourcesToConvert.length === 0) {
  console.log('✅ Alla datakällor är redan konverterade');
  process.exit(0);
}

console.log(`📊 Konverterar ${sourcesToConvert.length} datakällor...`);

sourcesToConvert.forEach(({ name, info }) => {
  console.log(`\n🔄 Konverterar ${name}...`);
  const { excelFiles, sourceDataDir, sourcePublicDir, sourceChecksumFile, currentChecksum } = info;
  
  const allData = {};

  excelFiles.forEach(file => {
    console.log(`   Läser ${file}...`);
    
    const filePath = path.join(sourceDataDir, file);
    
    try {
      // Läs fil som buffer först för ny XLSX version
      const data = fs.readFileSync(filePath);
      const workbook = XLSX.read(data, { type: 'buffer' });
      
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Kontrollera att worksheet finns
      if (!worksheet) {
        console.log(`   ⚠️  Kunde inte läsa worksheet från ${file} - filen kan vara korrupt`);
        return;
      }
      
      let jsonData;
      let cleanedData;
      let normalizedData;
      
      // Hantera AppleCrt-filer annorlunda
      if (name === 'AppleCrt') {
        // AppleCrt har header på rad 12 (index 12)
        const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
        
        // Rad 12 är header-raden (fast index i array)
        const headerRowIndex = 12;
        
        if (rawData.length <= headerRowIndex) {
          console.log(`   ⚠️  För få rader i ${file}`);
          return;
        }
        
        const headers = rawData[headerRowIndex];
        const dataRows = rawData.slice(headerRowIndex + 1);
        
        // Konvertera till objekt med headers
        jsonData = dataRows
          .filter(row => row.some(cell => cell !== '')) // Skippa tomma rader
          .map(row => {
            const obj = {};
            headers.forEach((header, i) => {
              if (header) { // Skippa tomma headers
                obj[header] = row[i];
              }
            });
            return obj;
          });
        
        cleanedData = jsonData; // Ingen S:a-filtrering för CRT
        
        // Normalisera CRT-data
        normalizedData = cleanedData.map(row => ({
          Program: row.Program,
          Quantity: parseFloat(row.Quantity) || 0,
          TotalPrice: parseFloat(row['Total Price (LC)']) || 0,
          ProductClass: row['Product Class'],
          ProductCategory: row['Product Category'],
          ProductDescription: row['Product Description'],
          CustomerName: row['Customer Name'],
          InvoiceDate: row['Invoice Date'],
          Period: row.Period,
          Quarter: row.Quarter,
          Year: row.Year
        }));
        
        console.log(`   ✓ ${normalizedData.length.toLocaleString('sv-SE')} rader (CRT format)`);
        
      } else {
        // Standard Sales-filer (DigitalWorkplace, HybridPlattforms)
        jsonData = XLSX.utils.sheet_to_json(worksheet);
        
        if (jsonData.length === 0) {
          console.log(`   ⚠️  Ingen data i ${file} - hoppar över`);
          return;
        }
        
        // Filtrera bort summeringsrader (S:a)
        cleanedData = jsonData.filter(row => row.MfrName !== 'S:a');
        
        if (cleanedData.length === 0) {
          console.log(`   ⚠️  Ingen data efter filtrering av S:a-rader i ${file}`);
          return;
        }
        
        console.log(`   ✓ Filtrerade bort ${jsonData.length - cleanedData.length} S:a-rader`);
        
        // Normalisera kolumnnamn och extrahera relevanta fält
        normalizedData = cleanedData.map(row => ({
          MfrName: row.MfrName,
          CatLevel_Id4: row.catID_Level_4,
          UnderProduktgrupp: row['Under produktgrupp'],
          ProduktKategori: row['Produkt kategori'],
          RadbeloppSEK: parseFloat(row['Radbelopp\n(SEK)'] || row['Radbelopp SEK'] || 0),
          TBSEK: parseFloat(row['TB\n(SEK)'] || row['TB SEK'] || 0),
          Antal: parseFloat(row.Antal || 1),
          CustomerName: row.CustomerName,
          Artikelnr: row.Artikelnr,
          Artikelbenämning: row.Artikelbenämning,
          Orderdatum: row.Orderdatum
        }));
      }
    
      // Extrahera år och månad från filnamnet
      let match;
      let year;
      if (name === 'AppleCrt') {
        // Format: Apple-crt-2024.xlsx eller Apple-crt-20025.xlsx (typo för 2025)
        const rawMatch = file.match(/Apple-crt-(\d{4,5})\.xlsx/i);
        if (rawMatch) {
          let yearStr = rawMatch[1];
          // Om det är 5 siffror, ta de 4 sista (20025 -> 2025)
          if (yearStr.length === 5 && yearStr.startsWith('200')) {
            year = '2' + yearStr.slice(-3); // 20025 -> 2025
          } else {
            year = yearStr;
          }
          match = [rawMatch[0], year];
        }
      } else {
        // Format: Sales-2026.xlsx, Sales-2025-Jan.xlsx
        match = file.match(/Sales-(\d{4})(?:-(\w+))?\.xlsx/i);
        if (match) {
          year = match[1];
        }
      }
      
      if (match) {
        const month = match[2] || 'Full';
        
        if (!allData[year]) {
          allData[year] = {};
        }
        
        allData[year][month] = normalizedData;
        
        console.log(`   ✓ ${normalizedData.length.toLocaleString('sv-SE')} rader → ${year}-${month}`);
      } else {
        console.log(`   ⚠️  Kunde inte tolka filnamn: ${file}`);
      }
    } catch (err) {
      console.log(`   ❌ Fel vid läsning av ${file}: ${err.message}`);
    }
  });

  // Spara varje år som separat JSON-fil för bättre prestanda
  const years = Object.keys(allData).sort();
  const yearMetadata = {};

  years.forEach(year => {
    const yearOutputPath = path.join(sourcePublicDir, `sales-${year}.json`);
    const yearData = allData[year];
    
    // Spara årsfil
    fs.writeFileSync(yearOutputPath, JSON.stringify(yearData));
    
    // Samla metadata om året
    yearMetadata[year] = {
      months: Object.keys(yearData),
      totalRows: Object.values(yearData).reduce((sum, monthData) => sum + monthData.length, 0),
      file: `sales-${year}.json`
    };
    
    console.log(`   ✓ Sparad ${year}: ${yearMetadata[year].totalRows.toLocaleString('sv-SE')} rader → ${yearMetadata[year].file}`);
  });

  // Spara metadata-fil för denna källa
  const metadataPath = path.join(sourcePublicDir, 'metadata.json');
  fs.writeFileSync(metadataPath, JSON.stringify(yearMetadata, null, 2));

  // Spara checksum
  fs.writeFileSync(sourceChecksumFile, currentChecksum);

  console.log(`✅ ${name} konverterad och sparad!`);
  console.log(`📁 Metadata: ${metadataPath}`);
  console.log(`📅 Tillgängliga år och månader:`);
  Object.keys(yearMetadata).forEach(year => {
    const months = yearMetadata[year].months;
    console.log(`   ${year}: ${months.join(', ')} (${yearMetadata[year].totalRows.toLocaleString('sv-SE')} rader)`);
  });
});

console.log(`\n✅ Alla datakällor konverterade!`);

