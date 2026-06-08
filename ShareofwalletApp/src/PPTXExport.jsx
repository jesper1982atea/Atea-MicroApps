import pptxgen from 'pptxgenjs';

const ATEA_GREEN = '00A758';
const ATEA_DARK_GREEN = '008647';
const ATEA_LIGHT_GREEN = '00C46A';

const STRATEGIC_MANUFACTURERS = [
  'Apple',
  'Microsoft',
  'Cisco',
  'Dell',
  'Hewlett Packard Enterprise',
  'HP Inc',
  'IBM',
  'Lenovo',
  'VMware',
  'Broadcom'
];

// Digital Workplace huvudkategorier
const DW_KEY_CATEGORIES = [
  { name: 'Mobile Phones', category: 'Mobile phones (43191501)' },
  { name: 'Tablet Computers', category: 'Tablet computers (43211509)' },
  { name: 'Desktop Computers', category: 'Desktop computers (43211507)' },
  { name: 'Notebook Computers', category: 'Notebook computers (43211503)' }
];

// Identifiera datakälla baserat på produktkategorier
const identifyDataSource = (row) => {
  // HybridPlattforms har: HÅRDVARA, AVTAL, LICENS, KONSTJÄNST
  // DigitalWorkplace har: HÅRDVARA
  const kategori = row.ProduktKategori;
  if (kategori === 'AVTAL' || kategori === 'LICENS' || kategori === 'KONSTJÄNST') {
    return 'HybridPlattforms';
  }
  // Kontrollera om det är HybridPlattforms baserat på produktgrupp
  const hpGroups = ['Datacenter', 'Networking', 'Server Storage Supplies', 'HP Cloud', 'HP Security'];
  if (hpGroups.includes(row.UnderProduktgrupp)) {
    return 'HybridPlattforms';
  }
  return 'DigitalWorkplace';
};

// Separera data per källa
const separateDataBySources = (data) => {
  const sources = {
    DigitalWorkplace: [],
    HybridPlattforms: []
  };
  
  data.forEach(row => {
    const source = identifyDataSource(row);
    sources[source].push(row);
  });
  
  return sources;
};

// Hitta top produktgrupper (minst 5% av omsättningen)
const getTopProductGroups = (data) => {
  const groupStats = {};
  let totalSales = 0;

  data.forEach(row => {
    const group = row.UnderProduktgrupp;
    if (!group) return;

    const sales = parseFloat(row.RadbeloppSEK) || 0;
    totalSales += sales;

    if (!groupStats[group]) {
      groupStats[group] = { sales: 0, count: 0 };
    }
    groupStats[group].sales += sales;
    groupStats[group].count += 1;
  });

  // Filtrera grupper med minst 5% av omsättningen
  const threshold = totalSales * 0.05;
  return Object.entries(groupStats)
    .filter(([_, stats]) => stats.sales >= threshold)
    .map(([name, stats]) => ({
      name,
      sales: stats.sales,
      count: stats.count,
      percentage: (stats.sales / totalSales) * 100
    }))
    .sort((a, b) => b.sales - a.sales);
};

// Hämta kategorier för en produktgrupp
const getCategoriesForProductGroup = (data, productGroup) => {
  const categoryStats = {};
  let totalSales = 0;

  data
    .filter(row => row.UnderProduktgrupp === productGroup)
    .forEach(row => {
      const category = row.CatLevel_Id4 || 'Okänd';
      const sales = parseFloat(row.RadbeloppSEK) || 0;
      totalSales += sales;

      if (!categoryStats[category]) {
        categoryStats[category] = { sales: 0, count: 0 };
      }
      categoryStats[category].sales += sales;
      categoryStats[category].count += 1;
    });

  return Object.entries(categoryStats)
    .map(([name, stats]) => ({
      name,
      sales: stats.sales,
      count: stats.count,
      percentage: (stats.sales / totalSales) * 100
    }))
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 10); // Top 10 kategorier
};

// Beräkna Share of Wallet för produktgrupp
const calculateShareOfWalletForGroup = (data, productGroup, manufacturer) => {
  const groupData = data.filter(row => row.UnderProduktgrupp === productGroup);
  const mfrStats = {};
  let totalSales = 0;
  let totalUnits = 0;

  groupData.forEach(row => {
    const mfr = row.MfrName || 'Okänd';
    const sales = parseFloat(row.RadbeloppSEK) || 0;
    const units = parseFloat(row.Antal) || 0;
    totalSales += sales;
    totalUnits += units;

    if (!mfrStats[mfr]) {
      mfrStats[mfr] = { sales: 0, units: 0 };
    }
    mfrStats[mfr].sales += sales;
    mfrStats[mfr].units += units;
  });

  return Object.entries(mfrStats)
    .map(([name, stats]) => ({
      name,
      sales: stats.sales,
      units: stats.units,
      percentage: (stats.sales / totalSales) * 100
    }))
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 10); // Top 10 tillverkare
};

