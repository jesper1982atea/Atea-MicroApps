# ✅ Strategisk Analys - Hierarkisk Struktur

## Uppdateringar

### Ny datastruktur: Produktgrupp → Kategori → Artiklar

**Före:**
```
Tillverkare
├── Kategori 1
│   ├── Produkt 1
│   ├── Produkt 2
│   └── ...
├── Kategori 2
└── ...
```

**Efter:**
```
Tillverkare
├── Produktgrupp 1 (UnderProduktgrupp)
│   ├── Kategori 1.1 (CatLevel_Id4)
│   │   ├── Artikel 1
│   │   ├── Artikel 2
│   │   └── ...
│   ├── Kategori 1.2
│   └── ...
├── Produktgrupp 2
└── ...
```

## State-ändringar

### Nya state-variabler
```javascript
const [expandedGroups, setExpandedGroups] = useState({});       // För produktgrupper
const [expandedCategories, setExpandedCategories] = useState({}); // För kategorier  
const [expandedProducts, setExpandedProducts] = useState({});   // För artiklar
```

**Key-format:**
- Produktgrupper: `${manufacturer}_${productGroup}`
- Kategorier: `${manufacturer}_${productGroup}_${category}`
- Produkter: `${manufacturer}_${productGroup}_${category}` (samma som kategorier)

## Nya toggle-funktioner

### toggleProductGroup
```javascript
const toggleProductGroup = (manufacturer, productGroup) => {
  const key = `${manufacturer}_${productGroup}`;
  setExpandedGroups(prev => ({
    ...prev,
    [key]: !prev[key]
  }));
};
```

### toggleCategory (för framtida användning)
```javascript
const toggleCategory = (manufacturer, productGroup, category) => {
  const key = `${manufacturer}_${productGroup}_${category}`;
  setExpandedCategories(prev => ({
    ...prev,
    [key]: !prev[key]
  }));
};
```

### toggleProductList (uppdaterad)
```javascript
const toggleProductList = (manufacturer, productGroup, category) => {
  const key = `${manufacturer}_${productGroup}_${category}`;
  setExpandedProducts(prev => ({
    ...prev,
    [key]: !prev[key]
  }));
};
```

## Beräkningslogik

### 1. Gruppera per produktgrupp först
```javascript
const currentProductGroups = {};
currentMfrData.forEach(row => {
  const group = row.UnderProduktgrupp || 'Okänd produktgrupp';
  if (!currentProductGroups[group]) {
    currentProductGroups[group] = { omsattning: 0, antal: 0, categories: {} };
  }
  currentProductGroups[group].omsattning += parseFloat(row.RadbeloppSEK) || 0;
  currentProductGroups[group].antal += parseFloat(row.Antal) || 0;
  
  // Lägg till kategori under produktgrupp
  const cat = row.CatLevel_Id4 || 'Okänd kategori';
  if (!currentProductGroups[group].categories[cat]) {
    currentProductGroups[group].categories[cat] = { omsattning: 0, antal: 0 };
  }
  currentProductGroups[group].categories[cat].omsattning += parseFloat(row.RadbeloppSEK) || 0;
  currentProductGroups[group].categories[cat].antal += parseFloat(row.Antal) || 0;
});
```

### 2. Beräkna produktgrupp-jämförelser
```javascript
const productGroupComparison = Array.from(allProductGroups).map(group => {
  const current = currentProductGroups[group] || { omsattning: 0, antal: 0, categories: {} };
  const previous = previousProductGroups[group] || { omsattning: 0, antal: 0, categories: {} };
  
  // Beräkna förändring på produktgruppsnivå
  const groupOmsChange = current.omsattning - previous.omsattning;
  const groupOmsChangePercent = previous.omsattning > 0 
    ? ((groupOmsChange / previous.omsattning) * 100) 
    : (current.omsattning > 0 ? 100 : 0);
  
  // Jämför kategorier inom denna produktgrupp
  const categoryComparison = ...;
  
  return {
    productGroup: group,
    current,
    previous,
    omsattningChange: groupOmsChange,
    omsattningChangePercent: groupOmsChangePercent,
    antalChange: groupAntalChange,
    antalChangePercent: groupAntalChangePercent,
    categories: categoryComparison
  };
});
```

### 3. Filtrering för artiklar
```javascript
const currentCategoryProducts = currentMfrData
  .filter(row => 
    (row.UnderProduktgrupp || 'Okänd produktgrupp') === group &&
    (row.CatLevel_Id4 || 'Okänd kategori') === cat
  )
  .reduce((acc, row) => {
    const key = `${row.Artikelnr}_${row.Artikelbenämning}`;
    // Aggregera...
  }, {});
```

## UI-struktur

### Hierarkisk tabell
```jsx
<tbody>
  {mfr.productGroups.map((group) => (
    <React.Fragment key={group.productGroup}>
      {/* Produktgrupp rad */}
      <tr className="product-group-row">
        <td onClick={() => toggleProductGroup(...)}>
          <span className="expand-icon">{isGroupExpanded ? '▼' : '▶'}</span>
          <strong>{group.productGroup}</strong>
          <span className="category-count">({group.categories.length} kategorier)</span>
        </td>
        <td><strong>{group.current.omsattning}</strong></td>
        <td><strong>{group.omsattningChangePercent}%</strong></td>
        ...
      </tr>
      
      {/* Kategorier under produktgrupp */}
      {isGroupExpanded && group.categories.map((cat) => (
        <React.Fragment key={cat.category}>
          <tr className="category-row">
            <td className="indent-1" onClick={() => toggleProductList(...)}>
              <span className="expand-icon">{isProductExpanded ? '▼' : '▶'}</span>
              {cat.category}
              <span className="product-count">({cat.products.length} produkter)</span>
            </td>
            <td>{cat.current.omsattning}</td>
            <td>{cat.omsattningChangePercent}%</td>
            ...
          </tr>
          
          {/* Artiklar under kategori */}
          {isProductExpanded && (
            <tr className="product-details-row">
              <td colSpan="5">
                <table className="product-table">
                  {cat.products.slice(0, 50).map(product => (
                    <tr>{...}</tr>
                  ))}
                </table>
              </td>
            </tr>
          )}
        </React.Fragment>
      ))}
    </React.Fragment>
  ))}
</tbody>
```

