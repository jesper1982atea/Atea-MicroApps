import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import YearComparison from './YearComparison';
import ManufacturerRanking from './ManufacturerRanking';
import ProfitabilityRanking from './ProfitabilityRanking';
import StrategicAnalysis from './StrategicAnalysis';
import ProductGroupRanking from './ProductGroupRanking';
import CategoryComparison from './CategoryComparison';
import AppleCRTAnalysis from './AppleCRTAnalysis';
import CategoryCRTAnalysis from './CategoryCRTAnalysis';
import AppleBusinessPresentation from './AppleBusinessPresentation';
import { exportYearlyPPTX } from './PPTXExport';

const COLORS = ['#00a758', '#008647', '#00c46a', '#00855d', '#00d67d', '#006b45', '#00e88f', '#005a37', '#33b876', '#4dc98a'];

const DATA_SOURCES = ['DigitalWorkplace', 'HybridPlattforms'];

function App() {
  const [yearData, setYearData] = useState(null); // Data för valt år
  const [comparisonYearData, setComparisonYearData] = useState(null); // Data för föregående år (för jämförelse)
  const [metadata, setMetadata] = useState(null); // Metadata om alla år
  const [selectedDataSources, setSelectedDataSources] = useState(['DigitalWorkplace', 'HybridPlattforms']); // Båda som default
  const [categories, setCategories] = useState([]);
  const [manufacturers, setManufacturers] = useState([]);
  const [productGroups, setProductGroups] = useState([]);
  const [productCategories, setProductCategories] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]); // Tom array = inga kategorier
  const [categorySearchTerm, setCategorySearchTerm] = useState('');
  const [selectedManufacturers, setSelectedManufacturers] = useState([]);
  const [manufacturerSearchTerm, setManufacturerSearchTerm] = useState('');
  const [selectedProductGroups, setSelectedProductGroups] = useState([]);
  const [productGroupSearchTerm, setProductGroupSearchTerm] = useState('');
  const [selectedProductCategories, setSelectedProductCategories] = useState([]);
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedMonths, setSelectedMonths] = useState([]); // Tom array = alla månader
  const [metric, setMetric] = useState('omsattning'); // 'omsattning' eller 'antal'
  const [viewType, setViewType] = useState('pie'); // 'pie', 'bar', 'table'
  const [loading, setLoading] = useState(true);
  const [loadingYear, setLoadingYear] = useState(false);
  const [loadingComparison, setLoadingComparison] = useState(false);
  const [exportingPPTX, setExportingPPTX] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const [availableYears, setAvailableYears] = useState([]);
  const [availableMonths, setAvailableMonths] = useState([]);

  // Ladda metadata vid start
  useEffect(() => {
    loadMetadata();
  }, []);

  // Ladda årsdata när år eller datakällor ändras
  useEffect(() => {
    if (selectedYear && selectedDataSources.length > 0) {
      loadYearData(selectedYear);
    }
  }, [selectedYear, selectedDataSources]);

  // Ladda föregående år när comparison, strategic eller categorycomp-vyn väljs
  useEffect(() => {
    if ((viewType === 'comparison' || viewType === 'strategic' || viewType === 'categorycomp') && selectedYear) {
      const previousYear = String(parseInt(selectedYear) - 1);
      if (availableYears.includes(previousYear) && !comparisonYearData) {
        loadComparisonYear(previousYear);
      }
    }
  }, [viewType, selectedYear, availableYears]);

  const loadMetadata = async () => {
    try {
      // Ladda metadata från alla datakällor
      const metadataPromises = selectedDataSources.map(async (source) => {
        try {
          const response = await fetch(`/data/${source}/metadata.json`);
          if (response.ok) {
            const meta = await response.json();
            return { source, meta };
          }
          return null;
        } catch (error) {
          console.warn(`Kunde inte ladda metadata för ${source}:`, error);
          return null;
        }
      });
      
      const results = await Promise.all(metadataPromises);
      const validResults = results.filter(r => r !== null);
      
      if (validResults.length === 0) {
        console.error('Inga datakällor tillgängliga');
        setLoading(false);
        return;
      }
      
      // Kombinera alla år från alla källor
      const allYears = new Set();
      validResults.forEach(({ meta }) => {
        Object.keys(meta).forEach(year => allYears.add(year));
      });
      
      const years = Array.from(allYears).sort();
      setAvailableYears(years);
      
      // Spara all metadata för senare användning
      const combinedMetadata = {};
      validResults.forEach(({ source, meta }) => {
        combinedMetadata[source] = meta;
      });
      setMetadata(combinedMetadata);
      
      if (years.length > 0) {
        const latestYear = years[years.length - 1];
        setSelectedYear(latestYear);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Fel vid inläsning av metadata:', error);
      setLoading(false);
    }
  };

  const loadYearData = async (year) => {
    setLoadingYear(true);
    setComparisonYearData(null); // Rensa föregående jämförelsedata
    try {
      // Ladda data från alla valda källor
      const dataPromises = selectedDataSources.map(async (source) => {
        try {
          const response = await fetch(`/data/${source}/sales-${year}.json`);
          if (response.ok) {
            const data = await response.json();
            return { source, data };
          }
          return null;
        } catch (error) {
          console.warn(`Kunde inte ladda data för ${source} ${year}:`, error);
          return null;
        }
      });
      
      const results = await Promise.all(dataPromises);
      const validResults = results.filter(r => r !== null);
      
      if (validResults.length === 0) {
        console.error('Ingen data kunde laddas');
        setLoadingYear(false);
        return;
      }
      
      // Kombinera data från alla källor
      const combinedData = {};
      const allMonths = new Set();
      
      validResults.forEach(({ data }) => {
        Object.keys(data).forEach(month => {
          allMonths.add(month);
          if (!combinedData[month]) {
            combinedData[month] = [];
          }
          combinedData[month].push(...data[month]);
        });
      });
      
      setYearData(combinedData);
      
      const months = Array.from(allMonths).sort();
      setAvailableMonths(months);
      setSelectedMonths([]); // Alla månader som default
      
      // Uppdatera kategorier och tillverkare
      const allRows = Object.values(combinedData).flat();
      
      const uniqueCategories = [...new Set(allRows.map(row => row.CatLevel_Id4))].filter(Boolean).sort();
      setCategories(uniqueCategories);
      setSelectedCategories([]); // Reset till alla kategorier
      
      const uniqueManufacturers = [...new Set(allRows.map(row => row.MfrName))].filter(Boolean).sort();
      setManufacturers(uniqueManufacturers);
      setSelectedManufacturers([]);
      
      const uniqueProductGroups = [...new Set(allRows.map(row => row.UnderProduktgrupp))].filter(Boolean).sort();
      setProductGroups(uniqueProductGroups);
      setSelectedProductGroups([]);
      
      const uniqueProductCategories = [...new Set(allRows.map(row => row.ProduktKategori))].filter(Boolean).sort();
      setProductCategories(uniqueProductCategories);
      setSelectedProductCategories([]);
      
      setLoadingYear(false);
    } catch (error) {
      console.error('Fel vid inläsning av årsdata:', error);
      setLoadingYear(false);
    }
  };

  const loadComparisonYear = async (year) => {
    if (loadingComparison) return;
    
    setLoadingComparison(true);
    try {
      // Ladda data från alla valda källor
      const dataPromises = selectedDataSources.map(async (source) => {
        try {
          const response = await fetch(`/data/${source}/sales-${year}.json`);
          if (response.ok) {
            const data = await response.json();
            return { source, data };
          }
          return null;
        } catch (error) {
          console.warn(`Kunde inte ladda jämförelsedata för ${source} ${year}:`, error);
          return null;
        }
      });
      
      const results = await Promise.all(dataPromises);
      const validResults = results.filter(r => r !== null);
      
      if (validResults.length === 0) {
        console.error('Ingen jämförelsedata kunde laddas');
        setLoadingComparison(false);
        return;
      }
      
      // Kombinera data från alla källor
      const combinedData = {};
      
      validResults.forEach(({ data }) => {
        Object.keys(data).forEach(month => {
          if (!combinedData[month]) {
            combinedData[month] = [];
          }
          combinedData[month].push(...data[month]);
        });
      });
      
      setComparisonYearData(combinedData);
      setLoadingComparison(false);
    } catch (error) {
      console.error('Fel vid inläsning av jämförelsedata:', error);
      setLoadingComparison(false);
    }
  };

  const getCurrentYearData = () => {
    if (!yearData) return [];
    
    const monthsToInclude = selectedMonths.length > 0 ? selectedMonths : Object.keys(yearData);
    
    // Kombinera data från valda månader
    let combinedData = [];
    monthsToInclude.forEach(month => {
      if (yearData[month]) {
        combinedData = [...combinedData, ...yearData[month]];
      }
    });
    
    return combinedData;
  };

  const getFilteredData = () => {
    const yearData = getCurrentYearData();
    let filtered = yearData;
    
    // Filtrera på valda kategorier (endast om kategorier är valda)
    if (selectedCategories.length > 0) {
      filtered = filtered.filter(row => selectedCategories.includes(row.CatLevel_Id4));
    } else {
      // Om inga kategorier är valda, returnera tom array
      return [];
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

  // Filtrerad data för ranking-vyer (tillåter tom kategorifiltrering)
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

  const calculateShareOfWallet = () => {
    const filteredData = getFilteredData();
    const manufacturerData = {};

    filteredData.forEach(row => {
      const manufacturer = row.MfrName || 'Okänd';
      const value = metric === 'omsattning' 
        ? (parseFloat(row.RadbeloppSEK) || 0)
        : (parseFloat(row.Antal) || 1);
      
      if (!manufacturerData[manufacturer]) {
        manufacturerData[manufacturer] = 0;
      }
      manufacturerData[manufacturer] += value;
    });

    const total = Object.values(manufacturerData).reduce((sum, val) => sum + val, 0);
    
    const chartData = Object.entries(manufacturerData)
      .map(([name, value]) => ({
        name,
        value,
        percentage: total > 0 ? ((value / total) * 100).toFixed(2) : 0
      }))
      .sort((a, b) => b.value - a.value);

    return chartData;
  };

  const handleManufacturerToggle = (manufacturer) => {
    setSelectedManufacturers(prev => {
      if (prev.includes(manufacturer)) {
        return prev.filter(m => m !== manufacturer);
      } else {
        return [...prev, manufacturer];
      }
    });
  };

  const handleCategoryToggle = (category) => {
    setSelectedCategories(prev => {
      if (prev.includes(category)) {
        return prev.filter(c => c !== category);
      } else {
        return [...prev, category];
      }
    });
  };

  const handleProductGroupToggle = (group) => {
    setSelectedProductGroups(prev => {
      const isRemoving = prev.includes(group);
      const newProductGroups = isRemoving 
        ? prev.filter(g => g !== group)
        : [...prev, group];
      
      // Hitta kategorier som hör till denna produktgrupp
      const allData = getCurrentYearData();
      const categoriesInGroup = [...new Set(
        allData
          .filter(row => row.UnderProduktgrupp === group && row.CatLevel_Id4)
          .map(row => row.CatLevel_Id4)
      )];
      
      // Uppdatera valda kategorier
      if (isRemoving) {
        // Ta bort kategorier som ENDAST finns i denna produktgrupp
        setSelectedCategories(prevCats => {
          // Hitta vilka kategorier som finns i andra valda produktgrupper
          const categoriesInOtherGroups = new Set();
          newProductGroups.forEach(pg => {
            allData
              .filter(row => row.UnderProduktgrupp === pg && row.CatLevel_Id4)
              .forEach(row => categoriesInOtherGroups.add(row.CatLevel_Id4));
          });
          
          // Behåll kategorier som finns i andra produktgrupper ELLER som användaren valt manuellt
          return prevCats.filter(cat => 
            categoriesInOtherGroups.has(cat) || !categoriesInGroup.includes(cat)
          );
        });
      } else {
        // Lägg till alla kategorier från denna produktgrupp
        setSelectedCategories(prevCats => {
          const newCats = [...new Set([...prevCats, ...categoriesInGroup])];
          return newCats;
        });
      }
      
      return newProductGroups;
    });
  };

  const handleSelectAllManufacturers = () => {
    if (selectedManufacturers.length === manufacturers.length) {
      setSelectedManufacturers([]);
    } else {
      setSelectedManufacturers([...manufacturers]);
    }
  };

  const handleSelectAllCategories = () => {
    if (selectedCategories.length === categories.length) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories([...categories]);
    }
  };

  const handleSelectAllProductGroups = () => {
    if (selectedProductGroups.length === productGroups.length) {
      setSelectedProductGroups([]);
    } else {
      setSelectedProductGroups([...productGroups]);
    }
  };

  const handleProductCategoryToggle = (category) => {
    setSelectedProductCategories(prev => {
      if (prev.includes(category)) {
        return prev.filter(c => c !== category);
      } else {
        return [...prev, category];
      }
    });
  };

  const handleSelectAllProductCategories = () => {
    if (selectedProductCategories.length === productCategories.length) {
      setSelectedProductCategories([]);
    } else {
      setSelectedProductCategories([...productCategories]);
    }
  };

  const handleSelectCommonCategories = () => {
    const commonKeywords = ['computer', 'laptop', 'printer', 'phone', 'keyboard', 'mouse', 'screen', 'monitor'];
    const commonCats = categories.filter(cat => 
      commonKeywords.some(keyword => cat.toLowerCase().includes(keyword))
    );
    setSelectedCategories(commonCats);
  };

  const getFilteredCategories = () => {
    if (!categorySearchTerm) return categories;
    return categories.filter(cat => 
      cat.toLowerCase().includes(categorySearchTerm.toLowerCase())
    );
  };

  const getFilteredManufacturers = () => {
    if (!manufacturerSearchTerm) return manufacturers;
    return manufacturers.filter(mfr => 
      mfr.toLowerCase().includes(manufacturerSearchTerm.toLowerCase())
    );
  };

  const getFilteredProductGroups = () => {
    if (!productGroupSearchTerm) return productGroups;
    return productGroups.filter(group => 
      group.toLowerCase().includes(productGroupSearchTerm.toLowerCase())
    );
  };

  const handleExportPPTX = async () => {
    if (!selectedYear || !yearData) {
      console.error('Välj ett år och vänta tills data har laddats.');
      return;
    }

    setExportingPPTX(true);
    setExportStatus('Förbereder export...');
    
    try {
      // Hämta all data (alla månader, alla källor)
      const currentYearFullData = Object.values(yearData).flat();
      setExportStatus(`Laddar ${selectedYear} data... (${currentYearFullData.length.toLocaleString('sv-SE')} rader)`);
      
      // Ladda föregående år om det inte finns
      let previousYearFullData = [];
      const previousYear = String(parseInt(selectedYear) - 1);
      
      if (comparisonYearData) {
        // Använd befintlig data
        previousYearFullData = Object.values(comparisonYearData).flat();
        setExportStatus(`Data för ${previousYear} redan laddad (${previousYearFullData.length.toLocaleString('sv-SE')} rader)`);
      } else if (availableYears.includes(previousYear)) {
        // Ladda föregående år
        setExportStatus(`Laddar ${previousYear} data...`);
        
        // Ladda data från alla valda källor
        const dataPromises = selectedDataSources.map(async (source) => {
          try {
            const response = await fetch(`/data/${source}/sales-${previousYear}.json`);
            if (response.ok) {
              const data = await response.json();
              return { source, data };
            }
            return null;
          } catch (error) {
            console.warn(`Kunde inte ladda ${source} ${previousYear}:`, error);
            return null;
          }
        });

        const results = await Promise.all(dataPromises);
        
        // Kombinera data från alla källor
        const combinedData = {};
        results.forEach(result => {
          if (result && result.data) {
            Object.entries(result.data).forEach(([month, data]) => {
              if (!combinedData[month]) {
                combinedData[month] = [];
              }
              combinedData[month].push(...data);
            });
          }
        });
        
        previousYearFullData = Object.values(combinedData).flat();
        setExportStatus(`${previousYear} data laddad (${previousYearFullData.length.toLocaleString('sv-SE')} rader)`);
      }

      setExportStatus('Genererar PowerPoint...');
      const fileName = await exportYearlyPPTX(
        parseInt(selectedYear),
        currentYearFullData,
        previousYearFullData
      );

      setExportStatus(`✅ Klar! ${fileName}`);
      setTimeout(() => setExportStatus(''), 3000);
      
      console.log(`PowerPoint-presentation skapad: ${fileName}`);
    } catch (error) {
      console.error('Fel vid export:', error);
      setExportStatus(`❌ Fel: ${error.message}`);
      setTimeout(() => setExportStatus(''), 5000);
    } finally {
      setExportingPPTX(false);
    }
  };

  const handleSelectStrategicManufacturers = () => {
    const strategic = [
      'Apple', 
      'Microsoft', 
      'Cisco', 
      'Dell', 
      'Hewlett Packard Enterprise', // HPE
      'HP Inc', // HP
      'IBM', 
      'Lenovo', 
      'VMware',
      'Broadcom' // VMware är nu Broadcom
    ];
    
    // Hitta tillverkare som innehåller de strategiska namnen (för att hantera variationer)
    const strategicInData = manufacturers.filter(m => 
      strategic.some(s => 
        m.toLowerCase().includes(s.toLowerCase()) || 
        s.toLowerCase().includes(m.toLowerCase())
      )
    );
    setSelectedManufacturers(strategicInData);
  };

  const handleMonthToggle = (month) => {
    setSelectedMonths(prev => {
      if (prev.includes(month)) {
        return prev.filter(m => m !== month);
      } else {
        return [...prev, month];
      }
    });
  };

  const handleSelectAllMonths = () => {
    if (selectedMonths.length === availableMonths.length) {
      setSelectedMonths([]);
    } else {
      setSelectedMonths([...availableMonths]);
    }
  };

  const chartData = calculateShareOfWallet();

  const renderPieChart = () => {
    return (
      <>
        <ResponsiveContainer width="100%" height={500}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              outerRadius={200}
              innerRadius={80}
              fill="#8884d8"
              dataKey="value"
              paddingAngle={3}
              label={false}
            >
              {chartData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={COLORS[index % COLORS.length]}
                  stroke="#fff"
                  strokeWidth={3}
                />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value, name, props) => [
                `${props.payload.percentage}%`,
                name
              ]}
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.98)',
                border: '2px solid #00a758',
                borderRadius: '8px',
                padding: '12px',
                fontSize: '14px',
                fontWeight: '600'
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        
        <div className="chart-legend">
          {chartData.map((entry, index) => (
            <div key={entry.name} className="legend-item">
              <div 
                className="legend-color" 
                style={{ backgroundColor: COLORS[index % COLORS.length] }}
              ></div>
              <div className="legend-text">
                <span className="legend-name">{entry.name}</span>
                <span className="legend-percentage">{entry.percentage}%</span>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  };

  const renderBarChart = () => (
    <ResponsiveContainer width="100%" height={500}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" angle={-45} textAnchor="end" height={120} />
        <YAxis />
        <Tooltip formatter={(value, name, props) => [
          `${props.payload.percentage}%`,
          metric === 'omsattning' ? 'Omsättning' : 'Antal'
        ]} />
        <Legend />
        <Bar dataKey="percentage" fill="#00a758" name="Share of Wallet (%)" />
      </BarChart>
    </ResponsiveContainer>
  );

  const renderTable = () => (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>Tillverkare</th>
            <th>{metric === 'omsattning' ? 'Omsättning (SEK)' : 'Antal'}</th>
            <th>Share of Wallet (%)</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((row, index) => (
            <tr key={index}>
              <td>{row.name}</td>
              <td>{metric === 'omsattning' 
                ? row.value.toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                : row.value.toLocaleString('sv-SE')
              }</td>
              <td>{row.percentage}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (loading) {
    return <div className="loading">Laddar metadata...</div>;
  }

  if (loadingYear) {
    return (
      <div className="app">
        <div className="header">
          <h1>📊 Atea Share of Wallet Analys</h1>
          <p>Analysera tillverkares marknadsandelar baserat på försäljningsdata</p>
        </div>
        <div className="loading">Laddar data för {selectedYear}...</div>
      </div>
    );
  }

  if (!yearData) {
    return (
      <div className="app">
        <div className="header">
          <h1>📊 Atea Share of Wallet Analys</h1>
          <p>Analysera tillverkares marknadsandelar baserat på försäljningsdata</p>
        </div>
        <div className="loading">Välj ett år för att börja</div>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="header">
        <h1>📊 Atea Share of Wallet Analys</h1>
        <p>Analysera tillverkares marknadsandelar baserat på försäljningsdata</p>
      </div>

      <div className="controls">
        <div className="control-grid">
          <div className="control-group">
            <label htmlFor="year-select">Välj år:</label>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flexDirection: 'column' }}>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <select 
                  id="year-select"
                  value={selectedYear} 
                  onChange={(e) => setSelectedYear(e.target.value)}
                >
                  {availableYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
                <button
                  onClick={handleExportPPTX}
                  disabled={exportingPPTX || !yearData}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: exportingPPTX ? '#666' : '#00a758',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: exportingPPTX ? 'wait' : 'pointer',
                    fontSize: '14px',
                    fontWeight: 'bold',
                    opacity: (!yearData || exportingPPTX) ? 0.7 : 1
                  }}
                >
                  {exportingPPTX ? '⏳ Exporterar...' : '📊 Exportera PPTX'}
                </button>
              </div>
              {exportStatus && (
                <div style={{
                  padding: '6px 12px',
                  backgroundColor: exportStatus.includes('✅') ? '#e8f5e9' : exportStatus.includes('❌') ? '#ffebee' : '#f5f5f5',
                  color: exportStatus.includes('✅') ? '#2e7d32' : exportStatus.includes('❌') ? '#c62828' : '#666',
                  borderRadius: '4px',
                  fontSize: '12px',
                  fontStyle: 'italic',
                  maxWidth: '400px'
                }}>
                  {exportStatus}
                </div>
              )}
            </div>
          </div>

          <div className="control-group">
            <label>Datakällor:</label>
            <div className="data-source-selector">
              {DATA_SOURCES.map(source => (
                <label 
                  key={source} 
                  className={`data-source-chip ${selectedDataSources.includes(source) ? 'selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedDataSources.includes(source)}
                    onChange={() => {
                      if (selectedDataSources.includes(source)) {
                        // Förhindra att avmarkera alla
                        if (selectedDataSources.length > 1) {
                          setSelectedDataSources(selectedDataSources.filter(s => s !== source));
                        }
                      } else {
                        setSelectedDataSources([...selectedDataSources, source]);
                      }
                    }}
                  />
                  <span>{source}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="control-group">
            <label>Välj månader:</label>
            <div className="month-selector">
              <button 
                className="month-toggle-btn"
                onClick={handleSelectAllMonths}
              >
                {selectedMonths.length === 0 || selectedMonths.length === availableMonths.length 
                  ? 'Alla månader ✓' 
                  : `${selectedMonths.length} månader valda`}
              </button>
              <div className="month-chips">
                {availableMonths.map(month => (
                  <label 
                    key={month} 
                    className={`month-chip ${selectedMonths.length === 0 || selectedMonths.includes(month) ? 'selected' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedMonths.length === 0 || selectedMonths.includes(month)}
                      onChange={() => handleMonthToggle(month)}
                    />
                    <span>{month}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="control-group">
            <label>Mätmetod:</label>
            <div className="radio-group">
              <label>
                <input 
                  type="radio" 
                  value="omsattning" 
                  checked={metric === 'omsattning'} 
                  onChange={(e) => setMetric(e.target.value)}
                />
                Omsättning
              </label>
              <label>
                <input 
                  type="radio" 
                  value="antal" 
                  checked={metric === 'antal'} 
                  onChange={(e) => setMetric(e.target.value)}
                />
                Antal
              </label>
            </div>
          </div>
        </div>

        <div className="category-filter">
          <div className="filter-header">
            <label>Välj kategorier (CatLevel_Id4):</label>
            <div className="filter-buttons">
              <button 
                className="select-common-btn" 
                onClick={handleSelectCommonCategories}
              >
                🖥️ Vanliga
              </button>
              <button 
                className="select-all-btn" 
                onClick={handleSelectAllCategories}
              >
                {selectedCategories.length === categories.length 
                  ? 'Avmarkera alla' 
                  : 'Markera alla'}
              </button>
              {selectedCategories.length > 0 && (
                <button 
                  className="clear-btn" 
                  onClick={() => setSelectedCategories([])}
                >
                  🗑️ Rensa
                </button>
              )}
            </div>
          </div>
          <div className="category-search">
            <input 
              type="text" 
              placeholder="🔍 Sök kategorier (t.ex. 'computer', 'printer')..." 
              value={categorySearchTerm}
              onChange={(e) => setCategorySearchTerm(e.target.value)}
              className="category-search-input"
            />
          </div>
          <div className="category-chips">
            {getFilteredCategories().map(cat => (
              <label key={cat} className={`chip ${selectedCategories.includes(cat) ? 'selected' : ''}`}>
                <input
                  type="checkbox"
                  checked={selectedCategories.includes(cat)}
                  onChange={() => handleCategoryToggle(cat)}
                />
                <span>{cat}</span>
              </label>
            ))}
            {getFilteredCategories().length === 0 && (
              <div className="no-results">Inga kategorier matchar sökningen</div>
            )}
          </div>
          {selectedCategories.length > 0 && (
            <div className="selected-count">
              ✓ {selectedCategories.length} kategorier valda
            </div>
          )}
          {selectedCategories.length === 0 && (
            <div className="warning-message">
              ⚠️ Inga kategorier valda - välj kategorier för att se data
            </div>
          )}
        </div>

        <div className="manufacturer-filter">
          <div className="filter-header">
            <label>Välj tillverkare att jämföra:</label>
            <div className="filter-buttons">
              <button 
                className="select-strategic-btn" 
                onClick={handleSelectStrategicManufacturers}
              >
                📌 Strategiska
              </button>
              <button 
                className="select-all-btn" 
                onClick={handleSelectAllManufacturers}
              >
                {selectedManufacturers.length === manufacturers.length ? 'Avmarkera alla' : 'Markera alla'}
              </button>
              {selectedManufacturers.length > 0 && (
                <button 
                  className="clear-btn" 
                  onClick={() => setSelectedManufacturers([])}
                >
                  🗑️ Rensa
                </button>
              )}
            </div>
          </div>
          <div className="manufacturer-search">
            <input 
              type="text" 
              placeholder="🔍 Sök tillverkare (t.ex. 'HP', 'Dell', 'Lenovo')..." 
              value={manufacturerSearchTerm}
              onChange={(e) => setManufacturerSearchTerm(e.target.value)}
              className="manufacturer-search-input"
            />
          </div>
          <div className="manufacturer-chips">
            {getFilteredManufacturers().map(mfr => (
              <label key={mfr} className={`chip ${selectedManufacturers.includes(mfr) ? 'selected' : ''}`}>
                <input
                  type="checkbox"
                  checked={selectedManufacturers.includes(mfr)}
                  onChange={() => handleManufacturerToggle(mfr)}
                />
                <span>{mfr}</span>
              </label>
            ))}
            {getFilteredManufacturers().length === 0 && (
              <div className="no-results">Inga tillverkare matchar sökningen</div>
            )}
          </div>
          {selectedManufacturers.length > 0 && (
            <div className="selected-count">
              ✓ {selectedManufacturers.length} tillverkare valda
            </div>
          )}
        </div>

        <div className="product-group-filter">
          <div className="filter-header">
            <label>Välj produktgrupper (valfritt):</label>
            <div className="filter-buttons">
              <button 
                className="select-all-btn" 
                onClick={handleSelectAllProductGroups}
              >
                {selectedProductGroups.length === productGroups.length ? 'Avmarkera alla' : 'Markera alla'}
              </button>
              {selectedProductGroups.length > 0 && (
                <button 
                  className="clear-btn" 
                  onClick={() => {
                    setSelectedProductGroups([]);
                    setSelectedCategories([]);
                  }}
                >
                  🗑️ Rensa
                </button>
              )}
            </div>
          </div>
          <div style={{fontSize: '12px', color: '#666', marginBottom: '8px', fontStyle: 'italic'}}>
            💡 När du väljer en produktgrupp markeras motsvarande kategorier automatiskt
          </div>
          <div className="product-group-search">
            <input 
              type="text" 
              placeholder="🔍 Sök produktgrupp..." 
              value={productGroupSearchTerm}
              onChange={(e) => setProductGroupSearchTerm(e.target.value)}
              className="product-group-search-input"
            />
          </div>
          <div className="product-group-chips">
            {getFilteredProductGroups().map(group => (
              <label key={group} className={`chip ${selectedProductGroups.includes(group) ? 'selected' : ''}`}>
                <input
                  type="checkbox"
                  checked={selectedProductGroups.includes(group)}
                  onChange={() => handleProductGroupToggle(group)}
                />
                <span>{group}</span>
              </label>
            ))}
            {getFilteredProductGroups().length === 0 && (
              <div className="no-results">Inga produktgrupper matchar sökningen</div>
            )}
          </div>
          {selectedProductGroups.length > 0 && (
            <div className="selected-count">
              ✓ {selectedProductGroups.length} produktgrupper valda
              {selectedCategories.length > 0 && (
                <span style={{marginLeft: '10px', opacity: 0.7}}>
                  → {selectedCategories.length} kategorier automatiskt valda
                </span>
              )}
            </div>
          )}
        </div>

        <div className="product-group-filter">
          <div className="filter-header">
            <label>Välj produktkategori (valfritt):</label>
            <div className="filter-buttons">
              <button 
                className="select-all-btn" 
                onClick={handleSelectAllProductCategories}
              >
                {selectedProductCategories.length === productCategories.length ? 'Avmarkera alla' : 'Markera alla'}
              </button>
              {selectedProductCategories.length > 0 && (
                <button 
                  className="clear-btn" 
                  onClick={() => setSelectedProductCategories([])}
                >
                  🗑️ Rensa
                </button>
              )}
            </div>
          </div>
          <div style={{fontSize: '12px', color: '#666', marginBottom: '8px', fontStyle: 'italic'}}>
            💡 Filtrerar på "Produkt kategori" (t.ex. S:a, HÅRDVARA)
          </div>
          <div className="product-group-chips">
            {productCategories.map(category => (
              <label key={category} className={`chip ${selectedProductCategories.includes(category) ? 'selected' : ''}`}>
                <input
                  type="checkbox"
                  checked={selectedProductCategories.includes(category)}
                  onChange={() => handleProductCategoryToggle(category)}
                />
                <span>{category}</span>
              </label>
            ))}
            {productCategories.length === 0 && (
              <div className="no-results">Ingen data ännu</div>
            )}
          </div>
          {selectedProductCategories.length > 0 && (
            <div className="selected-count">
              ✓ {selectedProductCategories.length} produktkategorier valda
            </div>
          )}
        </div>
      </div>

      <div className="visualization">
        <h2>Share of Wallet - {metric === 'omsattning' ? 'Omsättning' : 'Antal'} ({selectedYear})</h2>
        
        <div className="view-toggle">
          <button 
            className={viewType === 'pie' ? 'active' : ''} 
            onClick={() => setViewType('pie')}
          >
            Cirkeldiagram
          </button>
          <button 
            className={viewType === 'bar' ? 'active' : ''} 
            onClick={() => setViewType('bar')}
          >
            Stapeldiagram
          </button>
          <button 
            className={viewType === 'table' ? 'active' : ''} 
            onClick={() => setViewType('table')}
          >
            Tabell
          </button>
          <button 
            className={viewType === 'ranking' ? 'active' : ''} 
            onClick={() => setViewType('ranking')}
          >
            🏆 Ranking
          </button>
          <button 
            className={viewType === 'comparison' ? 'active' : ''} 
            onClick={() => setViewType('comparison')}
          >
            📊 Jämförelse
          </button>
          <button 
            className={viewType === 'profitability' ? 'active' : ''} 
            onClick={() => setViewType('profitability')}
          >
            💰 Lönsamhet
          </button>
          <button 
            className={viewType === 'productgroups' ? 'active' : ''} 
            onClick={() => setViewType('productgroups')}
          >
            🏷️ Produktgrupper
          </button>
          <button 
            className={viewType === 'strategic' ? 'active' : ''} 
            onClick={() => setViewType('strategic')}
          >
            🎯 Strategisk Analys
          </button>
          <button 
            className={viewType === 'categorycomp' ? 'active' : ''} 
            onClick={() => setViewType('categorycomp')}
          >
            📊 Kategorijämförelse
          </button>
          <button 
            className={viewType === 'applecrt' ? 'active' : ''} 
            onClick={() => setViewType('applecrt')}
          >
            🍎 Apple CRT
          </button>
          <button 
            className={viewType === 'categorycrt' ? 'active' : ''} 
            onClick={() => setViewType('categorycrt')}
          >
            🔗 Kategori + CRT
          </button>
          <button 
            className={viewType === 'applebusiness' ? 'active' : ''} 
            onClick={() => setViewType('applebusiness')}
          >
            📑 Apple Business PPT
          </button>
        </div>

        <div className="chart-container">
          {viewType === 'pie' && renderPieChart()}
          {viewType === 'bar' && renderBarChart()}
          {viewType === 'table' && renderTable()}
          {viewType === 'ranking' && (
            <ManufacturerRanking 
              data={getFilteredDataForRanking()}
            />
          )}
          {viewType === 'comparison' && (
            <>
              {loadingComparison ? (
                <div className="loading">Laddar jämförelsedata...</div>
              ) : (
                <YearComparison 
                  allData={{
                    [selectedYear]: yearData,
                    [String(parseInt(selectedYear) - 1)]: comparisonYearData
                  }}
                  selectedYear={selectedYear}
                  metric={metric}
                  selectedCategories={selectedCategories}
                  selectedManufacturers={selectedManufacturers}
                />
              )}
            </>
          )}
          {viewType === 'profitability' && (
            <ProfitabilityRanking 
              data={getFilteredDataForRanking()}
            />
          )}
          {viewType === 'productgroups' && (
            <ProductGroupRanking 
              data={getFilteredDataForRanking()}
            />
          )}
          {viewType === 'strategic' && (
            <>
              {loadingComparison ? (
                <div className="loading">Laddar data för strategisk analys...</div>
              ) : comparisonYearData ? (
                <StrategicAnalysis 
                  currentYearData={yearData}
                  previousYearData={comparisonYearData}
                  selectedYear={selectedYear}
                />
              ) : (
                <div className="comparison-info">
                  <p>Ingen data för {String(parseInt(selectedYear) - 1)} att jämföra med.</p>
                  <p>Lägg till Sales-{String(parseInt(selectedYear) - 1)}-*.xlsx i data-mappen.</p>
                </div>
              )}
            </>
          )}
          {viewType === 'categorycomp' && (
            <>
              {loadingComparison ? (
                <div className="loading">Laddar data för kategorijämförelse...</div>
              ) : comparisonYearData ? (
                <CategoryComparison 
                  currentYearData={yearData}
                  previousYearData={comparisonYearData}
                  selectedYear={selectedYear}
                />
              ) : (
                <div className="comparison-info">
                  <p>Ingen data för {String(parseInt(selectedYear) - 1)} att jämföra med.</p>
                  <p>Lägg till Sales-{String(parseInt(selectedYear) - 1)}-*.xlsx i data-mappen.</p>
                </div>
              )}
            </>
          )}
          {viewType === 'applecrt' && (
            <AppleCRTAnalysis />
          )}
          {viewType === 'categorycrt' && (
            <CategoryCRTAnalysis />
          )}
          {viewType === 'applebusiness' && (
            <AppleBusinessPresentation />
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