// Beräkna tillväxt för en tillverkare
const calculateManufacturerGrowth = (mfr, currentData, previousData) => {
  const currentStats = {};
  const previousStats = {};

  currentData
    .filter(row => row.MfrName === mfr)
    .forEach(row => {
      const group = row.UnderProduktgrupp || 'Övriga';
      if (!currentStats[group]) {
        currentStats[group] = { sales: 0, count: 0 };
      }
      currentStats[group].sales += parseFloat(row.RadbeloppSEK) || 0;
      currentStats[group].count += parseFloat(row.Antal) || 0;
    });

  previousData
    .filter(row => row.MfrName === mfr)
    .forEach(row => {
      const group = row.UnderProduktgrupp || 'Övriga';
      if (!previousStats[group]) {
        previousStats[group] = { sales: 0, count: 0 };
      }
      previousStats[group].sales += parseFloat(row.RadbeloppSEK) || 0;
      previousStats[group].count += parseFloat(row.Antal) || 0;
    });

  return { currentStats, previousStats };
};

// Skapa framsida
const createTitleSlide = (pptx, year) => {
  const slide = pptx.addSlide();
  
  slide.background = { color: ATEA_GREEN };
  
  slide.addText('Atea Share of Wallet', {
    x: 0.5,
    y: 2.0,
    w: 9,
    h: 1,
    fontSize: 48,
    bold: true,
    color: 'FFFFFF',
    align: 'center'
  });

  slide.addText(`Årssammanställning ${year}`, {
    x: 0.5,
    y: 3.2,
    w: 9,
    h: 0.8,
    fontSize: 32,
    color: 'FFFFFF',
    align: 'center'
  });

  slide.addText(`Digital Workplace & Hybrid Platforms`, {
    x: 0.5,
    y: 4.2,
    w: 9,
    h: 0.6,
    fontSize: 24,
    color: 'FFFFFF',
    align: 'center',
    italic: true
  });

  slide.addText(`Genererad: ${new Date().toLocaleDateString('sv-SE')}`, {
    x: 0.5,
    y: 5.5,
    w: 9,
    h: 0.4,
    fontSize: 14,
    color: 'FFFFFF',
    align: 'center'
  });
};

// Skapa översiktsslide
const createOverviewSlide = (pptx, year, currentData, previousData, topGroups) => {
  const slide = pptx.addSlide();
  
  slide.addText(`Översikt ${year}`, {
    x: 0.5,
    y: 0.3,
    w: 9,
    h: 0.6,
    fontSize: 32,
    bold: true,
    color: ATEA_DARK_GREEN
  });

  // Separera per datakälla
  const currentSources = separateDataBySources(currentData);
  const previousSources = separateDataBySources(previousData);

  // Sammanställning totalt
  const currentTotal = currentData.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);
  const previousTotal = previousData.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);
  const growth = ((currentTotal - previousTotal) / previousTotal) * 100;

  // Beräkna per källa
  const dwCurrentTotal = currentSources.DigitalWorkplace.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);
  const dwPreviousTotal = previousSources.DigitalWorkplace.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);
  const hpCurrentTotal = currentSources.HybridPlattforms.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);
  const hpPreviousTotal = previousSources.HybridPlattforms.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);

  const summaryData = [
    ['Datakälla', `${year}`, `${year - 1}`, 'Tillväxt'],
    [
      'Digital Workplace',
      `${(dwCurrentTotal / 1_000_000).toFixed(1)} MSEK`,
      `${(dwPreviousTotal / 1_000_000).toFixed(1)} MSEK`,
      `${dwPreviousTotal > 0 ? ((dwCurrentTotal - dwPreviousTotal) / dwPreviousTotal * 100).toFixed(1) : '0'}%`
    ],
    [
      'Hybrid Platforms',
      `${(hpCurrentTotal / 1_000_000).toFixed(1)} MSEK`,
      `${(hpPreviousTotal / 1_000_000).toFixed(1)} MSEK`,
      `${hpPreviousTotal > 0 ? ((hpCurrentTotal - hpPreviousTotal) / hpPreviousTotal * 100).toFixed(1) : '0'}%`
    ],
    [
      { text: 'TOTALT', options: { bold: true } },
      { text: `${(currentTotal / 1_000_000).toFixed(1)} MSEK`, options: { bold: true } },
      { text: `${(previousTotal / 1_000_000).toFixed(1)} MSEK`, options: { bold: true } },
      { text: `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`, options: { bold: true, color: growth >= 0 ? '00AA00' : 'CC0000' } }
    ],
    [
      'Antal transaktioner',
      currentData.length.toLocaleString('sv-SE'),
      previousData.length.toLocaleString('sv-SE'),
      `${((currentData.length - previousData.length) / previousData.length * 100).toFixed(1)}%`
    ]
  ];

  slide.addTable(summaryData, {
    x: 0.5,
    y: 1.2,
    w: 9,
    h: 1.5,
    fontSize: 14,
    fontFace: 'Arial',
    border: { pt: 1, color: 'CCCCCC' },
    fill: { color: 'F5F5F5' },
    color: '333333',
    align: 'center',
    valign: 'middle',
    headerRowFillColor: ATEA_GREEN,
    headerRowColor: 'FFFFFF',
    headerRowBold: true
  });

  // Top produktgrupper
  slide.addText('Största produktgrupper:', {
    x: 0.5,
    y: 3.0,
    w: 9,
    h: 0.4,
    fontSize: 18,
    bold: true,
    color: ATEA_DARK_GREEN
  });

  const groupTableData = [
    ['Produktgrupp', 'Omsättning', 'Andel'],
    ...topGroups.slice(0, 5).map(g => [
      g.name,
      `${(g.sales / 1_000_000).toFixed(1)} MSEK`,
      `${g.percentage.toFixed(1)}%`
    ])
  ];

  slide.addTable(groupTableData, {
    x: 0.5,
    y: 3.6,
    w: 9,
    h: 2.0,
    fontSize: 13,
    border: { pt: 1, color: 'CCCCCC' },
    fill: { color: 'FFFFFF' },
    headerRowFillColor: ATEA_LIGHT_GREEN,
    headerRowColor: 'FFFFFF',
    headerRowBold: true
  });
};