## CSS-styling

### Produktgrupp-rader
```css
.product-group-row {
  background-color: #f5f5f5;
  font-weight: bold;
}

.product-group-row:hover {
  background-color: #e8e8e8;
}
```

### Kategori-rader
```css
.category-row {
  background-color: #fafafa;
}

.category-row:hover {
  background-color: #f0f0f0;
}

.indent-1 {
  padding-left: 40px !important;
}
```

### Övriga
```css
.category-count {
  font-size: 0.85em;
  color: #666;
  margin-left: 8px;
  font-weight: normal;
}

.products-limited-notice {
  text-align: center;
  padding: 10px;
  background-color: #fff3cd;
  border-radius: 4px;
  margin-top: 10px;
  color: #856404;
  font-size: 0.9em;
}
```

## Excel-export uppdateringar

### Översikt-blad
**Före:**
```
Kategorier         2025      2024    Förändring
Kategori 1         123 456   100 000  +23.5%
Kategori 2         456 789   400 000  +14.2%
```

**Efter:**
```
Produktgrupper              2025        2024      Förändring
Mobile Devices             1 234 567    1 000 000  +23.5%
  → Mobile phones (43..)   618 432      500 000    +23.7%
  → Tablet computers (43..) 204 891     180 000    +13.8%
  → Desktop computers (43..)381 723     320 000    +19.3%

Networking                 2 345 678    2 100 000  +11.7%
  → Network switches        1 234 567   1 100 000   +12.2%
  → ...
```

### Alla produkter-blad
**Ny kolumn:** Produktgrupp
```
Produktgrupp | Kategori | Artikelnr | Beskrivning | Antal 2025 | ...
Mobile Devices | Mobile phones | APL-123 | iPhone 15 Pro | 2,543 | ...
```

### Separata blad
**Bladnamn:** `ProdGrp - Cat` (max 31 tecken)
```
"Mobile Devi - Mobile phone"  // Trunkerat för Excel-begränsning
"Networking - Network switc"
```

## Return-struktur

### manufacturerData
```javascript
{
  manufacturer: 'Apple',
  currentTotal: { omsattning: X, antal: Y },
  previousTotal: { omsattning: X, antal: Y },
  omsattningChange: Z,
  omsattningChangePercent: W,
  antalChange: Z,
  antalChangePercent: W,
  productGroups: [  // ← NYTT (före: categories)
    {
      productGroup: 'Mobile Devices',
      current: { omsattning: X, antal: Y, categories: {...} },
      previous: { omsattning: X, antal: Y, categories: {...} },
      omsattningChange: Z,
      omsattningChangePercent: W,
      antalChange: Z,
      antalChangePercent: W,
      categories: [
        {
          category: 'Mobile phones (43191501)',
          current: { omsattning: X, antal: Y },
          previous: { omsattning: X, antal: Y },
          omsattningChange: Z,
          omsattningChangePercent: W,
          antalChange: Z,
          antalChangePercent: W,
          products: [...]
        }
      ]
    }
  ],
  hasData: true
}
```

## Fördelar med hierarkisk struktur

✅ **Bättre översikt**: Gruppera kategorier under produktgrupper
✅ **Lättare navigering**: Stegvis expandering av data
✅ **Kopplar till filter**: Samma struktur som används i filtren
✅ **Skalbarhet**: Lätt att lägga till fler hierarki-nivåer
✅ **Excel-export**: Tydlig struktur med produktgrupp → kategori
✅ **Performance**: Endast synliga nivåer renderas

## Produktbegränsning

**Top 50 per kategori:**
```javascript
{cat.products.slice(0, 50).map(product => (...))}

{cat.products.length > 50 && (
  <div className="products-limited-notice">
    Visar top 50 av {cat.products.length} produkter
  </div>
)}
```

**Anledning:** Stora kategorier kan ha tusentals produkter. Vi begränsar till top 50 för prestanda och användbarhet. Användaren får en notis om det finns fler.

## Exempel-struktur

### Apple - Mobile Devices
```
▶ Mobile Devices (4 kategorier) - 4,320.2 MSEK (+15.3%)
  ▶ Mobile phones (43191501) - 618.4 MSEK (+23.7%)
    📦 Top 50 produkter
      #1  APL-IPHONE15PRO  iPhone 15 Pro...  12.45 MSEK  +21.7%
      #2  APL-IPHONE15     iPhone 15...       8.92 MSEK  +18.3%
      ...
  ▶ Tablet computers (43211509) - 204.9 MSEK (+13.8%)
  ▶ Desktop computers (43211507) - 381.7 MSEK (+19.3%)
  ▶ Notebook computers (43211503) - 3,030.8 MSEK (+11.9%)
```

## Datum: 2026-01-15
Status: ✅ IMPLEMENTERAT
