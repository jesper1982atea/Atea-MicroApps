# Strategisk Tillverkaranalys

## Översikt
En dedikerad analyssida som fokuserar på strategiska tillverkare och jämför deras prestanda mot föregående år, med möjlighet att se detaljerad produktinformation per kategori.

## Strategiska Tillverkare
Appen analyserar följande strategiska tillverkare:
- Apple
- Microsoft
- Cisco
- Dell
- Hewlett Packard Enterprise
- HP Inc
- IBM
- Lenovo
- VMware
- Broadcom

## Funktioner

### Huvudvy
- **Tillverkarranking** - Sorterad efter största förändring i omsättning
- **📥 Excel-export per tillverkare** - Exportera all data till Excel med ett klick
- **Sammanfattning per tillverkare:**
  - Nuvarande omsättning och jämförelse med föregående år
  - Antal produkter och förändring
  - Procentuell förändring med tydliga indikatorer (📈 ökning, 📉 minskning, ➡️ neutral)

### Kategorianalys
För varje tillverkare kan du expandera och se:
- **Detaljerad kategoriuppdelning** med alla kategorier
- **Jämförelse per kategori:**
  - Omsättning detta år vs föregående år
  - Antal produkter detta år vs föregående år
  - Procentuell förändring för både omsättning och antal
- **Visuell indikation:**
  - Grön bakgrund = positiv förändring (>5%)
  - Röd bakgrund = negativ förändring (<-5%)
  - Grå bakgrund = neutral förändring (-5% till 5%)

### **NYT! Excel-export per tillverkare**
Varje tillverkare har en exportknapp som skapar en komplett Excel-fil med:

**Blad 1 - Översikt:**
- Tillverkarnamn och period
- Sammanfattning av totaler (omsättning och antal)
- Jämförelse mot föregående år
- Lista på alla kategorier med förändring

**Blad 2 - Alla Produkter:**
- Komplett lista med alla produkter från alla kategorier
- Artikelnr, beskrivning, antal, omsättning
- Jämförelse mot föregående år
- Både absoluta och procentuella förändringar

**Blad 3+ - Per Kategori:**
- Ett separat blad för varje kategori
- Produktlista specifik för kategorin
- Samma detaljnivå som "Alla Produkter"-bladet
- Perfekt för detaljerad kategoranalys

**Filnamn:** `Tillverkare_2025_vs_2024.xlsx`

### **Produktdetaljer per kategori med årsjämförelse**
Klicka på ett kategorinamn för att se:
- **Komplett produktlista** för den kategorin med jämförelse mot föregående år
- **Artikelnummer** för varje produkt
- **Artikelbeskrivning** (produktnamn)
- **Antal detta år** med föregående års antal i parentes
- **Förändring i antal** - både procent och absolut (t.ex. +15% (+50 st))
- **Omsättning detta år** med föregående års omsättning i parentes
- **Förändring i omsättning** - både procent och absolut (t.ex. +23% (+125 000 kr))
- **Visuell färgkodning:**
  - ✅ Grön kant & bakgrund = produkten ökar (>5%)
  - ❌ Röd kant & bakgrund = produkten minskar (<-5%)
  - ⚪ Grå bakgrund = neutral förändring
- Sorterad efter störst förändring i omsättning först
- Visar topp 50 produkter per kategori

## Hur det fungerar

### Datainläsning
1. När du klickar på "🎯 Strategisk Analys" laddas automatiskt föregående års data
2. Samma optimerade laddning som för årsjämförelse - endast 2 år i minnet
3. Loading-indikator visas medan data bearbetas

### Beräkningar
- Filtrerar data per tillverkare (case-insensitive, partial match)
- Grupperar per kategori för båda åren
- Beräknar totaler och förändring i både SEK och procent
- Sorterar tillverkare efter absolut förändring i omsättning
- Sorterar kategorier efter absolut omsättningsförändring
- **Aggregerar produktdata** per kategori med artikelnummer och beskrivning