// Skapa tillverkare-slide
const createManufacturerSlide = (pptx, manufacturer, year, currentData, previousData, topGroups) => {
  const slide = pptx.addSlide();
  
  slide.addText(manufacturer, {
    x: 0.5,
    y: 0.3,
    w: 9,
    h: 0.6,
    fontSize: 28,
    bold: true,
    color: ATEA_DARK_GREEN
  });

  const { currentStats, previousStats } = calculateManufacturerGrowth(
    manufacturer,
    currentData,
    previousData
  );

  // Totaler
  const currentTotal = Object.values(currentStats).reduce((sum, s) => sum + s.sales, 0);
  const previousTotal = Object.values(previousStats).reduce((sum, s) => sum + s.sales, 0);
  const totalGrowth = previousTotal > 0 ? ((currentTotal - previousTotal) / previousTotal) * 100 : 0;

  // Summary box
  const growthColor = totalGrowth >= 0 ? '00AA00' : 'CC0000';
  const growthIcon = totalGrowth >= 0 ? '↑' : '↓';

  slide.addText(`${growthIcon} ${Math.abs(totalGrowth).toFixed(1)}% tillväxt`, {
    x: 7.5,
    y: 0.3,
    w: 2,
    h: 0.6,
    fontSize: 20,
    bold: true,
    color: growthColor,
    align: 'right'
  });

  slide.addText(`${(currentTotal / 1_000_000).toFixed(1)} MSEK (${year})`, {
    x: 0.5,
    y: 1.0,
    w: 4,
    h: 0.4,
    fontSize: 16,
    color: '666666'
  });

  slide.addText(`${(previousTotal / 1_000_000).toFixed(1)} MSEK (${year - 1})`, {
    x: 5.0,
    y: 1.0,
    w: 4,
    h: 0.4,
    fontSize: 16,
    color: '666666'
  });

  // Produktgrupper tabell
  const allGroups = new Set([
    ...Object.keys(currentStats),
    ...Object.keys(previousStats)
  ]);

  const groupData = Array.from(allGroups)
    .map(group => {
      const current = currentStats[group] || { sales: 0, count: 0 };
      const previous = previousStats[group] || { sales: 0, count: 0 };
      const growth = previous.sales > 0 
        ? ((current.sales - previous.sales) / previous.sales) * 100
        : (current.sales > 0 ? 100 : 0);

      return {
        group,
        currentSales: current.sales,
        previousSales: previous.sales,
        growth
      };
    })
    .filter(g => g.currentSales > 0 || g.previousSales > 0)
    .sort((a, b) => b.currentSales - a.currentSales);

  const tableData = [
    ['Produktgrupp', `${year}`, `${year - 1}`, 'Tillväxt'],
    ...groupData.slice(0, 8).map(g => [
      g.group,
      `${(g.currentSales / 1_000_000).toFixed(2)} M`,
      `${(g.previousSales / 1_000_000).toFixed(2)} M`,
      {
        text: `${g.growth >= 0 ? '+' : ''}${g.growth.toFixed(1)}%`,
        options: { color: g.growth >= 0 ? '00AA00' : 'CC0000', bold: true }
      }
    ])
  ];

  slide.addTable(tableData, {
    x: 0.5,
    y: 1.6,
    w: 9,
    h: 4.0,
    fontSize: 12,
    border: { pt: 1, color: 'CCCCCC' },
    fill: { color: 'FFFFFF' },
    headerRowFillColor: ATEA_GREEN,
    headerRowColor: 'FFFFFF',
    headerRowBold: true,
    align: 'center'
  });

  // Ranking info
  const mfrRanking = calculateManufacturerRanking(manufacturer, currentData);
  slide.addText(`Ranking: #${mfrRanking.rank} (${mfrRanking.percentage.toFixed(1)}% av totalen)`, {
    x: 0.5,
    y: 6.0,
    w: 9,
    h: 0.4,
    fontSize: 14,
    color: '666666',
    italic: true
  });
};

