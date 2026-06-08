import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';

const StrategicAnalysis = ({ currentYearData, previousYearData, selectedYear }) => {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [expandedCategories, setExpandedCategories] = useState({});
  const [expandedProducts, setExpandedProducts] = useState({});
  const [expandedDataSources, setExpandedDataSources] = useState({});
  
  // Lista över strategiska tillverkare
  const strategicManufacturers = [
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

  // Identifiera datakälla
  const identifyDataSource = (row) => {
    const kategori = row.ProduktKategori;
    if (kategori === 'AVTAL' || kategori === 'LICENS' || kategori === 'KONSTJÄNST') {
      return 'HybridPlattforms';
    }
    const hpGroups = ['Datacenter', 'Networking', 'Server Storage Supplies', 'HP Cloud', 'HP Security'];
    if (hpGroups.includes(row.UnderProduktgrupp)) {
      return 'HybridPlattforms';
    }
    return 'DigitalWorkplace';
  };

  useEffect(() => {
    if (currentYearData && previousYearData) {
      calculateAnalysis();
    }
  }, [currentYearData, previousYearData]);

  const calculateAnalysis = () => {
    setLoading(true);
    
    const currentYear = selectedYear;
    const previousYear = String(parseInt(selectedYear) - 1);
    
    // Hämta all data för båda åren - hantera både array och objekt-format
    const currentData = Array.isArray(currentYearData) 
      ? currentYearData 
      : Object.values(currentYearData).flat();
    const previousData = Array.isArray(previousYearData)
      ? previousYearData
      : Object.values(previousYearData).flat();
    
    console.log('Strategic Analysis - Current data rows:', currentData.length);
    console.log('Strategic Analysis - Previous data rows:', previousData.length);
    
    const results = strategicManufacturers.map(manufacturer => {
      // Hitta matchande tillverkare (case-insensitive, partial match)
      const currentMfrData = currentData.filter(row => 
        row.MfrName && row.MfrName.toLowerCase().includes(manufacturer.toLowerCase())
      );
      const previousMfrData = previousData.filter(row => 
        row.MfrName && row.MfrName.toLowerCase().includes(manufacturer.toLowerCase())
      );
      
      // Gruppera per produktgrupp först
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
      
      // Gruppera per produktgrupp för föregående år
      const previousProductGroups = {};
      previousMfrData.forEach(row => {
        const group = row.UnderProduktgrupp || 'Okänd produktgrupp';
        if (!previousProductGroups[group]) {
          previousProductGroups[group] = { omsattning: 0, antal: 0, categories: {} };
        }
        previousProductGroups[group].omsattning += parseFloat(row.RadbeloppSEK) || 0;
        previousProductGroups[group].antal += parseFloat(row.Antal) || 0;
        
        // Lägg till kategori under produktgrupp
        const cat = row.CatLevel_Id4 || 'Okänd kategori';
        if (!previousProductGroups[group].categories[cat]) {
          previousProductGroups[group].categories[cat] = { omsattning: 0, antal: 0 };
        }
        previousProductGroups[group].categories[cat].omsattning += parseFloat(row.RadbeloppSEK) || 0;
        previousProductGroups[group].categories[cat].antal += parseFloat(row.Antal) || 0;
      });
      
      // Beräkna totaler
      const currentTotal = {
        omsattning: Object.values(currentProductGroups).reduce((sum, pg) => sum + pg.omsattning, 0),
        antal: Object.values(currentProductGroups).reduce((sum, pg) => sum + pg.antal, 0)
      };
      
      const previousTotal = {
        omsattning: Object.values(previousProductGroups).reduce((sum, pg) => sum + pg.omsattning, 0),
        antal: Object.values(previousProductGroups).reduce((sum, pg) => sum + pg.antal, 0)
      };
      
      // Beräkna per datakälla - NUVARANDE ÅR
      const currentBySource = {
        DigitalWorkplace: { omsattning: 0, antal: 0 },
        HybridPlattforms: { omsattning: 0, antal: 0 }
      };
      currentMfrData.forEach(row => {
        const source = identifyDataSource(row);
        currentBySource[source].omsattning += parseFloat(row.RadbeloppSEK) || 0;
        currentBySource[source].antal += parseFloat(row.Antal) || 0;
      });
      
      // Beräkna per datakälla - FÖREGÅENDE ÅR
      const previousBySource = {
        DigitalWorkplace: { omsattning: 0, antal: 0 },
        HybridPlattforms: { omsattning: 0, antal: 0 }
      };
      previousMfrData.forEach(row => {
        const source = identifyDataSource(row);
        previousBySource[source].omsattning += parseFloat(row.RadbeloppSEK) || 0;
        previousBySource[source].antal += parseFloat(row.Antal) || 0;
      });
      
      // Beräkna förändring per källa
      const dataSourceComparison = ['DigitalWorkplace', 'HybridPlattforms'].map(source => {
        const current = currentBySource[source];
        const previous = previousBySource[source];
        
        const omsChange = current.omsattning - previous.omsattning;
        const omsChangePercent = previous.omsattning > 0 
          ? ((omsChange / previous.omsattning) * 100) 
          : (current.omsattning > 0 ? 100 : 0);
        
        const antalChange = current.antal - previous.antal;
        const antalChangePercent = previous.antal > 0 
          ? ((antalChange / previous.antal) * 100) 
          : (current.antal > 0 ? 100 : 0);
        
        return {
          source,
          current,
          previous,
          omsattningChange: omsChange,
          omsattningChangePercent: omsChangePercent,
          antalChange,
          antalChangePercent
        };
      });
      
      // Beräkna förändring
      const omsattningChange = currentTotal.omsattning - previousTotal.omsattning;
      const omsattningChangePercent = previousTotal.omsattning > 0 
        ? ((omsattningChange / previousTotal.omsattning) * 100) 
        : 0;
      
      const antalChange = currentTotal.antal - previousTotal.antal;
      const antalChangePercent = previousTotal.antal > 0 
        ? ((antalChange / previousTotal.antal) * 100) 
        : 0;
      
      // Jämför produktgrupper
      const allProductGroups = new Set([
        ...Object.keys(currentProductGroups),
        ...Object.keys(previousProductGroups)
      ]);
      
      const productGroupComparison = Array.from(allProductGroups).map(group => {
        const current = currentProductGroups[group] || { omsattning: 0, antal: 0, categories: {} };
        const previous = previousProductGroups[group] || { omsattning: 0, antal: 0, categories: {} };
        
        const groupOmsChange = current.omsattning - previous.omsattning;
        const groupOmsChangePercent = previous.omsattning > 0 
          ? ((groupOmsChange / previous.omsattning) * 100) 
          : (current.omsattning > 0 ? 100 : 0);
        
        const groupAntalChange = current.antal - previous.antal;
        const groupAntalChangePercent = previous.antal > 0 
          ? ((groupAntalChange / previous.antal) * 100) 
          : (current.antal > 0 ? 100 : 0);
        
        // Jämför kategorier inom denna produktgrupp
        const allCategories = new Set([
          ...Object.keys(current.categories),
          ...Object.keys(previous.categories)
        ]);
        
        const categoryComparison = Array.from(allCategories).map(cat => {
          const currentCat = current.categories[cat] || { omsattning: 0, antal: 0 };
          const previousCat = previous.categories[cat] || { omsattning: 0, antal: 0 };
          
          const catOmsChange = currentCat.omsattning - previousCat.omsattning;
          const catOmsChangePercent = previousCat.omsattning > 0 
            ? ((catOmsChange / previousCat.omsattning) * 100) 
            : (currentCat.omsattning > 0 ? 100 : 0);
          
          const catAntalChange = currentCat.antal - previousCat.antal;
          const catAntalChangePercent = previousCat.antal > 0 
            ? ((catAntalChange / previousCat.antal) * 100) 
            : (currentCat.antal > 0 ? 100 : 0);
          
          // Hämta produktdetaljer för denna kategori - NUVARANDE ÅR
          const currentCategoryProducts = currentMfrData
            .filter(row => 
              (row.UnderProduktgrupp || 'Okänd produktgrupp') === group &&
              (row.CatLevel_Id4 || 'Okänd kategori') === cat
            )
            .reduce((acc, row) => {
              const artikelnr = row.Artikelnr || 'Okänt';
              const beskrivning = row.Artikelbenämning || 'Ingen beskrivning';
              const key = `${artikelnr}_${beskrivning}`;
              
              if (!acc[key]) {
                acc[key] = {
                  artikelnr,
                  beskrivning,
                  antal: 0,
                  omsattning: 0
                };
              }
              
              acc[key].antal += parseFloat(row.Antal) || 0;
              acc[key].omsattning += parseFloat(row.RadbeloppSEK) || 0;
              
              return acc;
            }, {});
          
          // Hämta produktdetaljer för denna kategori - FÖREGÅENDE ÅR
          const previousCategoryProducts = previousMfrData
            .filter(row => 
              (row.UnderProduktgrupp || 'Okänd produktgrupp') === group &&
              (row.CatLevel_Id4 || 'Okänd kategori') === cat
            )
            .reduce((acc, row) => {
              const artikelnr = row.Artikelnr || 'Okänt';
              const beskrivning = row.Artikelbenämning || 'Ingen beskrivning';
              const key = `${artikelnr}_${beskrivning}`;
              
              if (!acc[key]) {
                acc[key] = {
                  artikelnr,
                  beskrivning,
                  antal: 0,
                  omsattning: 0
                };
              }
              
              acc[key].antal += parseFloat(row.Antal) || 0;
              acc[key].omsattning += parseFloat(row.RadbeloppSEK) || 0;
              
              return acc;
            }, {});
          
          // Kombinera produkter från båda åren
          const allProducts = new Set([
            ...Object.keys(currentCategoryProducts),
            ...Object.keys(previousCategoryProducts)
          ]);
          
          const products = Array.from(allProducts).map(key => {
            const currentProd = currentCategoryProducts[key] || { antal: 0, omsattning: 0, artikelnr: '', beskrivning: '' };
            const previousProd = previousCategoryProducts[key] || { antal: 0, omsattning: 0 };
            
            const prodOmsChange = currentProd.omsattning - previousProd.omsattning;
            const prodOmsChangePercent = previousProd.omsattning > 0 
              ? ((prodOmsChange / previousProd.omsattning) * 100) 
              : (currentProd.omsattning > 0 ? 100 : 0);
            
            const prodAntalChange = currentProd.antal - previousProd.antal;
            const prodAntalChangePercent = previousProd.antal > 0 
              ? ((prodAntalChange / previousProd.antal) * 100) 
              : (currentProd.antal > 0 ? 100 : 0);
            
            return {
              artikelnr: currentProd.artikelnr || previousProd.artikelnr,
              beskrivning: currentProd.beskrivning || previousProd.beskrivning,
              currentAntal: currentProd.antal,
              previousAntal: previousProd.antal,
              antalChange: prodAntalChange,
              antalChangePercent: prodAntalChangePercent,
              currentOmsattning: currentProd.omsattning,
              previousOmsattning: previousProd.omsattning,
              omsattningChange: prodOmsChange,
              omsattningChangePercent: prodOmsChangePercent
            };
          }).sort((a, b) => Math.abs(b.omsattningChange) - Math.abs(a.omsattningChange));
          
          return {
            category: cat,
            current: currentCat,
            previous: previousCat,
            omsattningChange: catOmsChange,
            omsattningChangePercent: catOmsChangePercent,
            antalChange: catAntalChange,
            antalChangePercent: catAntalChangePercent,
            products
          };
        }).sort((a, b) => Math.abs(b.omsattningChange) - Math.abs(a.omsattningChange));
        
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
      }).sort((a, b) => Math.abs(b.omsattningChange) - Math.abs(a.omsattningChange));
      
      return {
        manufacturer,
        currentTotal,
        previousTotal,
        omsattningChange,
        omsattningChangePercent,
        antalChange,
        antalChangePercent,
        dataSources: dataSourceComparison,
        productGroups: productGroupComparison,
        hasData: currentTotal.omsattning > 0 || previousTotal.omsattning > 0
      };
    }).filter(item => item.hasData)
      .sort((a, b) => Math.abs(b.omsattningChange) - Math.abs(a.omsattningChange));
    
    setAnalysis({
      currentYear,
      previousYear,
      manufacturers: results
    });
    
    setLoading(false);
  };

  if (loading || !analysis) {
    return <div className="loading">Analyserar strategiska tillverkare...</div>;
  }

  const getChangeIcon = (change) => {
    if (change > 5) return '📈';
    if (change < -5) return '📉';
    return '➡️';
  };

  const getChangeClass = (change) => {
    if (change > 5) return 'positive-change';
    if (change < -5) return 'negative-change';
    return 'neutral-change';
  };

  const toggleDataSource = (manufacturer) => {
    const key = manufacturer;
    setExpandedDataSources(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const toggleProductGroup = (manufacturer, productGroup) => {
    const key = `${manufacturer}_${productGroup}`;
    setExpandedGroups(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const toggleCategory = (manufacturer, productGroup, category) => {
    const key = `${manufacturer}_${productGroup}_${category}`;
    setExpandedCategories(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const toggleProductList = (manufacturer, productGroup, category) => {
    const key = `${manufacturer}_${productGroup}_${category}`;
    setExpandedProducts(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const exportToExcel = (manufacturerData) => {
    // Skapa workbook
    const wb = XLSX.utils.book_new();
    
    // Skapa översiktsblad med sammanfattning
    const summaryData = [
      ['Tillverkare', manufacturerData.manufacturer],
      ['Period', `${analysis.currentYear} vs ${analysis.previousYear}`],
      [''],
      ['Sammanfattning'],
      ['', `${analysis.currentYear}`, `${analysis.previousYear}`, 'Förändring', 'Förändring %'],
      [
        'Omsättning (SEK)', 
        manufacturerData.currentTotal.omsattning,
        manufacturerData.previousTotal.omsattning,
        manufacturerData.omsattningChange,
        manufacturerData.omsattningChangePercent.toFixed(1) + '%'
      ],
      [
        'Antal produkter',
        manufacturerData.currentTotal.antal,
        manufacturerData.previousTotal.antal,
        manufacturerData.antalChange,
        manufacturerData.antalChangePercent.toFixed(1) + '%'
      ],
      [''],
      ['Produktgrupper', `${analysis.currentYear}`, `${analysis.previousYear}`, 'Förändring', 'Förändring %']
    ];
    
    // Lägg till produktgruppssammanfattning
    manufacturerData.productGroups.forEach(group => {
      summaryData.push([
        group.productGroup,
        group.current.omsattning,
        group.previous.omsattning,
        group.omsattningChange,
        group.omsattningChangePercent.toFixed(1) + '%'
      ]);
      
      // Lägg till kategorier under varje produktgrupp (indenterad)
      group.categories.forEach(cat => {
        summaryData.push([
          `  → ${cat.category}`,
          cat.current.omsattning,
          cat.previous.omsattning,
          cat.omsattningChange,
          cat.omsattningChangePercent.toFixed(1) + '%'
        ]);
      });
      
      summaryData.push(['']); // Tom rad mellan produktgrupper
    });
    
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, 'Översikt');
    
    // Skapa ett blad för alla produkter (kombinerat)
    const allProductsData = [
      [
        'Produktgrupp',
        'Kategori',
        'Artikelnr',
        'Beskrivning',
        `Antal ${analysis.currentYear}`,
        `Antal ${analysis.previousYear}`,
        'Antal Förändring',
        'Antal Förändring %',
        `Omsättning ${analysis.currentYear}`,
        `Omsättning ${analysis.previousYear}`,
        'Omsättning Förändring',
        'Omsättning Förändring %'
      ]
    ];
    
    manufacturerData.productGroups.forEach(group => {
      group.categories.forEach(cat => {
        cat.products.forEach(product => {
          allProductsData.push([
            group.productGroup,
            cat.category,
            product.artikelnr,
            product.beskrivning,
            product.currentAntal,
            product.previousAntal,
            product.antalChange,
            product.antalChangePercent.toFixed(1) + '%',
            product.currentOmsattning,
            product.previousOmsattning,
            product.omsattningChange,
            product.omsattningChangePercent.toFixed(1) + '%'
          ]);
        });
      });
    });
    
    const wsAllProducts = XLSX.utils.aoa_to_sheet(allProductsData);
    
    // Sätt kolumnbredder
    wsAllProducts['!cols'] = [
      { wch: 25 }, // Produktgrupp
      { wch: 30 }, // Kategori
      { wch: 15 }, // Artikelnr
      { wch: 50 }, // Beskrivning
      { wch: 12 }, // Antal nuvarande
      { wch: 12 }, // Antal föregående
      { wch: 15 }, // Antal förändring
      { wch: 15 }, // Antal förändring %
      { wch: 15 }, // Omsättning nuvarande
      { wch: 15 }, // Omsättning föregående
      { wch: 18 }, // Omsättning förändring
      { wch: 18 }  // Omsättning förändring %
    ];
    
    XLSX.utils.book_append_sheet(wb, wsAllProducts, 'Alla Produkter');
    
    // Skapa separata blad per produktgrupp och kategori
    const usedSheetNames = new Set(['Översikt', 'Alla Produkter']);
    let sheetCounter = 1;
    
    manufacturerData.productGroups.forEach(group => {
      group.categories.forEach(cat => {
        const categoryData = [
          ['Produktgrupp', group.productGroup],
          ['Kategori', cat.category],
          [''],
          [
            'Artikelnr',
            'Beskrivning',
            `Antal ${analysis.currentYear}`,
            `Antal ${analysis.previousYear}`,
            'Antal Förändring',
            'Antal Förändring %',
            `Omsättning ${analysis.currentYear}`,
            `Omsättning ${analysis.previousYear}`,
            'Omsättning Förändring',
            'Omsättning Förändring %'
          ]
        ];
        
        cat.products.forEach(product => {
          categoryData.push([
            product.artikelnr,
            product.beskrivning,
            product.currentAntal,
            product.previousAntal,
            product.antalChange,
            product.antalChangePercent.toFixed(1) + '%',
            product.currentOmsattning,
            product.previousOmsattning,
            product.omsattningChange,
            product.omsattningChangePercent.toFixed(1) + '%'
          ]);
        });
        
        const wsCategory = XLSX.utils.aoa_to_sheet(categoryData);
        
        // Begränsa bladnamn till 31 tecken (Excel-begränsning)
        // Format: "ProdGrp - Cat"
        let sheetName = `${group.productGroup.substring(0, 12)} - ${cat.category.substring(0, 15)}`;
        sheetName = sheetName.substring(0, 31);
        // Ta bort ogiltiga tecken
        sheetName = sheetName.replace(/[:\\\/\?\*\[\]]/g, '_');
        
        // Om bladnamnet redan finns, lägg till räknare
        let finalSheetName = sheetName;
        while (usedSheetNames.has(finalSheetName)) {
          const suffix = `_${sheetCounter}`;
          finalSheetName = sheetName.substring(0, 31 - suffix.length) + suffix;
          sheetCounter++;
        }
        usedSheetNames.add(finalSheetName);
        
        XLSX.utils.book_append_sheet(wb, wsCategory, finalSheetName);
      });
    });
    
    // Spara filen
    const fileName = `${manufacturerData.manufacturer}_${analysis.currentYear}_vs_${analysis.previousYear}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  return (
    <div className="strategic-analysis">
      <h2>🎯 Strategisk Tillverkaranalys</h2>
      <p className="analysis-subtitle">
        Jämförelse mellan {analysis.currentYear} och {analysis.previousYear}
      </p>
      
      {analysis.manufacturers.map((mfr, index) => (
        <div key={mfr.manufacturer} className="manufacturer-analysis-card">
          <div className="manufacturer-header">
            <div className="manufacturer-title-row">
              <div className="manufacturer-title">
                <span className="rank-badge">#{index + 1}</span>
                <h3>{mfr.manufacturer}</h3>
              </div>
              <button 
                className="export-button"
                onClick={() => exportToExcel(mfr)}
                title="Exportera till Excel"
              >
                📥 Exportera Excel
              </button>
            </div>
            <div className="manufacturer-summary">
              <div className="summary-item">
                <span className="label">Total Omsättning</span>
                <div className="value-with-change">
                  <span className="current-value">
                    {mfr.currentTotal.omsattning.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr
                  </span>
                  <span className={`change-badge ${getChangeClass(mfr.omsattningChangePercent)}`}>
                    {getChangeIcon(mfr.omsattningChangePercent)}
                    {mfr.omsattningChangePercent > 0 ? '+' : ''}
                    {mfr.omsattningChangePercent.toFixed(1)}%
                  </span>
                </div>
              </div>
              <div className="summary-item">
                <span className="label">Totalt Antal produkter</span>
                <div className="value-with-change">
                  <span className="current-value">
                    {mfr.currentTotal.antal.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st
                  </span>
                  <span className={`change-badge ${getChangeClass(mfr.antalChangePercent)}`}>
                    {getChangeIcon(mfr.antalChangePercent)}
                    {mfr.antalChangePercent > 0 ? '+' : ''}
                    {mfr.antalChangePercent.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Datakälla-uppdelning */}
          <details className="data-source-breakdown" open>
            <summary className="data-source-summary">
              📊 Uppdelning per datakälla
            </summary>
            <div className="data-sources-container">
              {mfr.dataSources.map((ds) => (
                <div key={ds.source} className="data-source-section">
                  <h4 className="data-source-title">
                    {ds.source === 'DigitalWorkplace' ? '💻 Digital Workplace' : '☁️ Hybrid Platforms'}
                  </h4>
                  <div className="manufacturer-summary">
                    <div className="summary-item">
                      <span className="label">Omsättning</span>
                      <div className="value-with-change">
                        <span className="current-value">
                          {ds.current.omsattning.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr
                        </span>
                        <span className={`change-badge ${getChangeClass(ds.omsattningChangePercent)}`}>
                          {getChangeIcon(ds.omsattningChangePercent)}
                          {ds.omsattningChangePercent > 0 ? '+' : ''}
                          {ds.omsattningChangePercent.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <div className="summary-item">
                      <span className="label">Antal produkter</span>
                      <div className="value-with-change">
                        <span className="current-value">
                          {ds.current.antal.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st
                        </span>
                        <span className={`change-badge ${getChangeClass(ds.antalChangePercent)}`}>
                          {getChangeIcon(ds.antalChangePercent)}
                          {ds.antalChangePercent > 0 ? '+' : ''}
                          {ds.antalChangePercent.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </details>
          
          <details className="category-details-dropdown">
            <summary className="category-summary">
              📊 Visa produktgruppsanalys ({mfr.productGroups.length} produktgrupper)
            </summary>
            <div className="category-breakdown-table">
              <table>
                <thead>
                  <tr>
                    <th>Produktgrupp / Kategori</th>
                    <th>Omsättning {analysis.currentYear}</th>
                    <th>Förändring</th>
                    <th>Antal {analysis.currentYear}</th>
                    <th>Förändring</th>
                  </tr>
                </thead>
                <tbody>
                  {mfr.productGroups.map((group) => {
                    const groupKey = `${mfr.manufacturer}_${group.productGroup}`;
                    const isGroupExpanded = expandedGroups[groupKey];
                    
                    return (
                      <React.Fragment key={group.productGroup}>
                        {/* Produktgrupp rad */}
                        <tr className={`product-group-row ${getChangeClass(group.omsattningChangePercent)}`}>
                          <td 
                            className="product-group-name clickable" 
                            onClick={() => toggleProductGroup(mfr.manufacturer, group.productGroup)}
                            title="Klicka för att expandera kategorier"
                          >
                            <span className="expand-icon">{isGroupExpanded ? '▼' : '▶'}</span>
                            <strong>{group.productGroup}</strong>
                            <span className="category-count">({group.categories.length} kategorier)</span>
                          </td>
                          <td className="number-value">
                            <strong>{group.current.omsattning.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr</strong>
                            <div className="previous-value">
                              ({group.previous.omsattning.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr)
                            </div>
                          </td>
                          <td className={`change-cell ${getChangeClass(group.omsattningChangePercent)}`}>
                            <strong>
                              {getChangeIcon(group.omsattningChangePercent)}
                              {group.omsattningChangePercent > 0 ? '+' : ''}
                              {group.omsattningChangePercent.toFixed(1)}%
                            </strong>
                          </td>
                          <td className="number-value">
                            <strong>{group.current.antal.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st</strong>
                            <div className="previous-value">
                              ({group.previous.antal.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st)
                            </div>
                          </td>
                          <td className={`change-cell ${getChangeClass(group.antalChangePercent)}`}>
                            <strong>
                              {getChangeIcon(group.antalChangePercent)}
                              {group.antalChangePercent > 0 ? '+' : ''}
                              {group.antalChangePercent.toFixed(1)}%
                            </strong>
                          </td>
                        </tr>
                        
                        {/* Kategorier under produktgrupp */}
                        {isGroupExpanded && group.categories.map((cat) => {
                          const categoryKey = `${mfr.manufacturer}_${group.productGroup}_${cat.category}`;
                          const isCategoryExpanded = expandedCategories[categoryKey];
                          const productKey = `${mfr.manufacturer}_${group.productGroup}_${cat.category}`;
                          const isProductExpanded = expandedProducts[productKey];
                          
                          return (
                            <React.Fragment key={cat.category}>
                              {/* Kategori rad */}
                              <tr className={`category-row ${getChangeClass(cat.omsattningChangePercent)}`}>
                                <td 
                                  className="category-name clickable indent-1" 
                                  onClick={() => toggleProductList(mfr.manufacturer, group.productGroup, cat.category)}
                                  title="Klicka för att visa produkter"
                                >
                                  <span className="expand-icon">{isProductExpanded ? '▼' : '▶'}</span>
                                  {cat.category}
                                  <span className="product-count">({cat.products.length} produkter)</span>
                                </td>
                                <td className="number-value">
                                  {cat.current.omsattning.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr
                                  <div className="previous-value">
                                    ({cat.previous.omsattning.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr)
                                  </div>
                                </td>
                                <td className={`change-cell ${getChangeClass(cat.omsattningChangePercent)}`}>
                                  {getChangeIcon(cat.omsattningChangePercent)}
                                  {cat.omsattningChangePercent > 0 ? '+' : ''}
                                  {cat.omsattningChangePercent.toFixed(1)}%
                                </td>
                                <td className="number-value">
                                  {cat.current.antal.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st
                                  <div className="previous-value">
                                    ({cat.previous.antal.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st)
                                  </div>
                                </td>
                                <td className={`change-cell ${getChangeClass(cat.antalChangePercent)}`}>
                                  {getChangeIcon(cat.antalChangePercent)}
                                  {cat.antalChangePercent > 0 ? '+' : ''}
                                  {cat.antalChangePercent.toFixed(1)}%
                                </td>
                              </tr>
                              
                              {/* Produkter under kategori */}
                              {isProductExpanded && cat.products.length > 0 && (
                                <tr className="product-details-row">
                                  <td colSpan="5">
                                    <div className="product-list">
                                      <h4>📦 Produkter i {cat.category} - Jämförelse mot {analysis.previousYear}</h4>
                                      <table className="product-table">
                                        <thead>
                                          <tr>
                                            <th>Artikelnr</th>
                                            <th>Beskrivning</th>
                                            <th>Antal {analysis.currentYear}</th>
                                            <th>Förändring</th>
                                            <th>Omsättning {analysis.currentYear}</th>
                                            <th>Förändring</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {cat.products.slice(0, 50).map((product, idx) => (
                                            <tr key={idx} className={getChangeClass(product.omsattningChangePercent)}>
                                              <td className="artikelnr">{product.artikelnr}</td>
                                              <td className="beskrivning">{product.beskrivning}</td>
                                              <td className="antal-cell">
                                                {product.currentAntal.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st
                                                <div className="previous-value">
                                                  ({product.previousAntal.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st)
                                                </div>
                                              </td>
                                              <td className={`change-cell ${getChangeClass(product.antalChangePercent)}`}>
                                                {getChangeIcon(product.antalChangePercent)}
                                                {product.antalChangePercent > 0 ? '+' : ''}
                                                {product.antalChangePercent.toFixed(1)}%
                                                <div className="change-absolute">
                                                  ({product.antalChange > 0 ? '+' : ''}{product.antalChange.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} st)
                                                </div>
                                              </td>
                                              <td className="omsattning-cell">
                                                {product.currentOmsattning.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr
                                                <div className="previous-value">
                                                  ({product.previousOmsattning.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr)
                                                </div>
                                              </td>
                                              <td className={`change-cell ${getChangeClass(product.omsattningChangePercent)}`}>
                                                {getChangeIcon(product.omsattningChangePercent)}
                                                {product.omsattningChangePercent > 0 ? '+' : ''}
                                                {product.omsattningChangePercent.toFixed(1)}%
                                                <div className="change-absolute">
                                                  ({product.omsattningChange > 0 ? '+' : ''}{product.omsattningChange.toLocaleString('sv-SE', { maximumFractionDigits: 0 })} kr)
                                                </div>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                      {cat.products.length > 50 && (
                                        <div className="products-limited-notice">
                                          Visar top 50 av {cat.products.length} produkter
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      ))}
    </div>
  );
};

export default StrategicAnalysis;