### Visuell design
- **Atea-gröna färger** - Konsekvent med resten av appen
- **Kort-layout** - Varje tillverkare i sitt eget kort
- **Expanderbara sektioner** - Kategoridata visas på begäran
- **Klickbara kategorier** - Produktlista expanderas vid klick
- **Färgkodning** - Tydlig visuell indikation av upp/ner-trender
- **Responsiv design** - Fungerar på olika skärmstorlekar

## Användning

### Steg 1: Välj år
Välj det år du vill analysera (t.ex. 2025)

### Steg 2: Öppna strategisk analys
Klicka på knappen "🎯 Strategisk Analys"

### Steg 3: Vänta på datainläsning
Appen laddar automatiskt 2024 (föregående år) om det inte redan är laddat

### Steg 4: Analysera och exportera
- Se översikt för alla strategiska tillverkare
- **Klicka på "📥 Exportera Excel"** för att ladda ner komplett rapport
- Klicka på "📊 Visa kategorianalys" för att se detaljerad uppdelning
- Identifiera trender och förändringar

### Steg 5: Granska produkter
- **Klicka på en kategori** (t.ex. "Computer")
- Se komplett lista med alla produkter i den kategorin
- Artikelnummer och beskrivning visas
- Sorterat efter omsättning

## Exempel på insights

### Identifiera vinnare
Tillverkare med gröna badges (📈) har ökat sin omsättning med >5%

### Identifiera förlorare
Tillverkare med röda badges (📉) har minskat sin omsättning med >5%

### Kategorisituation
Expandera kategorivyn för att se exakt vilka kategorier som driver förändringen

### Produktnivå (UPPDATERAT!)
Klicka på kategorin för att se:
- Vilka specifika produkter säljer vi?
- Vilket artikelnummer har de?
- **Hur har försäljningen förändrats mot föregående år?**
- **Vilka produkter ökar mest?** (grön markering)
- **Vilka produkter minskar?** (röd markering)
- Exakt förändring i både procent och absoluta tal
- Både antal och omsättning jämförs

### Strategiska beslut
- Vilka tillverkare växer?
- Vilka kategorier driver tillväxten?
- Vilka specifika produkter är populära?
- Var minskar vi?
- Vilka tillverkare behöver vi fokusera på?

## Teknisk implementation

### Komponenter
- `StrategicAnalysis.jsx` - Huvudkomponent med produktdata
- Använder samma datastruktur som YearComparison
- Integrerad i App.jsx med egen vy-knapp

### Datastruktur
```javascript
{
  manufacturer: "Apple",
  categories: [
    {
      category: "Computer",
      products: [
        {
          artikelnr: "12345",
          beskrivning: "MacBook Pro 14-inch",
          currentAntal: 50,
          previousAntal: 35,
          antalChange: 15,
          antalChangePercent: 42.86,
          currentOmsattning: 750000,
          previousOmsattning: 525000,
          omsattningChange: 225000,
          omsattningChangePercent: 42.86
        },
        // ... fler produkter
      ]
    }
  ]
}
```

### Performance
- Lazy loading av föregående års data
- Beräkningar körs en gång vid inläsning
- Kategoridata visas endast vid expansion (details/summary)
- **Produktlista togglas vid klick** - inte alltid synlig
- Begränsat till top 50 produkter per kategori för prestanda

### Styling
- Nya CSS-klasser i `index.css`
- Atea-färgschema
- Responsiv grid-layout
- Hover-effekter och animationer
- Klickbara kategorier med expand-ikon (▶/▼)
- Nested table för produkter med egen styling

### Datakällor
Från Excel-filer:
- `Artikelnr` - Artikelnummer
- `Artikelbenämning` - Produktbeskrivning
- `Antal` - Antal sålda enheter
- `Radbelopp (SEK)` - Omsättning per rad