// Beräkna tillverkares ranking
const calculateManufacturerRanking = (manufacturer, data) => {
  const mfrStats = {};
  let totalSales = 0;

  data.forEach(row => {
    const mfr = row.MfrName || 'Okänd';
    const sales = parseFloat(row.RadbeloppSEK) || 0;
    
    if (!mfrStats[mfr]) {
      mfrStats[mfr] = 0;
    }
    mfrStats[mfr] += sales;
    totalSales += sales;
  });

  const sorted = Object.entries(mfrStats)
    .sort((a, b) => b[1] - a[1])
    .map((entry, index) => ({
      name: entry[0],
      sales: entry[1],
      rank: index + 1,
      percentage: (entry[1] / totalSales) * 100
    }));

  return sorted.find(s => s.name === manufacturer) || { rank: 0, percentage: 0 };
};

// Skapa produktgrupp-slide med kategorier
const createProductGroupCategoriesSlide = (pptx, manufacturer, productGroup, year, currentData) => {
  const slide = pptx.addSlide();
  
  slide.addText(`${manufacturer} - ${productGroup}`, {
    x: 0.5,
    y: 0.3,
    w: 9,
    h: 0.5,
    fontSize: 24,
    bold: true,
    color: ATEA_DARK_GREEN
  });

  slide.addText(`Top kategorier inom ${productGroup}`, {
    x: 0.5,
    y: 0.9,
    w: 9,
    h: 0.3,
    fontSize: 16,
    color: '666666',
    italic: true
  });

  // Hämta data för denna tillverkare och produktgrupp
  const groupData = currentData.filter(row => 
    row.MfrName === manufacturer && row.UnderProduktgrupp === productGroup
  );

  const categories = getCategoriesForProductGroup(groupData, productGroup);

  if (categories.length === 0) {
    slide.addText('Ingen kategoridata tillgänglig', {
      x: 0.5,
      y: 2.5,
      w: 9,
      h: 0.5,
      fontSize: 14,
      color: '999999',
      italic: true,
      align: 'center'
    });
    return;
  }

  const tableData = [
    ['Kategori', 'Omsättning', 'Antal', 'Andel'],
    ...categories.map(cat => [
      cat.name,
      `${(cat.sales / 1_000_000).toFixed(2)} M`,
      cat.count.toLocaleString('sv-SE'),
      `${cat.percentage.toFixed(1)}%`
    ])
  ];

  slide.addTable(tableData, {
    x: 0.5,
    y: 1.4,
    w: 9,
    h: 4.8,
    fontSize: 11,
    border: { pt: 1, color: 'CCCCCC' },
    fill: { color: 'FFFFFF' },
    headerRowFillColor: ATEA_LIGHT_GREEN,
    headerRowColor: 'FFFFFF',
    headerRowBold: true,
    align: 'left',
    valign: 'middle'
  });
};

