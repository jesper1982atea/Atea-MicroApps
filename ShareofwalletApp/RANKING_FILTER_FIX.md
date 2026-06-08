# ✅ Ranking-vyer följer nu filter

## Problem
När man valde ranking-vyer (Tillverkare, Lönsamhet, Produktgrupper) så ignorerades filtren och visade all data istället för den filtrerade datan.

## Orsak
Ranking-komponenterna fick `getCurrentYearData()` som är all ofiltrerad data. Varje komponent försökte filtrera på egen hand men hade bara tillgång till `selectedCategories`, inte övriga filter.

## Lösning

### 1. Ny filtreringsfunktion i App.jsx
Skapade `getFilteredDataForRanking()` som tillåter visa all data om inga filter är valda (till skillnad från `getFilteredData()` som kräver kategorier):

```javascript
const getFilteredDataForRanking = () => {
  const yearData = getCurrentYearData();
  let filtered = yearData;
  
  // Filtrera på valda kategorier om några är valda
  if (selectedCategories.length > 0) {
    filtered = filtered.filter(row => selectedCategories.includes(row.CatLevel_Id4));
  }
  
  // Filtrera på valda tillverkare om några är valda
  if (selectedManufacturers.length > 0) {
    filtered = filtered.filter(row => selectedManufacturers.includes(row.MfrName));
  }
  
  // Filtrera på valda produktgrupper om några är valda
  if (selectedProductGroups.length > 0) {
    filtered = filtered.filter(row => selectedProductGroups.includes(row.UnderProduktgrupp));
  }
  
  // Filtrera på valda produktkategorier om några är valda
  if (selectedProductCategories.length > 0) {
    filtered = filtered.filter(row => selectedProductCategories.includes(row.ProduktKategori));
  }
  
  return filtered;
};
```

### 2. Uppdaterade ranking-komponent anrop

**FÖRE:**
```javascript
<ManufacturerRanking 
  data={getCurrentYearData()}
  selectedCategories={selectedCategories}
/>
```

**EFTER:**
```javascript
<ManufacturerRanking 
  data={getFilteredDataForRanking()}
/>
```

### 3. Tog bort intern filtrering från komponenter

**ManufacturerRanking.jsx:**
- Tog bort `selectedCategories` prop
- Tog bort intern `if (selectedCategories.length > 0)` filtrering
- Data är redan filtrerad när den kommer in

**ProfitabilityRanking.jsx:**
- Samma ändringar som ManufacturerRanking

**ProductGroupRanking.jsx:**
- Behövde ingen ändring (hade redan ingen intern filtrering)

## Resultat

Nu respekterar alla ranking-vyer ALLA filter:
- ✅ **Kategorier** (CatLevel_Id4)
- ✅ **Tillverkare** (MfrName)
- ✅ **Produktgrupper** (UnderProduktgrupp)
- ✅ **Produktkategorier** (ProduktKategori)

## Exempel
1. Välj produktgrupp "Networking"
2. Gå till "📊 Tillverkare" ranking
3. Ser nu bara tillverkare som säljer Networking-produkter
4. Lägg till tillverkare-filter "Cisco"
5. Ranking uppdateras direkt

## Filer ändrade
- `src/App.jsx`: Lade till `getFilteredDataForRanking()`, uppdaterade tre ranking-anrop
- `src/ManufacturerRanking.jsx`: Tog bort `selectedCategories` prop och intern filtrering
- `src/ProfitabilityRanking.jsx`: Tog bort `selectedCategories` prop och intern filtrering

## Datum: 2026-01-14
Status: ✅ IMPLEMENTERAT