// Skapa Share of Wallet diagram för produktgrupp
const createProductGroupShareSlide = (pptx, manufacturer, productGroup, year, currentData) => {
  const slide = pptx.addSlide();
  
  slide.addText(`Share of Wallet - ${productGroup}`, {
    x: 0.5,
    y: 0.3,
    w: 9,
    h: 0.5,
    fontSize: 24,
    bold: true,
    color: ATEA_DARK_GREEN
  });

  slide.addText(`Tillverkares marknadsandelar ${year}`, {
    x: 0.5,
    y: 0.9,
    w: 9,
    h: 0.3,
    fontSize: 16,
    color: '666666',
    italic: true
  });

  // Beräkna Share of Wallet
  const shareData = calculateShareOfWalletForGroup(currentData, productGroup, manufacturer);

  if (shareData.length === 0) {
    slide.addText('Ingen data tillgänglig', {
      x: 0.5,
      y: 2.5,
      w: 9,
      h: 0.5,
      fontSize: 14,
      color: '999999',
      italic: true,
      align: 'center'
    });
    return;
  }

  // Hitta den aktuella tillverkarens data
  const mfrData = shareData.find(s => s.name === manufacturer);
  const mfrRank = shareData.findIndex(s => s.name === manufacturer) + 1;

  // Highlighta tillverkare
  if (mfrData) {
    slide.addText(`${manufacturer}: #${mfrRank} (${mfrData.percentage.toFixed(1)}%)`, {
      x: 0.5,
      y: 1.3,
      w: 9,
      h: 0.4,
      fontSize: 18,
      bold: true,
      color: ATEA_GREEN
    });
  }

  // Tabell med Share of Wallet - Full bredd utan cirkeldiagram
  const tableData = [
    ['Rank', 'Tillverkare', 'Omsättning', 'Units', 'Andel'],
    ...shareData.map((item, index) => [
      `#${index + 1}`,
      {
        text: item.name,
        options: item.name === manufacturer ? { bold: true, color: ATEA_GREEN } : {}
      },
      `${(item.sales / 1_000_000).toFixed(2)} M`,
      item.units ? item.units.toLocaleString('sv-SE') : '0',
      {
        text: `${item.percentage.toFixed(1)}%`,
        options: item.name === manufacturer ? { bold: true, color: ATEA_GREEN } : {}
      }
    ])
  ];

  slide.addTable(tableData, {
    x: 0.5,
    y: 1.9,
    w: 9,
    h: 4.3,
    fontSize: 12,
    border: { pt: 1, color: 'CCCCCC' },
    fill: { color: 'FFFFFF' },
    headerRowFillColor: ATEA_DARK_GREEN,
    headerRowColor: 'FFFFFF',
    headerRowBold: true,
    align: 'center',
    valign: 'middle'
  });
};

// Skapa slide med topprodukter för en kategori
const createTopProductsSlide = (pptx, manufacturer, categoryInfo, year, currentData, previousData) => {
  const slide = pptx.addSlide();
  
  slide.addText(`Topprodukter - ${categoryInfo.name}`, {
    x: 0.5,
    y: 0.3,
    w: 9,
    h: 0.5,
    fontSize: 24,
    bold: true,
    color: ATEA_DARK_GREEN
  });

  slide.addText(`${manufacturer} - Top 15 mest sålda artiklar ${year}`, {
    x: 0.5,
    y: 0.9,
    w: 9,
    h: 0.3,
    fontSize: 16,
    color: '666666',
    italic: true
  });

  // Filtrera data för denna kategori
  const categoryDataCurrent = currentData.filter(row => 
    row.CatLevel_Id4 === categoryInfo.category && row.MfrName === manufacturer
  );
  const categoryDataPrevious = previousData.filter(row => 
    row.CatLevel_Id4 === categoryInfo.category && row.MfrName === manufacturer
  );

  if (categoryDataCurrent.length === 0) {
    slide.addText('Ingen produktdata tillgänglig', {
      x: 0.5,
      y: 2.5,
      w: 9,
      h: 0.5,
      fontSize: 14,
      color: '999999',
      italic: true,
      align: 'center'
    });
    return;
  }

  // Aggregera produkter från nuvarande år
  const productStatsCurrent = {};
  categoryDataCurrent.forEach(row => {
    const artikelnr = row.Artikelnr || 'Okänt';
    const beskrivning = row.Artikelbenämning || 'Ingen beskrivning';
    const key = `${artikelnr}|||${beskrivning}`; // Separator för att kunna dela senare
    
    if (!productStatsCurrent[key]) {
      productStatsCurrent[key] = { sales: 0, units: 0 };
    }
    productStatsCurrent[key].sales += parseFloat(row.RadbeloppSEK) || 0;
    productStatsCurrent[key].units += parseFloat(row.Antal) || 0;
  });

  // Aggregera produkter från föregående år
  const productStatsPrevious = {};
  categoryDataPrevious.forEach(row => {
    const artikelnr = row.Artikelnr || 'Okänt';
    const beskrivning = row.Artikelbenämning || 'Ingen beskrivning';
    const key = `${artikelnr}|||${beskrivning}`;
    
    if (!productStatsPrevious[key]) {
      productStatsPrevious[key] = { sales: 0, units: 0 };
    }
    productStatsPrevious[key].sales += parseFloat(row.RadbeloppSEK) || 0;
    productStatsPrevious[key].units += parseFloat(row.Antal) || 0;
  });

  // Kombinera och beräkna
  const allProducts = new Set([
    ...Object.keys(productStatsCurrent),
    ...Object.keys(productStatsPrevious)
  ]);

  const productData = Array.from(allProducts).map(key => {
    const [artikelnr, beskrivning] = key.split('|||');
    const current = productStatsCurrent[key] || { sales: 0, units: 0 };
    const previous = productStatsPrevious[key] || { sales: 0, units: 0 };
    
    const salesChange = previous.sales > 0 
      ? ((current.sales - previous.sales) / previous.sales * 100).toFixed(1)
      : (current.sales > 0 ? 'Ny' : 'N/A');
    
    return {
      artikelnr,
      beskrivning: beskrivning.substring(0, 60), // Begränsa längd
      salesCurrent: current.sales,
      unitsCurrent: current.units,
      salesPrevious: previous.sales,
      unitsPrevious: previous.units,
      salesChange
    };
  }).sort((a, b) => b.salesCurrent - a.salesCurrent).slice(0, 15); // Top 15

  // Tabell med produkter
  const tableData = [
    [
      { text: 'Rank', options: { rowspan: 2, valign: 'middle' } },
      { text: 'Artikelnr', options: { rowspan: 2, valign: 'middle' } },
      { text: 'Beskrivning', options: { rowspan: 2, valign: 'middle' } },
      { text: `${year}`, options: { colspan: 2 } },
      { text: `${year-1}`, options: { colspan: 2 } },
      { text: 'Förändr.', options: { rowspan: 2, valign: 'middle' } }
    ],
    [
      'MSEK',
      'Units',
      'MSEK',
      'Units'
    ],
    ...productData.map((product, index) => {
      const changeColor = product.salesChange === 'Ny' || product.salesChange === 'N/A'
        ? '999999'
        : (parseFloat(product.salesChange) >= 0 ? '00A758' : 'CC0000');
      
      return [
        `#${index + 1}`,
        product.artikelnr,
        {
          text: product.beskrivning,
          options: { fontSize: 9 }
        },
        {
          text: `${(product.salesCurrent / 1_000_000).toFixed(2)}`,
          options: { bold: true }
        },
        product.unitsCurrent.toLocaleString('sv-SE', { maximumFractionDigits: 0 }),
        {
          text: `${(product.salesPrevious / 1_000_000).toFixed(2)}`,
          options: { color: '666666' }
        },
        {
          text: product.unitsPrevious.toLocaleString('sv-SE', { maximumFractionDigits: 0 }),
          options: { color: '666666' }
        },
        {
          text: product.salesChange === 'Ny' ? 'Ny' : (product.salesChange === 'N/A' ? 'N/A' : `${product.salesChange}%`),
          options: { color: changeColor, bold: true, fontSize: 10 }
        }
      ];
    })
  ];

  slide.addTable(tableData, {
    x: 0.5,
    y: 1.4,
    w: 9,
    h: 4.8,
    fontSize: 9,
    border: { pt: 1, color: 'CCCCCC' },
    fill: { color: 'FFFFFF' },
    headerRowFillColor: ATEA_DARK_GREEN,
    headerRowColor: 'FFFFFF',
    headerRowBold: true,
    align: 'center',
    valign: 'middle',
    colW: [0.4, 1.0, 3.5, 0.8, 0.8, 0.8, 0.8, 0.9] // Kolumnbredder
  });
};

// Skapa DW-kategori slide
const createDWCategorySlide = (pptx, manufacturer, categoryInfo, year, currentData, previousData) => {
  const slide = pptx.addSlide();
  
  slide.addText(`Digital Workplace - ${categoryInfo.name}`, {
    x: 0.5,
    y: 0.3,
    w: 9,
    h: 0.5,
    fontSize: 24,
    bold: true,
    color: ATEA_DARK_GREEN
  });

  slide.addText(`${manufacturer} vs Konkurrenter - Jämförelse ${year-1} vs ${year}`, {
    x: 0.5,
    y: 0.9,
    w: 9,
    h: 0.3,
    fontSize: 16,
    color: '666666',
    italic: true
  });

  // Filtrera data för denna kategori
  const categoryDataCurrent = currentData.filter(row => row.CatLevel_Id4 === categoryInfo.category);
  const categoryDataPrevious = previousData.filter(row => row.CatLevel_Id4 === categoryInfo.category);

  if (categoryDataCurrent.length === 0) {
    slide.addText('Ingen data för denna kategori', {
      x: 0.5,
      y: 2.5,
      w: 9,
      h: 0.5,
      fontSize: 14,
      color: '999999',
      italic: true,
      align: 'center'
    });
    return;
  }

  // Beräkna Share of Wallet för aktuellt år
  const mfrStatsCurrent = {};
  let totalSalesCurrent = 0;
  let totalUnitsCurrent = 0;

  categoryDataCurrent.forEach(row => {
    const mfr = row.MfrName || 'Okänd';
    const sales = parseFloat(row.RadbeloppSEK) || 0;
    const units = parseFloat(row.Antal) || 0;
    totalSalesCurrent += sales;
    totalUnitsCurrent += units;

    if (!mfrStatsCurrent[mfr]) {
      mfrStatsCurrent[mfr] = { sales: 0, units: 0 };
    }
    mfrStatsCurrent[mfr].sales += sales;
    mfrStatsCurrent[mfr].units += units;
  });

  // Beräkna för föregående år
  const mfrStatsPrevious = {};
  let totalSalesPrevious = 0;
  let totalUnitsPrevious = 0;

  categoryDataPrevious.forEach(row => {
    const mfr = row.MfrName || 'Okänd';
    const sales = parseFloat(row.RadbeloppSEK) || 0;
    const units = parseFloat(row.Antal) || 0;
    totalSalesPrevious += sales;
    totalUnitsPrevious += units;

    if (!mfrStatsPrevious[mfr]) {
      mfrStatsPrevious[mfr] = { sales: 0, units: 0 };
    }
    mfrStatsPrevious[mfr].sales += sales;
    mfrStatsPrevious[mfr].units += units;
  });

  // Kombinera data från båda åren
  const allManufacturers = new Set([
    ...Object.keys(mfrStatsCurrent),
    ...Object.keys(mfrStatsPrevious)
  ]);

  const compareData = Array.from(allManufacturers).map(name => {
    const current = mfrStatsCurrent[name] || { sales: 0, units: 0 };
    const previous = mfrStatsPrevious[name] || { sales: 0, units: 0 };
    
    return {
      name,
      salesCurrent: current.sales,
      unitsCurrent: current.units,
      salesPrevious: previous.sales,
      unitsPrevious: previous.units,
      percentageCurrent: totalSalesCurrent > 0 ? (current.sales / totalSalesCurrent) * 100 : 0,
      percentagePrevious: totalSalesPrevious > 0 ? (previous.sales / totalSalesPrevious) * 100 : 0
    };
  }).sort((a, b) => b.salesCurrent - a.salesCurrent).slice(0, 10);

  // Hitta tillverkarens position
  const mfrData = compareData.find(s => s.name === manufacturer);
  const mfrRank = compareData.findIndex(s => s.name === manufacturer) + 1;

  if (mfrData) {
    const currentSharePct = mfrData.percentageCurrent.toFixed(1);
    const previousSharePct = mfrData.percentagePrevious.toFixed(1);
    const change = mfrData.percentageCurrent - mfrData.percentagePrevious;
    const changeStr = change >= 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
    
    slide.addText(`${manufacturer}: #${mfrRank} (${currentSharePct}% ${year}, ${previousSharePct}% ${year-1}) ${changeStr}`, {
      x: 0.5,
      y: 1.3,
      w: 6,
      h: 0.4,
      fontSize: 16,
      bold: true,
      color: change >= 0 ? ATEA_GREEN : 'CC0000'
    });
  }

  slide.addText(`Total ${year}: ${(totalSalesCurrent / 1_000_000).toFixed(1)} MSEK | ${totalUnitsCurrent.toLocaleString('sv-SE')} units`, {
    x: 6.5,
    y: 1.3,
    w: 3,
    h: 0.2,
    fontSize: 12,
    color: '666666',
    align: 'right'
  });
  
  slide.addText(`Total ${year-1}: ${(totalSalesPrevious / 1_000_000).toFixed(1)} MSEK | ${totalUnitsPrevious.toLocaleString('sv-SE')} units`, {
    x: 6.5,
    y: 1.5,
    w: 3,
    h: 0.2,
    fontSize: 12,
    color: '999999',
    align: 'right'
  });

  // Tabell med jämförelse
  const tableData = [
    [
      { text: 'Rank', options: { rowspan: 2, valign: 'middle' } },
      { text: 'Tillverkare', options: { rowspan: 2, valign: 'middle' } },
      { text: `Omsättning ${year}`, options: { colspan: 2 } },
      { text: `Omsättning ${year-1}`, options: { colspan: 2 } },
      { text: 'Förändring', options: { rowspan: 2, valign: 'middle' } }
    ],
    [
      'MSEK',
      'Units',
      'MSEK',
      'Units',
    ],
    ...compareData.map((item, index) => {
      const salesChange = item.salesPrevious > 0 
        ? ((item.salesCurrent - item.salesPrevious) / item.salesPrevious * 100).toFixed(1)
        : 'N/A';
      const changeColor = salesChange === 'N/A' ? '999999' : (parseFloat(salesChange) >= 0 ? '00A758' : 'CC0000');
      
      return [
        `#${index + 1}`,
        {
          text: item.name,
          options: item.name === manufacturer ? { bold: true, color: ATEA_GREEN } : {}
        },
        {
          text: `${(item.salesCurrent / 1_000_000).toFixed(1)}`,
          options: item.name === manufacturer ? { bold: true } : {}
        },
        {
          text: item.unitsCurrent ? item.unitsCurrent.toLocaleString('sv-SE') : '0',
          options: item.name === manufacturer ? { bold: true } : {}
        },
        {
          text: `${(item.salesPrevious / 1_000_000).toFixed(1)}`,
          options: { color: '666666' }
        },
        {
          text: item.unitsPrevious ? item.unitsPrevious.toLocaleString('sv-SE') : '0',
          options: { color: '666666' }
        },
        {
          text: salesChange === 'N/A' ? 'N/A' : `${salesChange}%`,
          options: { color: changeColor, bold: true }
        }
      ];
    })
  ];

  slide.addTable(tableData, {
    x: 0.5,
    y: 1.9,
    w: 9,
    h: 4.3,
    fontSize: 10,
    border: { pt: 1, color: 'CCCCCC' },
    fill: { color: 'FFFFFF' },
    headerRowFillColor: ATEA_DARK_GREEN,
    headerRowColor: 'FFFFFF',
    headerRowBold: true,
    align: 'center',
    valign: 'middle'
  });
};

// Huvudfunktion för export
export const exportYearlyPPTX = async (year, currentData, previousData) => {
  const pptx = new pptxgen();
  
  // Sätt presentation metadata
  pptx.author = 'Atea Share of Wallet Analys';
  pptx.title = `Årssammanställning ${year}`;
  pptx.subject = 'Digital Workplace & Hybrid Platforms';
  pptx.layout = 'LAYOUT_WIDE';

  // Skapa slides
  createTitleSlide(pptx, year);

  const topGroups = getTopProductGroups(currentData);
  createOverviewSlide(pptx, year, currentData, previousData, topGroups);

  // En slide per strategisk tillverkare
  STRATEGIC_MANUFACTURERS.forEach(manufacturer => {
    const mfrCurrentData = currentData.filter(row => row.MfrName === manufacturer);
    const mfrPreviousData = previousData.filter(row => row.MfrName === manufacturer);
    
    if (mfrCurrentData.length > 0 || mfrPreviousData.length > 0) {
      // Huvudslide för tillverkaren
      createManufacturerSlide(pptx, manufacturer, year, currentData, previousData, topGroups);
      
      // Digital Workplace nyckelkategorier
      DW_KEY_CATEGORIES.forEach(categoryInfo => {
        createDWCategorySlide(pptx, manufacturer, categoryInfo, year, currentData, previousData);
        // Lägg till slide med topprodukter efter varje DW-kategori
        createTopProductsSlide(pptx, manufacturer, categoryInfo, year, currentData, previousData);
      });
      
      // Hitta tillverkarens top produktgrupper (de med mest omsättning)
      const mfrGroupStats = {};
      mfrCurrentData.forEach(row => {
        const group = row.UnderProduktgrupp;
        if (!group) return;
        if (!mfrGroupStats[group]) {
          mfrGroupStats[group] = 0;
        }
        mfrGroupStats[group] += parseFloat(row.RadbeloppSEK) || 0;
      });
      
      const mfrTopGroups = Object.entries(mfrGroupStats)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3) // Top 3 produktgrupper
        .map(([name]) => name);
      
      // Skapa slides för varje top produktgrupp
      mfrTopGroups.forEach(productGroup => {
        // Slide med kategorier
        createProductGroupCategoriesSlide(pptx, manufacturer, productGroup, year, currentData);
        
        // Slide med Share of Wallet diagram
        createProductGroupShareSlide(pptx, manufacturer, productGroup, year, currentData);
      });
    }
  });

  // Spara
  const fileName = `Atea_ShareOfWallet_${year}.pptx`;
  await pptx.writeFile({ fileName });
  
  return fileName;
};
