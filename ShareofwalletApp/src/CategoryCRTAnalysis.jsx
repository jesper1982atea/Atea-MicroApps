import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import PptxGenJS from 'pptxgenjs';

const CategoryCRTAnalysis = () => {
  const [categoryData, setCategoryData] = useState({ digitalWorkplace: [], hybridPlatforms: [] });
  const [previousCategoryData, setPreviousCategoryData] = useState({ digitalWorkplace: [], hybridPlatforms: [] });
  const [crtData, setCRTData] = useState({ Full: [] });
  const [previousCRTData, setPreviousCRTData] = useState({ Full: [] });
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState('2025');
  const [availableYears, setAvailableYears] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedManufacturer, setSelectedManufacturer] = useState('');
  const [selectedPrograms, setSelectedPrograms] = useState([]);
  const [availablePrograms, setAvailablePrograms] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  
  // Kategorigrupper från CategoryComparison
  const [categoryGroups, setCategoryGroups] = useState([]);
  const [selectedCategoryGroup, setSelectedCategoryGroup] = useState(null);
  
  // CRT programgrupper från AppleCRTAnalysis
  const [programGroups, setProgramGroups] = useState([]);
  const [selectedProgramGroup, setSelectedProgramGroup] = useState(null);
  
  // CRT produktklassgrupper från AppleCRTAnalysis
  const [productClassGroups, setProductClassGroups] = useState([]);
  const [selectedProductClassGroup, setSelectedProductClassGroup] = useState(null);
  const [selectedProductClasses, setSelectedProductClasses] = useState([]);
  const [availableProductClasses, setAvailableProductClasses] = useState([]);

  // Ladda kategoridata (från DigitalWorkplace/HybridPlatforms)
  useEffect(() => {
    console.log('Loading data for year:', selectedYear);
    loadCategoryData();
    loadCRTData();
    loadPreviousYearData();
    loadSavedGroups();
  }, [selectedYear]);
  
  const loadPreviousYearData = async () => {
    const previousYear = String(parseInt(selectedYear) - 1);
    console.log('Loading previous year data:', previousYear);
    
    // Ladda kategoridata för föregående år
    let dwData = [];
    let hpData = [];
    
    try {
      const response = await fetch(`/data/DigitalWorkplace/sales-${previousYear}.json`);
      const data = await response.json();
      dwData = Object.values(data).flat();
      console.log('Previous DW data loaded:', dwData.length);
    } catch (err) {
      console.error(`Fel vid laddning av previous DW ${previousYear}:`, err);
    }
    
    try {
      const response = await fetch(`/data/HybridPlattforms/sales-${previousYear}.json`);
      const data = await response.json();
      hpData = Object.values(data).flat();
      console.log('Previous HP data loaded:', hpData.length);
    } catch (err) {
      console.error(`Fel vid laddning av previous HP ${previousYear}:`, err);
    }
    
    setPreviousCategoryData({ digitalWorkplace: dwData, hybridPlatforms: hpData });
    
    // Ladda CRT för föregående år
    try {
      const response = await fetch(`/data/AppleCrt/sales-${previousYear}.json`);
      const data = await response.json();
      setPreviousCRTData({ 'Full': data.Full || [] });
      console.log('Previous CRT data loaded:', data.Full ? data.Full.length : 0);
    } catch (err) {
      console.error(`Fel vid laddning av previous CRT ${previousYear}:`, err);
      setPreviousCRTData({ 'Full': [] });
    }
  };

  const loadSavedGroups = () => {
    // Ladda kategorigrupper från CategoryComparison
    const savedCategoryGroups = localStorage.getItem('categoryGroups');
    if (savedCategoryGroups) {
      setCategoryGroups(JSON.parse(savedCategoryGroups));
      console.log('Loaded category groups:', JSON.parse(savedCategoryGroups).length);
    }
    
    // Ladda CRT programgrupper från AppleCRTAnalysis
    const savedProgramGroups = localStorage.getItem('appleCRTProgramGroups');
    if (savedProgramGroups) {
      setProgramGroups(JSON.parse(savedProgramGroups));
      console.log('Loaded CRT program groups:', JSON.parse(savedProgramGroups).length);
    }
    
    // Ladda CRT produktklassgrupper från AppleCRTAnalysis
    const savedProductClassGroups = localStorage.getItem('appleCRTProductClassGroups');
    if (savedProductClassGroups) {
      setProductClassGroups(JSON.parse(savedProductClassGroups));
      console.log('Loaded CRT product class groups:', JSON.parse(savedProductClassGroups).length);
    }
  };

  const loadCategoryData = async () => {
    try {
      setLoading(true);
      
      console.log('Fetching metadata...');
      
      // Ladda DigitalWorkplace metadata
      const dwMetadataResponse = await fetch('/data/DigitalWorkplace/metadata.json');
      const dwMetadata = await dwMetadataResponse.json();
      console.log('DW metadata:', dwMetadata);
      
      // Ladda HybridPlatforms metadata
      const hpMetadataResponse = await fetch('/data/HybridPlattforms/metadata.json');
      const hpMetadata = await hpMetadataResponse.json();
      console.log('HP metadata:', hpMetadata);

      // Kombinera tillgängliga år (med säkerhetskollar)
      const dwYears = Array.isArray(dwMetadata?.years) ? dwMetadata.years : [];
      const hpYears = Array.isArray(hpMetadata?.years) ? hpMetadata.years : [];
      const allYears = [...new Set([...dwYears, ...hpYears])].sort((a, b) => b - a);
      setAvailableYears(allYears);
      console.log('Available years:', allYears);

      // Ladda data för valt år (strukturen är {månad: [rows]})
      let dwData = [];
      let hpData = [];

      // Ladda DigitalWorkplace
      try {
        console.log('Fetching DW data for:', selectedYear);
        const response = await fetch(`/data/DigitalWorkplace/sales-${selectedYear}.json`);
        const data = await response.json();
        console.log('DW data structure:', Object.keys(data));
        console.log('DW first month sample:', data[Object.keys(data)[0]]?.[0]);
        // Kombinera alla månader till en flat array
        dwData = Object.values(data).flat();
        console.log('DW data loaded:', dwData.length, 'rows');
      } catch (err) {
        console.error(`Fel vid laddning av DW ${selectedYear}:`, err);
      }

      // Ladda HybridPlatforms
      try {
        console.log('Fetching HP data for:', selectedYear);
        const response = await fetch(`/data/HybridPlattforms/sales-${selectedYear}.json`);
        const data = await response.json();
        console.log('HP data structure:', Object.keys(data));
        // Kombinera alla månader till en flat array
        hpData = Object.values(data).flat();
        console.log('HP data loaded:', hpData.length, 'rows');
      } catch (err) {
        console.error(`Fel vid laddning av HP ${selectedYear}:`, err);
      }

      console.log('Setting category data with DW:', dwData.length, 'HP:', hpData.length);
      setCategoryData({ digitalWorkplace: dwData, hybridPlatforms: hpData });
      
      // Extrahera unika kategorier
      const cats = new Set();
      [...dwData, ...hpData].forEach(row => {
        if (row.CatLevel_Id4) cats.add(row.CatLevel_Id4);
      });
      const categoriesArray = [...cats].sort();
      console.log('Categories found:', categoriesArray.length, 'Sample:', categoriesArray.slice(0, 5));
      setAvailableCategories(categoriesArray);
      
      setLoading(false);
      
    } catch (error) {
      console.error('Error loading category data:', error);
      setLoading(false);
    }
  };

  const loadCRTData = async () => {
    try {
      const metadataResponse = await fetch('/data/AppleCrt/metadata.json');
      const metadata = await metadataResponse.json();
      
      // CRT-filer är per år, inte per månad
      try {
        const response = await fetch(`/data/AppleCrt/sales-${selectedYear}.json`);
        const data = await response.json();
        setCRTData({ 'Full': data.Full || [] });
        console.log('CRT data loaded:', data.Full ? data.Full.length : 0, 'rows');
        
        // Extrahera unika program
        if (data.Full) {
          const programs = [...new Set(data.Full.map(row => row.Program))].filter(Boolean).sort();
          setAvailablePrograms(programs);
          
          // Extrahera unika produktklasser
          const productClasses = [...new Set(data.Full.map(row => row.ProductClass))].filter(Boolean).sort();
          setAvailableProductClasses(productClasses);
          console.log('Product classes found:', productClasses.length);
        }
      } catch (err) {
        console.log(`Ingen CRT data för ${selectedYear}`);
        setCRTData({});
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error loading CRT data:', error);
      setCRTData({});
      setLoading(false);
    }
  };

  // Beräkna totaler från kategoridata (master data)
  const calculateCategoryTotals = () => {
    if (!categoryData || !categoryData.digitalWorkplace || !categoryData.hybridPlatforms) {
      return { quantity: 0, revenue: 0 };
    }

    let totalQuantity = 0;
    let totalRevenue = 0;

    // DigitalWorkplace
    categoryData.digitalWorkplace.forEach(row => {
      totalQuantity += parseFloat(row.Antal || row.Quantity) || 0;
      totalRevenue += parseFloat(row.TBSEK || row['TB SEK']) || 0;
    });

    // HybridPlatforms
    categoryData.hybridPlatforms.forEach(row => {
      totalQuantity += parseFloat(row.Antal || row.Quantity) || 0;
      totalRevenue += parseFloat(row.TBSEK || row['TB SEK']) || 0;
    });

    console.log('Category totals:', { quantity: totalQuantity, revenue: totalRevenue });

    return {
      quantity: totalQuantity,
      revenue: totalRevenue / 1000000 // MSEK
    };
  };

  // Beräkna CRT-delen (overlay)
  const calculateCRTTotals = () => {
    if (!crtData || Object.keys(crtData).length === 0) return { quantity: 0, revenue: 0 };

    let totalQuantity = 0;
    let totalRevenue = 0;

    Object.values(crtData).forEach(dataArray => {
      if (Array.isArray(dataArray)) {
        dataArray.forEach(row => {
          totalQuantity += parseFloat(row.Quantity) || 0;
          totalRevenue += parseFloat(row.TotalPrice) || 0;
        });
      }
    });

    return {
      quantity: totalQuantity,
      revenue: totalRevenue / 1000000 // MSEK
    };
  };

  // Beräkna filtrerade kategoritotaler (med manufacturer och category filter)
  const calculateFilteredCategoryData = () => {
    if (!categoryData || !categoryData.digitalWorkplace || !categoryData.hybridPlatforms) {
      return { quantity: 0, revenue: 0, byCategory: {}, byManufacturer: {} };
    }

    let totalQuantity = 0;
    let totalRevenue = 0;
    const byCategory = {};
    const byManufacturer = {}; // Denna byggs UTAN filter för att få alla tillverkare

    const filterRow = (row) => {
      if (selectedManufacturer && row.MfrName !== selectedManufacturer) return false;
      if (selectedCategories.length > 0 && !selectedCategories.includes(row.CatLevel_Id4)) return false;
      return true;
    };

    // DigitalWorkplace
    categoryData.digitalWorkplace.forEach(row => {
      // Bygg byManufacturer UTAN filter
      if (row.MfrName) {
        const qty = parseFloat(row.Antal || row.Quantity) || 0;
        const rev = parseFloat(row.RadbeloppSEK) || 0;
        
        if (!byManufacturer[row.MfrName]) {
          byManufacturer[row.MfrName] = { quantity: 0, revenue: 0 };
        }
        byManufacturer[row.MfrName].quantity += qty;
        byManufacturer[row.MfrName].revenue += rev;
      }
      
      // Applicera filter för totaler och kategorier
      if (filterRow(row)) {
        const qty = parseFloat(row.Antal || row.Quantity) || 0;
        const rev = parseFloat(row.RadbeloppSEK) || 0;
        totalQuantity += qty;
        totalRevenue += rev;
        
        if (row.CatLevel_Id4) {
          if (!byCategory[row.CatLevel_Id4]) {
            byCategory[row.CatLevel_Id4] = { quantity: 0, revenue: 0 };
          }
          byCategory[row.CatLevel_Id4].quantity += qty;
          byCategory[row.CatLevel_Id4].revenue += rev;
        }
      }
    });

    // HybridPlatforms
    categoryData.hybridPlatforms.forEach(row => {
      // Bygg byManufacturer UTAN filter
      if (row.MfrName) {
        const qty = parseFloat(row.Antal || row.Quantity) || 0;
        const rev = parseFloat(row.RadbeloppSEK) || 0;
        
        if (!byManufacturer[row.MfrName]) {
          byManufacturer[row.MfrName] = { quantity: 0, revenue: 0 };
        }
        byManufacturer[row.MfrName].quantity += qty;
        byManufacturer[row.MfrName].revenue += rev;
      }
      
      // Applicera filter för totaler och kategorier
      if (filterRow(row)) {
        const qty = parseFloat(row.Antal || row.Quantity) || 0;
        const rev = parseFloat(row.RadbeloppSEK) || 0;
        totalQuantity += qty;
        totalRevenue += rev;
        
        if (row.CatLevel_Id4) {
          if (!byCategory[row.CatLevel_Id4]) {
            byCategory[row.CatLevel_Id4] = { quantity: 0, revenue: 0 };
          }
          byCategory[row.CatLevel_Id4].quantity += qty;
          byCategory[row.CatLevel_Id4].revenue += rev;
        }
      }
    });

    console.log('Filtered category data:', { quantity: totalQuantity, revenue: totalRevenue, categories: Object.keys(byCategory).length });
    console.log('Manufacturers (unfiltered):', Object.keys(byManufacturer).length, 'Apple revenue:', byManufacturer['Apple']?.revenue);

    return {
      quantity: totalQuantity,
      revenue: totalRevenue / 1000000, // MSEK
      byCategory: byCategory,
      byManufacturer: byManufacturer
    };
  };

  // Beräkna CRT-delen med program- och produktklassfilter
  const calculateFilteredCRTData = () => {
    if (!crtData || Object.keys(crtData).length === 0) return { quantity: 0, revenue: 0, byProgram: {}, byProductClass: {}, byProgramGroup: {} };

    let totalQuantity = 0;
    let totalRevenue = 0;
    const byProgram = {};
    const byProductClass = {};
    const byProgramGroup = {};

    Object.values(crtData).forEach(dataArray => {
      if (Array.isArray(dataArray)) {
        dataArray.forEach(row => {
          const programMatch = selectedPrograms.length === 0 || selectedPrograms.includes(row.Program);
          const productClassMatch = selectedProductClasses.length === 0 || selectedProductClasses.includes(row.ProductClass);
          
          if (programMatch && productClassMatch) {
            const qty = parseFloat(row.Quantity) || 0;
            const rev = parseFloat(row.TotalPrice) || 0;
            totalQuantity += qty;
            totalRevenue += rev;
            
            if (row.Program) {
              if (!byProgram[row.Program]) {
                byProgram[row.Program] = { quantity: 0, revenue: 0 };
              }
              byProgram[row.Program].quantity += qty;
              byProgram[row.Program].revenue += rev;
              
              // Hitta vilken programgrupp detta program tillhör
              const programGroup = programGroups.find(pg => pg.programs.includes(row.Program));
              if (programGroup) {
                if (!byProgramGroup[programGroup.name]) {
                  byProgramGroup[programGroup.name] = { quantity: 0, revenue: 0 };
                }
                byProgramGroup[programGroup.name].quantity += qty;
                byProgramGroup[programGroup.name].revenue += rev / 1000000; // MSEK
              }
            }
            
            if (row.ProductClass) {
              if (!byProductClass[row.ProductClass]) {
                byProductClass[row.ProductClass] = { quantity: 0, revenue: 0 };
              }
              byProductClass[row.ProductClass].quantity += qty;
              byProductClass[row.ProductClass].revenue += rev;
            }
          }
        });
      }
    });

    return {
      quantity: totalQuantity,
      revenue: totalRevenue / 1000000, // MSEK
      byProgram: byProgram,
      byProductClass: byProductClass,
      byProgramGroup: byProgramGroup
    };
  };

  const categoryTotals = calculateCategoryTotals();
  const crtTotals = calculateCRTTotals();
  const filteredCategoryData = calculateFilteredCategoryData();
  const filteredCRTData = calculateFilteredCRTData();

  // Hjälpfunktion för att beräkna education programs
  const calculateEducationPrograms = (crtDataSource, programGroupsSource) => {
    const programs = {};
    if (crtDataSource && crtDataSource.Full) {
      crtDataSource.Full.forEach(row => {
        const program = row.Program;
        const programGroup = programGroupsSource.find(g => g.programs && g.programs.includes(program));
        if (programGroup && programGroup.name === 'Education') {
          if (!programs[program]) {
            programs[program] = 0;
          }
          programs[program] += (parseFloat(row.TotalPrice) || 0) / 1000000;
        }
      });
    }
    return programs;
  };

  // Export till PowerPoint
  const exportToPPTX = () => {
    const pptx = new PptxGenJS();
    
    // Beräkna alla värden - Omsättning
    const appleTotalSEK = filteredCategoryData.byManufacturer?.['Apple']?.revenue || 0;
    const appleTotalMSEK = appleTotalSEK / 1000000;
    const totalDW_MSEK = filteredCategoryData.revenue;
    
    // Beräkna alla värden - Antal
    const appleTotalQty = filteredCategoryData.byManufacturer?.['Apple']?.quantity || 0;
    const totalDW_Qty = filteredCategoryData.quantity;
    
    const appleCRTBusiness = filteredCRTData.byProgramGroup?.['Business']?.revenue || 0;
    const appleCRTEducation = filteredCRTData.byProgramGroup?.['Education']?.revenue || 0;
    const appleCRTBusinessQty = filteredCRTData.byProgramGroup?.['Business']?.quantity || 0;
    const appleCRTEducationQty = filteredCRTData.byProgramGroup?.['Education']?.quantity || 0;
    
    const appleCRTTotal = appleCRTBusiness + appleCRTEducation;
    const appleCRTTotalQty = appleCRTBusinessQty + appleCRTEducationQty;
    const appleOther = Math.max(0, appleTotalMSEK - appleCRTTotal);
    const appleOtherQty = Math.max(0, appleTotalQty - appleCRTTotalQty);
    const businessTotal = appleCRTBusiness + appleOther;
    const businessTotalQty = appleCRTBusinessQty + appleOtherQty;
    
    // Föregående år
    const calculatePreviousYear = () => {
      let prevTotalRev = 0;
      let prevAppleRev = 0;
      let prevTotalQty = 0;
      let prevAppleQty = 0;
      
      [...previousCategoryData.digitalWorkplace, ...previousCategoryData.hybridPlatforms].forEach(row => {
        const rev = parseFloat(row.RadbeloppSEK) || 0;
        const qty = parseFloat(row.Antal) || 0;
        prevTotalRev += rev;
        prevTotalQty += qty;
        if (row.MfrName === 'Apple') {
          prevAppleRev += rev;
          prevAppleQty += qty;
        }
      });
      
      let prevCRTBusiness = 0;
      let prevCRTEducation = 0;
      let prevCRTBusinessQty = 0;
      let prevCRTEducationQty = 0;
      
      if (previousCRTData && previousCRTData.Full) {
        previousCRTData.Full.forEach(row => {
          const program = row.Program;
          const programGroup = programGroups.find(g => g.programs && g.programs.includes(program));
          const revenue = (parseFloat(row.TotalPrice) || 0) / 1000000;
          const quantity = parseFloat(row.Quantity) || 0;
          
          if (programGroup) {
            if (programGroup.name === 'Business') {
              prevCRTBusiness += revenue;
              prevCRTBusinessQty += quantity;
            } else if (programGroup.name === 'Education') {
              prevCRTEducation += revenue;
              prevCRTEducationQty += quantity;
            }
          }
        });
      }
      
      const prevAppleTotalMSEK = prevAppleRev / 1000000;
      const prevCRTTotal = prevCRTBusiness + prevCRTEducation;
      const prevCRTTotalQty = prevCRTBusinessQty + prevCRTEducationQty;
      const prevAppleOther = Math.max(0, prevAppleTotalMSEK - prevCRTTotal);
      const prevAppleOtherQty = Math.max(0, prevAppleQty - prevCRTTotalQty);
      const prevBusinessTotal = prevCRTBusiness + prevAppleOther;
      const prevBusinessTotalQty = prevCRTBusinessQty + prevAppleOtherQty;
      
      return {
        totalDW: prevTotalRev / 1000000,
        totalDWQty: prevTotalQty,
        apple: prevAppleTotalMSEK,
        appleQty: prevAppleQty,
        business: prevBusinessTotal,
        businessQty: prevBusinessTotalQty,
        education: prevCRTEducation,
        educationQty: prevCRTEducationQty
      };
    };
    
    const prevYear = calculatePreviousYear();
    const previousYearLabel = String(parseInt(selectedYear) - 1);
    
    // Education programs - använd hjälpfunktionen
    const educationPrograms = calculateEducationPrograms(crtData, programGroups);
    const prevEducationPrograms = calculateEducationPrograms(previousCRTData, programGroups);
    
    console.log('Export - Current education programs:', Object.keys(educationPrograms).length);
    console.log('Export - Previous education programs:', Object.keys(prevEducationPrograms).length);
    console.log('Export - programGroups:', programGroups.length);
    
    // Slide 1: Total DW vs Apple - Diagram
    let slide = pptx.addSlide();
    slide.addText(`Digital Workplace - Total vs Apple (${selectedYear} vs ${previousYearLabel})`, {
      x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true, color: '008647'
    });
    
    const chart1Data = [
      {
        name: selectedYear,
        labels: ['Total DW', 'Apple'],
        values: [totalDW_MSEK, appleTotalMSEK]
      },
      {
        name: previousYearLabel,
        labels: ['Total DW', 'Apple'],
        values: [prevYear.totalDW, prevYear.apple]
      }
    ];
    
    slide.addChart(pptx.ChartType.bar, chart1Data, {
      x: 1, y: 1.5, w: 8, h: 4,
      chartColors: ['00a758', 'A8E6CF'],
      showLegend: true,
      showTitle: false,
      valAxisTitle: 'MSEK'
    });
    
    // Slide 2: Total DW vs Apple - Tabell
    slide = pptx.addSlide();
    slide.addText('Digital Workplace - Total vs Apple (Tabell)', {
      x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true, color: '008647'
    });
    
    const table1Rows = [
      [
        { text: 'Kategori', options: { bold: true, fill: 'E8F5E9' } },
        { text: `${selectedYear} (MSEK)`, options: { bold: true, fill: 'E8F5E9' } },
        { text: `${previousYearLabel} (MSEK)`, options: { bold: true, fill: 'E8F5E9' } },
        { text: 'Tillväxt (%)', options: { bold: true, fill: 'E8F5E9' } },
        { text: 'Förändring (MSEK)', options: { bold: true, fill: 'E8F5E9' } }
      ],
      [
        'Total DW',
        totalDW_MSEK.toFixed(2),
        prevYear.totalDW.toFixed(2),
        prevYear.totalDW > 0 ? ((totalDW_MSEK - prevYear.totalDW) / prevYear.totalDW * 100).toFixed(1) + '%' : 'N/A',
        (totalDW_MSEK - prevYear.totalDW).toFixed(2)
      ],
      [
        'Apple',
        appleTotalMSEK.toFixed(2),
        prevYear.apple.toFixed(2),
        prevYear.apple > 0 ? ((appleTotalMSEK - prevYear.apple) / prevYear.apple * 100).toFixed(1) + '%' : 'N/A',
        (appleTotalMSEK - prevYear.apple).toFixed(2)
      ]
    ];
    
    slide.addTable(table1Rows, {
      x: 1.5, y: 1.5, w: 7, h: 2,
      fontSize: 12,
      border: { pt: 1, color: 'CFCFCF' }
    });
    
    // Slide 3: Business vs Education - Diagram
    slide = pptx.addSlide();
    slide.addText(`Apple - Business vs Education (${selectedYear} vs ${previousYearLabel})`, {
      x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true, color: '008647'
    });
    
    const chart3Data = [
      {
        name: selectedYear,
        labels: ['Business', 'Education'],
        values: [businessTotal, appleCRTEducation]
      },
      {
        name: previousYearLabel,
        labels: ['Business', 'Education'],
        values: [prevYear.business, prevYear.education]
      }
    ];
    
    slide.addChart(pptx.ChartType.bar, chart3Data, {
      x: 1, y: 1.5, w: 8, h: 4,
      chartColors: ['4CAF50', 'A8E6CF'],
      showLegend: true,
      showTitle: false,
      valAxisTitle: 'MSEK'
    });
    
    // Slide 4: Business vs Education - Tabell
    slide = pptx.addSlide();
    slide.addText('Apple - Business vs Education (Tabell)', {
      x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true, color: '008647'
    });
    
    const table3Rows = [
      [
        { text: 'Segment', options: { bold: true, fill: 'E8F5E9' } },
        { text: `${selectedYear} (MSEK)`, options: { bold: true, fill: 'E8F5E9' } },
        { text: `${previousYearLabel} (MSEK)`, options: { bold: true, fill: 'E8F5E9' } },
        { text: 'Tillväxt (%)', options: { bold: true, fill: 'E8F5E9' } },
        { text: 'Förändring (MSEK)', options: { bold: true, fill: 'E8F5E9' } }
      ],
      [
        'Business',
        businessTotal.toFixed(2),
        prevYear.business.toFixed(2),
        prevYear.business > 0 ? ((businessTotal - prevYear.business) / prevYear.business * 100).toFixed(1) + '%' : 'N/A',
        (businessTotal - prevYear.business).toFixed(2)
      ],
      [
        'Education',
        appleCRTEducation.toFixed(2),
        prevYear.education.toFixed(2),
        prevYear.education > 0 ? ((appleCRTEducation - prevYear.education) / prevYear.education * 100).toFixed(1) + '%' : 'N/A',
        (appleCRTEducation - prevYear.education).toFixed(2)
      ]
    ];
    
    slide.addTable(table3Rows, {
      x: 1.5, y: 1.5, w: 7, h: 2,
      fontSize: 12,
      border: { pt: 1, color: 'CFCFCF' }
    });
    
    // Slide 5: Education Programs - Tabell (dela upp i flera slides om många program)
    const allPrograms = Array.from(new Set([
      ...Object.keys(educationPrograms),
      ...Object.keys(prevEducationPrograms)
    ])).map(prog => ({
      prog,
      current: educationPrograms[prog] || 0,
      previous: prevEducationPrograms[prog] || 0
    })).sort((a, b) => b.current - a.current);
    
    const programsPerSlide = 15;
    for (let i = 0; i < allPrograms.length; i += programsPerSlide) {
      slide = pptx.addSlide();
      const slideNum = Math.floor(i / programsPerSlide) + 1;
      const totalSlides = Math.ceil(allPrograms.length / programsPerSlide);
      
      slide.addText(`Education Programs (${slideNum}/${totalSlides})`, {
        x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true, color: '008647'
      });
      
      const programSlice = allPrograms.slice(i, i + programsPerSlide);
      const tableRows = [
        [
          { text: 'Program', options: { bold: true, fill: 'E8F5E9' } },
          { text: `${selectedYear}`, options: { bold: true, fill: 'E8F5E9' } },
          { text: `${previousYearLabel}`, options: { bold: true, fill: 'E8F5E9' } },
          { text: 'Tillväxt %', options: { bold: true, fill: 'E8F5E9' } },
          { text: 'Δ MSEK', options: { bold: true, fill: 'E8F5E9' } }
        ],
        ...programSlice.map(({ prog, current, previous }) => {
          const growth = previous > 0 ? ((current - previous) / previous * 100) : (current > 0 ? 100 : 0);
          const change = current - previous;
          return [
            prog.length > 50 ? prog.substring(0, 50) + '...' : prog,
            current.toFixed(2),
            previous.toFixed(2),
            growth.toFixed(1) + '%',
            (change > 0 ? '+' : '') + change.toFixed(2)
          ];
        })
      ];
      
      slide.addTable(tableRows, {
        x: 0.3, y: 1, w: 9.4, h: 5.5,
        fontSize: 10,
        border: { pt: 1, color: 'CFCFCF' }
      });
    }
    
    // ============ ANTAL UNITS SLIDES ============
    
    // Slide: Total DW vs Apple - Antal
    slide = pptx.addSlide();
    slide.addText(`Digital Workplace - Total vs Apple Antal (${selectedYear} vs ${previousYearLabel})`, {
      x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true, color: '008647'
    });
    
    const chartQty1Data = [
      {
        name: selectedYear,
        labels: ['Total DW', 'Apple'],
        values: [filteredCategoryData.quantity, appleTotalQty]
      },
      {
        name: previousYearLabel,
        labels: ['Total DW', 'Apple'],
        values: [prevYear.totalDWQty, prevYear.appleQty]
      }
    ];
    
    slide.addChart(pptx.ChartType.bar, chartQty1Data, {
      x: 1, y: 1.5, w: 8, h: 4,
      chartColors: ['00a758', 'A8E6CF'],
      showLegend: true,
      showTitle: false,
      valAxisTitle: 'Units'
    });
    
    // Slide: Business vs Education - Antal
    slide = pptx.addSlide();
    slide.addText(`Apple - Business vs Education Antal (${selectedYear} vs ${previousYearLabel})`, {
      x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true, color: '008647'
    });
    
    const chartQty3Data = [
      {
        name: selectedYear,
        labels: ['Business', 'Education'],
        values: [businessTotalQty, appleCRTEducationQty]
      },
      {
        name: previousYearLabel,
        labels: ['Business', 'Education'],
        values: [prevYear.businessQty, prevYear.educationQty]
      }
    ];
    
    slide.addChart(pptx.ChartType.bar, chartQty3Data, {
      x: 1, y: 1.5, w: 8, h: 4,
      chartColors: ['4CAF50', 'A8E6CF'],
      showLegend: true,
      showTitle: false,
      valAxisTitle: 'Units'
    });
    
    // ============ KATEGORIGRUPPER & PRODUKTKLASSGRUPPER ============
    
    // Beräkna kategorigrupper
    const categoryGroupData = {};
    categoryGroups.forEach(group => {
      let revenue = 0;
      let quantity = 0;
      
      [...categoryData.digitalWorkplace, ...categoryData.hybridPlatforms].forEach(row => {
        if (group.categories && group.categories.includes(row.CatLevel_Id4)) {
          // För kategorigrupper, filtrera alltid på Apple (eftersom detta är CRT-analysen)
          if (row.MfrName === 'Apple') {
            revenue += parseFloat(row.RadbeloppSEK) || 0;
            quantity += parseFloat(row.Antal) || 0;
          }
        }
      });
      
      if (revenue > 0 || quantity > 0) {
        categoryGroupData[group.name] = { revenue: revenue / 1000000, quantity };
      }
    });
    
    // Slide: Kategorigrupper
    if (Object.keys(categoryGroupData).length > 0) {
      slide = pptx.addSlide();
      slide.addText(`Kategorigrupper (${selectedYear})`, {
        x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true, color: '008647'
      });
      
      const categoryGroupArray = Object.entries(categoryGroupData)
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.revenue - a.revenue);
      
      const tableRows = [
        [
          { text: 'Kategorigrupp', options: { bold: true, fill: 'E8F5E9' } },
          { text: 'Omsättning (MSEK)', options: { bold: true, fill: 'E8F5E9' } },
          { text: 'Antal units', options: { bold: true, fill: 'E8F5E9' } }
        ],
        ...categoryGroupArray.map(({ name, revenue, quantity }) => [
          name,
          revenue.toFixed(2),
          quantity.toLocaleString('sv-SE')
        ])
      ];
      
      slide.addTable(tableRows, {
        x: 1.5, y: 1.5, w: 7, h: 4,
        fontSize: 12,
        border: { pt: 1, color: 'CFCFCF' }
      });
    }
    
    // Beräkna produktklassgrupper
    const productClassGroupData = {};
    productClassGroups.forEach(group => {
      let revenue = 0;
      let quantity = 0;
      
      if (crtData && crtData.Full) {
        crtData.Full.forEach(row => {
          if (group.productClasses && group.productClasses.includes(row.ProductClass)) {
            revenue += (parseFloat(row.TotalPrice) || 0) / 1000000;
            quantity += parseFloat(row.Quantity) || 0;
          }
        });
      }
      
      if (revenue > 0 || quantity > 0) {
        productClassGroupData[group.name] = { revenue, quantity };
      }
    });
    
    // Slide: Produktklassgrupper
    if (Object.keys(productClassGroupData).length > 0) {
      slide = pptx.addSlide();
      slide.addText(`Produktklassgrupper (${selectedYear})`, {
        x: 0.5, y: 0.3, w: 9, h: 0.5, fontSize: 18, bold: true, color: '008647'
      });
      
      const productClassGroupArray = Object.entries(productClassGroupData)
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.revenue - a.revenue);
      
      const tableRows = [
        [
          { text: 'Produktklassgrupp', options: { bold: true, fill: 'E8F5E9' } },
          { text: 'Omsättning (MSEK)', options: { bold: true, fill: 'E8F5E9' } },
          { text: 'Antal units', options: { bold: true, fill: 'E8F5E9' } }
        ],
        ...productClassGroupArray.map(({ name, revenue, quantity }) => [
          name,
          revenue.toFixed(2),
          quantity.toLocaleString('sv-SE')
        ])
      ];
      
      slide.addTable(tableRows, {
        x: 1.5, y: 1.5, w: 7, h: 4,
        fontSize: 12,
        border: { pt: 1, color: 'CFCFCF' }
      });
    }
    
    pptx.writeFile({ fileName: `DW_CRT_Analys_${selectedYear}.pptx` });
    alert(`PowerPoint-presentation skapad! (${allPrograms.length} education-program, ${Object.keys(categoryGroupData).length} kategorigrupper, ${Object.keys(productClassGroupData).length} produktklassgrupper)`);
  };

  if (loading) {
    return (
      <div className="category-comparison apple-crt-analysis">
        <div className="loading">Laddar data...</div>
      </div>
    );
  }

  return (
    <div className="category-comparison apple-crt-analysis">
      <div className="header-section">
        <div className="header-title">
          <h1>🔗 Kategori + CRT Analys</h1>
          <p style={{marginTop: '10px', color: '#666'}}>
            Master data från Kategorijämförelse med CRT som overlay-lager
          </p>
        </div>
        <div className="header-actions">
          <select 
            value={selectedYear} 
            onChange={(e) => setSelectedYear(e.target.value)}
            className="year-select"
          >
            {availableYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Filter sektion */}
      <div className="filter-section" style={{marginBottom: '30px', padding: '20px', backgroundColor: '#f9f9f9', borderRadius: '8px'}}>
        <h3 style={{marginBottom: '15px', color: '#008647'}}>🎯 Filter</h3>
        
        {/* Sparade grupper */}
        <div style={{display: 'flex', gap: '20px', marginBottom: '20px', flexWrap: 'wrap'}}>
          {/* Kategorigrupp väljare */}
          {categoryGroups.length > 0 && (
            <div style={{flex: '1', minWidth: '250px'}}>
              <label style={{display: 'block', marginBottom: '8px', fontWeight: '500'}}>
                📦 Kategorigrupp (från Kategorijämförelse)
              </label>
              <select 
                value={selectedCategoryGroup ? selectedCategoryGroup.id : ''}
                onChange={(e) => {
                  const groupId = e.target.value;
                  if (groupId) {
                    const group = categoryGroups.find(g => g.id.toString() === groupId);
                    setSelectedCategoryGroup(group);
                    setSelectedCategories(group ? group.categories : []);
                  } else {
                    setSelectedCategoryGroup(null);
                    setSelectedCategories([]);
                  }
                }}
                style={{width: '100%', padding: '8px'}}
              >
                <option value="">-- Välj kategorigrupp --</option>
                {categoryGroups.map(group => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.categories.length} kategorier)
                  </option>
                ))}
              </select>
            </div>
          )}
          
          {/* CRT programgrupp väljare */}
          {programGroups.length > 0 && (
            <div style={{flex: '1', minWidth: '250px'}}>
              <label style={{display: 'block', marginBottom: '8px', fontWeight: '500'}}>
                🍎 CRT Programgrupp (från Apple CRT)
              </label>
              <select 
                value={selectedProgramGroup ? selectedProgramGroup.id : ''}
                onChange={(e) => {
                  const groupId = e.target.value;
                  if (groupId) {
                    const group = programGroups.find(g => g.id.toString() === groupId);
                    setSelectedProgramGroup(group);
                    setSelectedPrograms(group ? group.programs : []);
                  } else {
                    setSelectedProgramGroup(null);
                    setSelectedPrograms([]);
                  }
                }}
                style={{width: '100%', padding: '8px'}}
              >
                <option value="">-- Välj programgrupp --</option>
                {programGroups.map(group => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.programs.length} program)
                  </option>
                ))}
              </select>
            </div>
          )}
          
          {/* CRT produktklassgrupp väljare */}
          {productClassGroups.length > 0 && (
            <div style={{flex: '1', minWidth: '250px'}}>
              <label style={{display: 'block', marginBottom: '8px', fontWeight: '500'}}>
                📦 CRT Produktklassgrupp (från Apple CRT)
              </label>
              <select 
                value={selectedProductClassGroup ? selectedProductClassGroup.id : ''}
                onChange={(e) => {
                  const groupId = e.target.value;
                  if (groupId) {
                    const group = productClassGroups.find(g => g.id.toString() === groupId);
                    setSelectedProductClassGroup(group);
                    setSelectedProductClasses(group ? group.productClasses : []);
                  } else {
                    setSelectedProductClassGroup(null);
                    setSelectedProductClasses([]);
                  }
                }}
                style={{width: '100%', padding: '8px'}}
              >
                <option value="">-- Välj produktklassgrupp --</option>
                {productClassGroups.map(group => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.productClasses.length} produktklasser)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        
        <div style={{display: 'flex', gap: '20px', flexWrap: 'wrap'}}>
          {/* Program filter */}
          <div style={{flex: '1', minWidth: '200px'}}>
            <label style={{display: 'block', marginBottom: '8px', fontWeight: '500'}}>
              Apple CRT Program ({selectedPrograms.length} valda)
              {selectedProgramGroup && <span style={{color: '#00a758', fontSize: '12px'}}> - från grupp: {selectedProgramGroup.name}</span>}
            </label>
            <select 
              multiple
              value={selectedPrograms}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value);
                setSelectedPrograms(values);
              }}
              style={{width: '100%', minHeight: '120px', padding: '5px'}}
            >
              {availablePrograms.map(program => (
                <option key={program} value={program}>{program}</option>
              ))}
            </select>
            <button 
              onClick={() => setSelectedPrograms([])}
              style={{marginTop: '5px', fontSize: '12px', padding: '4px 8px'}}
            >
              Rensa alla
            </button>
          </div>

          {/* Kategori filter */}
          <div style={{flex: '1', minWidth: '200px'}}>
            <label style={{display: 'block', marginBottom: '8px', fontWeight: '500'}}>
              Kategorier ({selectedCategories.length} valda)
              {selectedCategoryGroup && <span style={{color: '#00a758', fontSize: '12px'}}> - från grupp: {selectedCategoryGroup.name}</span>}
            </label>
            <select 
              multiple
              value={selectedCategories}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value);
                setSelectedCategories(values);
              }}
              style={{width: '100%', minHeight: '120px', padding: '5px'}}
            >
              {availableCategories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <button 
              onClick={() => setSelectedCategories([])}
              style={{marginTop: '5px', fontSize: '12px', padding: '4px 8px'}}
            >
              Rensa alla
            </button>
          </div>
          
          {/* Produktklass filter */}
          <div style={{flex: '1', minWidth: '200px'}}>
            <label style={{display: 'block', marginBottom: '8px', fontWeight: '500'}}>
              Produktklasser (CRT) ({selectedProductClasses.length} valda)
              {selectedProductClassGroup && <span style={{color: '#00a758', fontSize: '12px'}}> - från grupp: {selectedProductClassGroup.name}</span>}
            </label>
            <select 
              multiple
              value={selectedProductClasses}
              onChange={(e) => {
                const values = Array.from(e.target.selectedOptions, option => option.value);
                setSelectedProductClasses(values);
              }}
              style={{width: '100%', minHeight: '120px', padding: '5px'}}
            >
              {availableProductClasses.map(pc => (
                <option key={pc} value={pc}>{pc}</option>
              ))}
            </select>
            <button 
              onClick={() => setSelectedProductClasses([])}
              style={{marginTop: '5px', fontSize: '12px', padding: '4px 8px'}}
            >
              Rensa alla
            </button>
          </div>
        </div>
        
        <p style={{marginTop: '15px', fontSize: '13px', color: '#666', fontStyle: 'italic'}}>
          💡 Tips: Håll Ctrl (Windows) eller Cmd (Mac) för att välja flera. Tom lista = alla valda.
        </p>
      </div>

      {/* Diagram sektion */}
      <div className="chart-section" style={{marginBottom: '30px'}}>
        <h3 style={{marginBottom: '20px', color: '#008647'}}>📊 Visualisering</h3>
        
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px'}}>
          {/* Omsättning */}
          <div>
            <h4 style={{marginBottom: '15px', color: '#008647'}}>Omsättning (MSEK)</h4>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[
                { name: 'Master Data', value: filteredCategoryData.revenue, fill: '#00a758' },
                { name: 'CRT Overlay', value: filteredCRTData.revenue, fill: '#2196F3' },
                { name: 'Övrig', value: Math.max(0, filteredCategoryData.revenue - filteredCRTData.revenue), fill: '#FF9800' }
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => value.toFixed(2) + ' MSEK'} />
                <Bar dataKey="value">
                  {[
                    { name: 'Master Data', value: filteredCategoryData.revenue, fill: '#00a758' },
                    { name: 'CRT Overlay', value: filteredCRTData.revenue, fill: '#2196F3' },
                    { name: 'Övrig', value: Math.max(0, filteredCategoryData.revenue - filteredCRTData.revenue), fill: '#FF9800' }
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Antal */}
          <div>
            <h4 style={{marginBottom: '15px', color: '#008647'}}>Antal units</h4>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={[
                { name: 'Master Data', value: filteredCategoryData.quantity, fill: '#00a758' },
                { name: 'CRT Overlay', value: filteredCRTData.quantity, fill: '#2196F3' },
                { name: 'Övrig', value: Math.max(0, filteredCategoryData.quantity - filteredCRTData.quantity), fill: '#FF9800' }
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => value.toLocaleString('sv-SE')} />
                <Bar dataKey="value">
                  {[
                    { name: 'Master Data', value: filteredCategoryData.quantity, fill: '#00a758' },
                    { name: 'CRT Overlay', value: filteredCRTData.quantity, fill: '#2196F3' },
                    { name: 'Övrig', value: Math.max(0, filteredCategoryData.quantity - filteredCRTData.quantity), fill: '#FF9800' }
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Diagram sektion - Flera separata diagram */}
        <div style={{marginTop: '30px'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
            <h3 style={{margin: 0, color: '#008647'}}>📊 Digital Workplace Analys - {selectedYear}</h3>
            <button
              onClick={() => exportToPPTX()}
              className="action-button"
              style={{
                backgroundColor: '#008647',
                color: 'white',
                padding: '10px 20px',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 'bold'
              }}
            >
              📊 Exportera till PowerPoint
            </button>
          </div>
          
          {(() => {
            // Beräkningar - Omsättning
            const appleTotalSEK = filteredCategoryData.byManufacturer?.['Apple']?.revenue || 0;
            const appleTotalMSEK = appleTotalSEK / 1000000;
            const totalDW_MSEK = filteredCategoryData.revenue;
            const applePercent = totalDW_MSEK > 0 ? (appleTotalMSEK / totalDW_MSEK * 100) : 0;
            
            // Beräkningar - Antal
            const appleTotalQty = filteredCategoryData.byManufacturer?.['Apple']?.quantity || 0;
            const totalDW_Qty = filteredCategoryData.quantity;
            
            // CRT program breakdown (K12 ska INTE räknas med)
            const appleCRTBusiness = filteredCRTData.byProgramGroup?.['Business']?.revenue || 0;
            const appleCRTEducation = filteredCRTData.byProgramGroup?.['Education']?.revenue || 0;
            const appleCRTBusinessQty = filteredCRTData.byProgramGroup?.['Business']?.quantity || 0;
            const appleCRTEducationQty = filteredCRTData.byProgramGroup?.['Education']?.quantity || 0;
            
            // K12 tas bort helt
            const appleCRTTotal = appleCRTBusiness + appleCRTEducation;
            const appleCRTTotalQty = appleCRTBusinessQty + appleCRTEducationQty;
            
            // Business = CRT Business + Apple Other (allt som inte är claimed i Education)
            const appleOther = Math.max(0, appleTotalMSEK - appleCRTTotal);
            const appleOtherQty = Math.max(0, appleTotalQty - appleCRTTotalQty);
            const businessTotal = appleCRTBusiness + appleOther;
            const businessTotalQty = appleCRTBusinessQty + appleOtherQty;
            
            // Education programs från CRT (INTE K12) - använd hjälpfunktionen
            const educationPrograms = calculateEducationPrograms(crtData, programGroups);
            
            // Topp 10 PC tillverkare
            const manufacturers = Object.entries(filteredCategoryData.byManufacturer || {})
              .filter(([name]) => name !== 'Apple')
              .map(([name, data]) => ({
                name,
                revenue: data.revenue / 1000000
              }))
              .sort((a, b) => b.revenue - a.revenue)
              .slice(0, 10);
            
            // ============ FÖREGÅENDE ÅR ============
            // Beräkna samma för föregående år
            const calculatePreviousYear = () => {
              // Previous category data
              let prevTotalRev = 0;
              let prevAppleRev = 0;
              let prevTotalQty = 0;
              let prevAppleQty = 0;
              
              [...previousCategoryData.digitalWorkplace, ...previousCategoryData.hybridPlatforms].forEach(row => {
                const rev = parseFloat(row.RadbeloppSEK) || 0;
                const qty = parseFloat(row.Antal) || 0;
                prevTotalRev += rev;
                prevTotalQty += qty;
                if (row.MfrName === 'Apple') {
                  prevAppleRev += rev;
                  prevAppleQty += qty;
                }
              });
              
              // Previous CRT data
              let prevCRTBusiness = 0;
              let prevCRTEducation = 0;
              let prevCRTBusinessQty = 0;
              let prevCRTEducationQty = 0;
              
              if (previousCRTData && previousCRTData.Full) {
                previousCRTData.Full.forEach(row => {
                  const program = row.Program;
                  const programGroup = programGroups.find(g => g.programs && g.programs.includes(program));
                  const revenue = (parseFloat(row.TotalPrice) || 0) / 1000000;
                  const quantity = parseFloat(row.Quantity) || 0;
                  
                  if (programGroup) {
                    if (programGroup.name === 'Business') {
                      prevCRTBusiness += revenue;
                      prevCRTBusinessQty += quantity;
                    } else if (programGroup.name === 'Education') {
                      prevCRTEducation += revenue;
                      prevCRTEducationQty += quantity;
                    }
                  }
                });
              }
              
              const prevAppleTotalMSEK = prevAppleRev / 1000000;
              const prevCRTTotal = prevCRTBusiness + prevCRTEducation;
              const prevCRTTotalQty = prevCRTBusinessQty + prevCRTEducationQty;
              const prevAppleOther = Math.max(0, prevAppleTotalMSEK - prevCRTTotal);
              const prevAppleOtherQty = Math.max(0, prevAppleQty - prevCRTTotalQty);
              const prevBusinessTotal = prevCRTBusiness + prevAppleOther;
              const prevBusinessTotalQty = prevCRTBusinessQty + prevAppleOtherQty;
              
              // Beräkna education programs för föregående år
              const prevEducationPrograms = calculateEducationPrograms(previousCRTData, programGroups);
              
              return {
                totalDW: prevTotalRev / 1000000,
                totalDWQty: prevTotalQty,
                apple: prevAppleTotalMSEK,
                appleQty: prevAppleQty,
                business: prevBusinessTotal,
                businessQty: prevBusinessTotalQty,
                education: prevCRTEducation,
                educationQty: prevCRTEducationQty,
                educationPrograms: prevEducationPrograms
              };
            };
            
            const prevYear = calculatePreviousYear();
            
            return (
              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px'}}>
                
                {/* Diagram 1: Total DW vs Apple */}
                <div>
                  <h4 style={{marginBottom: '15px', color: '#008647'}}>1️⃣ Digital Workplace - Total vs Apple ({selectedYear} vs {parseInt(selectedYear)-1})</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={[
                      { 
                        name: 'Total DW', 
                        [selectedYear]: totalDW_MSEK,
                        [parseInt(selectedYear)-1]: prevYear.totalDW
                      },
                      { 
                        name: 'Apple', 
                        [selectedYear]: appleTotalMSEK,
                        [parseInt(selectedYear)-1]: prevYear.apple
                      }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis label={{ value: 'MSEK', angle: -90, position: 'insideLeft' }} />
                      <Tooltip formatter={(value) => value.toFixed(2) + ' MSEK'} />
                      <Legend />
                      <Bar dataKey={selectedYear} fill="#00a758" />
                      <Bar dataKey={String(parseInt(selectedYear)-1)} fill="#A8E6CF" />
                    </BarChart>
                  </ResponsiveContainer>
                  <p style={{marginTop: '10px', fontSize: '13px', textAlign: 'center', color: '#666'}}>
                    Apple utgör <strong>{applePercent.toFixed(1)}%</strong> av Digital Workplace ({selectedYear})
                  </p>
                  
                  {/* Tabell under diagram 1 */}
                  <div style={{marginTop: '15px'}}>
                    <table className="groups-table" style={{fontSize: '12px'}}>
                      <thead>
                        <tr>
                          <th>Kategori</th>
                          <th>{selectedYear} (MSEK)</th>
                          <th>{parseInt(selectedYear)-1} (MSEK)</th>
                          <th>Tillväxt (%)</th>
                          <th>Förändring (MSEK)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { name: 'Total DW', current: totalDW_MSEK, previous: prevYear.totalDW },
                          { name: 'Apple', current: appleTotalMSEK, previous: prevYear.apple }
                        ].map(({ name, current, previous }) => {
                          const growth = previous > 0 ? ((current - previous) / previous * 100) : (current > 0 ? 100 : 0);
                          const change = current - previous;
                          return (
                            <tr key={name}>
                              <td>{name}</td>
                              <td>{current.toFixed(2)}</td>
                              <td>{previous.toFixed(2)}</td>
                              <td style={{
                                color: growth > 0 ? '#2e7d32' : (growth < 0 ? '#c62828' : '#666'),
                                fontWeight: 'bold'
                              }}>
                                {growth > 0 ? '↗' : (growth < 0 ? '↘' : '→')} {growth.toFixed(1)}%
                              </td>
                              <td style={{
                                color: change > 0 ? '#2e7d32' : (change < 0 ? '#c62828' : '#666')
                              }}>
                                {change > 0 ? '+' : ''}{change.toFixed(2)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
                
                {/* Diagram 2: DW - Business vs Education */}
                <div>
                  <h4 style={{marginBottom: '15px', color: '#008647'}}>2️⃣ Digital Workplace - Business vs Education</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={[
                      { 
                        name: 'DW Segmentering',
                        Business: businessTotal,
                        Education: appleCRTEducation,
                        Other: totalDW_MSEK - appleTotalMSEK
                      }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis label={{ value: 'MSEK', angle: -90, position: 'insideLeft' }} />
                      <Tooltip formatter={(value) => value.toFixed(2) + ' MSEK'} />
                      <Legend />
                      <Bar dataKey="Business" stackId="a" fill="#4CAF50" name="Business (inkl övrig Apple)" />
                      <Bar dataKey="Education" stackId="a" fill="#2196F3" name="Education (CRT)" />
                      <Bar dataKey="Other" stackId="a" fill="#BDBDBD" name="Övriga tillverkare" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Diagram 3: Apple Total - Business vs Education (vertikala staplar) */}
                <div>
                  <h4 style={{marginBottom: '15px', color: '#008647'}}>3️⃣ Apple Total - Business vs Education ({selectedYear} vs {parseInt(selectedYear)-1})</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={[
                      { 
                        name: 'Business', 
                        [selectedYear]: businessTotal,
                        [parseInt(selectedYear)-1]: prevYear.business
                      },
                      { 
                        name: 'Education', 
                        [selectedYear]: appleCRTEducation,
                        [parseInt(selectedYear)-1]: prevYear.education
                      }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis label={{ value: 'MSEK', angle: -90, position: 'insideLeft' }} />
                      <Tooltip formatter={(value) => value.toFixed(2) + ' MSEK'} />
                      <Legend />
                      <Bar dataKey={selectedYear} fill="#4CAF50" />
                      <Bar dataKey={String(parseInt(selectedYear)-1)} fill="#A8E6CF" />
                    </BarChart>
                  </ResponsiveContainer>
                  
                  {/* Tabell under diagram 3 */}
                  <div style={{marginTop: '15px'}}>
                    <table className="groups-table" style={{fontSize: '12px'}}>
                      <thead>
                        <tr>
                          <th>Segment</th>
                          <th>{selectedYear} (MSEK)</th>
                          <th>{parseInt(selectedYear)-1} (MSEK)</th>
                          <th>Tillväxt (%)</th>
                          <th>Förändring (MSEK)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { name: 'Business', current: businessTotal, previous: prevYear.business },
                          { name: 'Education', current: appleCRTEducation, previous: prevYear.education }
                        ].map(({ name, current, previous }) => {
                          const growth = previous > 0 ? ((current - previous) / previous * 100) : (current > 0 ? 100 : 0);
                          const change = current - previous;
                          return (
                            <tr key={name}>
                              <td>{name}</td>
                              <td>{current.toFixed(2)}</td>
                              <td>{previous.toFixed(2)}</td>
                              <td style={{
                                color: growth > 0 ? '#2e7d32' : (growth < 0 ? '#c62828' : '#666'),
                                fontWeight: 'bold'
                              }}>
                                {growth > 0 ? '↗' : (growth < 0 ? '↘' : '→')} {growth.toFixed(1)}%
                              </td>
                              <td style={{
                                color: change > 0 ? '#2e7d32' : (change < 0 ? '#c62828' : '#666')
                              }}>
                                {change > 0 ? '+' : ''}{change.toFixed(2)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
                
                {/* Diagram 4: Apple vs PC/Andra tillverkare */}
                <div>
                  <h4 style={{marginBottom: '15px', color: '#008647'}}>4️⃣ Apple vs Andra Tillverkare (Topp 10)</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={[
                      { name: 'Apple', value: appleTotalMSEK, fill: '#A8E6CF' },
                      ...manufacturers.map((mfr, idx) => ({
                        name: mfr.name,
                        value: mfr.revenue,
                        fill: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B88B', '#AED6F1'][idx]
                      }))
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                      <YAxis label={{ value: 'MSEK', angle: -90, position: 'insideLeft' }} />
                      <Tooltip formatter={(value) => value.toFixed(2) + ' MSEK'} />
                      <Bar dataKey="value">
                        {[{ name: 'Apple', value: appleTotalMSEK, fill: '#A8E6CF' }, ...manufacturers.map((mfr, idx) => ({
                          name: mfr.name,
                          value: mfr.revenue,
                          fill: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B88B', '#AED6F1'][idx]
                        }))].map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                
                {/* ANTAL-DIAGRAM - Samma som ovan men för antal units */}
                <div style={{gridColumn: '1 / -1', marginTop: '40px', borderTop: '2px solid #008647', paddingTop: '30px'}}>
                  <h3 style={{marginBottom: '20px', color: '#008647'}}>📦 Antal Units - Samma analys</h3>
                </div>
                
                {/* Diagram 1 Antal: Total DW vs Apple */}
                <div>
                  <h4 style={{marginBottom: '15px', color: '#008647'}}>1️⃣ Digital Workplace - Total vs Apple (Antal)</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={[
                      { 
                        name: 'Total DW', 
                        [selectedYear]: totalDW_Qty,
                        [parseInt(selectedYear)-1]: prevYear.totalDWQty
                      },
                      { 
                        name: 'Apple', 
                        [selectedYear]: appleTotalQty,
                        [parseInt(selectedYear)-1]: prevYear.appleQty
                      }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis label={{ value: 'Units', angle: -90, position: 'insideLeft' }} />
                      <Tooltip formatter={(value) => value.toLocaleString('sv-SE') + ' st'} />
                      <Legend />
                      <Bar dataKey={selectedYear} fill="#00a758" />
                      <Bar dataKey={String(parseInt(selectedYear)-1)} fill="#A8E6CF" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Diagram 3 Antal: Business vs Education */}
                <div>
                  <h4 style={{marginBottom: '15px', color: '#008647'}}>3️⃣ Apple - Business vs Education (Antal)</h4>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={[
                      { 
                        name: 'Business', 
                        [selectedYear]: businessTotalQty,
                        [parseInt(selectedYear)-1]: prevYear.businessQty
                      },
                      { 
                        name: 'Education', 
                        [selectedYear]: appleCRTEducationQty,
                        [parseInt(selectedYear)-1]: prevYear.educationQty
                      }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis label={{ value: 'Units', angle: -90, position: 'insideLeft' }} />
                      <Tooltip formatter={(value) => value.toLocaleString('sv-SE') + ' st'} />
                      <Legend />
                      <Bar dataKey={selectedYear} fill="#4CAF50" />
                      <Bar dataKey={String(parseInt(selectedYear)-1)} fill="#A8E6CF" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                
                {/* Diagram 5: Education Program Breakdown */}
                <div style={{gridColumn: '1 / -1'}}>
                  <h4 style={{marginBottom: '15px', color: '#008647'}}>5️⃣ Education - Alla Program ({selectedYear} vs {parseInt(selectedYear)-1})</h4>
                  
                  {/* Tabell med program och tillväxt */}
                  <div style={{marginBottom: '20px', maxHeight: '400px', overflowY: 'auto'}}>
                    <table className="groups-table" style={{fontSize: '13px'}}>
                      <thead style={{position: 'sticky', top: 0, backgroundColor: '#fff', zIndex: 1}}>
                        <tr>
                          <th>Program</th>
                          <th>{selectedYear} (MSEK)</th>
                          <th>{parseInt(selectedYear)-1} (MSEK)</th>
                          <th>Tillväxt (%)</th>
                          <th>Förändring (MSEK)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const allPrograms = new Set([
                            ...Object.keys(educationPrograms),
                            ...Object.keys(prevYear.educationPrograms)
                          ]);
                          return Array.from(allPrograms)
                            .map(prog => {
                              const current = educationPrograms[prog] || 0;
                              const previous = prevYear.educationPrograms[prog] || 0;
                              const growth = previous > 0 ? ((current - previous) / previous * 100) : (current > 0 ? 100 : 0);
                              const change = current - previous;
                              return { prog, current, previous, growth, change };
                            })
                            .sort((a, b) => b.current - a.current)
                            .map(({ prog, current, previous, growth, change }, idx) => (
                              <tr key={prog} style={{backgroundColor: idx % 2 === 0 ? '#fafafa' : '#fff'}}>
                                <td style={{textAlign: 'left'}}>{prog}</td>
                                <td>{current.toFixed(2)}</td>
                                <td>{previous.toFixed(2)}</td>
                                <td style={{
                                  color: growth > 0 ? '#2e7d32' : (growth < 0 ? '#c62828' : '#666'),
                                  fontWeight: 'bold'
                                }}>
                                  {growth > 0 ? '↗' : (growth < 0 ? '↘' : '→')} {growth.toFixed(1)}%
                                </td>
                                <td style={{
                                  color: change > 0 ? '#2e7d32' : (change < 0 ? '#c62828' : '#666')
                                }}>
                                  {change > 0 ? '+' : ''}{change.toFixed(2)}
                                </td>
                              </tr>
                            ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                  
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={
                      // Kombinera alla program från båda åren
                      (() => {
                        const allPrograms = new Set([
                          ...Object.keys(educationPrograms),
                          ...Object.keys(prevYear.educationPrograms)
                        ]);
                        return Array.from(allPrograms).map(prog => ({
                          name: prog.length > 40 ? prog.substring(0, 40) + '...' : prog,
                          fullName: prog,
                          [selectedYear]: educationPrograms[prog] || 0,
                          [parseInt(selectedYear)-1]: prevYear.educationPrograms[prog] || 0
                        })).sort((a, b) => b[selectedYear] - a[selectedYear]);
                      })()
                    }>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="name" 
                        angle={-45} 
                        textAnchor="end" 
                        height={150}
                        interval={0}
                        style={{fontSize: '11px'}}
                      />
                      <YAxis label={{ value: 'MSEK', angle: -90, position: 'insideLeft' }} />
                      <Tooltip 
                        formatter={(value) => value.toFixed(2) + ' MSEK'}
                        labelFormatter={(label, payload) => {
                          if (payload && payload[0]) {
                            return payload[0].payload.fullName;
                          }
                          return label;
                        }}
                      />
                      <Legend />
                      <Bar dataKey={selectedYear} fill="#2196F3" />
                      <Bar dataKey={String(parseInt(selectedYear)-1)} fill="#90CAF9" />
                    </BarChart>
                  </ResponsiveContainer>
                  <p style={{marginTop: '10px', fontSize: '13px', textAlign: 'center', color: '#666'}}>
                    <strong>{selectedYear}:</strong> {Object.keys(educationPrograms).length} program | 
                    <strong> {parseInt(selectedYear)-1}:</strong> {Object.keys(prevYear.educationPrograms).length} program
                  </p>
                </div>
                
                {/* NYA DIAGRAM - Kategorigrupper och Produktklassgrupper */}
                <div style={{gridColumn: '1 / -1', marginTop: '40px', borderTop: '2px solid #008647', paddingTop: '30px'}}>
                  <h3 style={{marginBottom: '20px', color: '#008647'}}>📂 Kategorigrupper Detaljerad Analys</h3>
                </div>
                
                {/* Diagram 6+: Per Kategorigrupp - individuella diagram */}
                {categoryGroups.map((group, groupIndex) => {
                  // Beräkna Apple för denna grupp
                  let appleRevenue = 0;
                  let appleQuantity = 0;
                  let appleRevenuePrev = 0;
                  let appleQuantityPrev = 0;
                  
                  // CRT Business/Education breakdown för Apple
                  let appleCRTBusinessRev = 0;
                  let appleCRTBusinessQty = 0;
                  let appleCRTEducationRev = 0;
                  let appleCRTEducationQty = 0;
                  let appleCRTBusinessRevPrev = 0;
                  let appleCRTBusinessQtyPrev = 0;
                  let appleCRTEducationRevPrev = 0;
                  let appleCRTEducationQtyPrev = 0;
                  
                  // Current year Apple
                  [...categoryData.digitalWorkplace, ...categoryData.hybridPlatforms].forEach(row => {
                    if (group.categories && group.categories.includes(row.CatLevel_Id4) && row.MfrName === 'Apple') {
                      appleRevenue += parseFloat(row.RadbeloppSEK) || 0;
                      appleQuantity += parseFloat(row.Antal) || 0;
                    }
                  });
                  
                  // Previous year Apple
                  [...previousCategoryData.digitalWorkplace, ...previousCategoryData.hybridPlatforms].forEach(row => {
                    if (group.categories && group.categories.includes(row.CatLevel_Id4) && row.MfrName === 'Apple') {
                      appleRevenuePrev += parseFloat(row.RadbeloppSEK) || 0;
                      appleQuantityPrev += parseFloat(row.Antal) || 0;
                    }
                  });
                  
                  // Hitta Education programgrupp för att veta vilka program som är education
                  const educationProgramGroup = programGroups.find(pg => pg.name === 'Education');
                  const educationPrograms = educationProgramGroup ? educationProgramGroup.programs : [];
                  const businessProgramGroup = programGroups.find(pg => pg.name === 'Business');
                  const businessPrograms = businessProgramGroup ? businessProgramGroup.programs : [];
                  
                  // Matcha CRT data med denna kategorigrupp via ProductClass
                  // Detta är en förenklad matchning - vi kan behöva göra mer sofistikerad mapping
                  if (crtData && crtData.Full && appleRevenue > 0) {
                    crtData.Full.forEach(row => {
                      // Försök matcha ProductClass med kategorier
                      // Förenklad logik: om gruppen heter "iPhone", "iPad", "MAC" etc, matcha produktklasser
                      const groupNameLower = group.name.toLowerCase();
                      const productClassLower = (row.ProductClass || '').toLowerCase();
                      
                      let isMatch = false;
                      if (groupNameLower.includes('iphone') && productClassLower.includes('iphone')) isMatch = true;
                      if (groupNameLower.includes('ipad') && productClassLower.includes('ipad')) isMatch = true;
                      if (groupNameLower.includes('mac') && (productClassLower.includes('mac') || productClassLower.includes('imac'))) isMatch = true;
                      
                      if (isMatch) {
                        const rev = (parseFloat(row.TotalPrice) || 0);
                        const qty = parseFloat(row.Quantity) || 0;
                        
                        if (educationPrograms.includes(row.Program)) {
                          appleCRTEducationRev += rev;
                          appleCRTEducationQty += qty;
                        } else if (businessPrograms.includes(row.Program)) {
                          appleCRTBusinessRev += rev;
                          appleCRTBusinessQty += qty;
                        }
                      }
                    });
                  }
                  
                  // Previous year CRT
                  if (previousCRTData && previousCRTData.Full && appleRevenuePrev > 0) {
                    previousCRTData.Full.forEach(row => {
                      const groupNameLower = group.name.toLowerCase();
                      const productClassLower = (row.ProductClass || '').toLowerCase();
                      
                      let isMatch = false;
                      if (groupNameLower.includes('iphone') && productClassLower.includes('iphone')) isMatch = true;
                      if (groupNameLower.includes('ipad') && productClassLower.includes('ipad')) isMatch = true;
                      if (groupNameLower.includes('mac') && (productClassLower.includes('mac') || productClassLower.includes('imac'))) isMatch = true;
                      
                      if (isMatch) {
                        const rev = (parseFloat(row.TotalPrice) || 0);
                        const qty = parseFloat(row.Quantity) || 0;
                        
                        if (educationPrograms.includes(row.Program)) {
                          appleCRTEducationRevPrev += rev;
                          appleCRTEducationQtyPrev += qty;
                        } else if (businessPrograms.includes(row.Program)) {
                          appleCRTBusinessRevPrev += rev;
                          appleCRTBusinessQtyPrev += qty;
                        }
                      }
                    });
                  }
                  
                  // Konvertera CRT till MSEK
                  const appleCRTBusinessRevMSEK = appleCRTBusinessRev / 1000000;
                  const appleCRTEducationRevMSEK = appleCRTEducationRev / 1000000;
                  const appleCRTBusinessRevPrevMSEK = appleCRTBusinessRevPrev / 1000000;
                  const appleCRTEducationRevPrevMSEK = appleCRTEducationRevPrev / 1000000;
                  
                  const hasCRTData = (appleCRTBusinessRev + appleCRTEducationRev) > 0;
                  
                  // Beräkna andra tillverkare för denna grupp
                  const otherManufacturers = {};
                  const otherManufacturersPrev = {};
                  
                  // Current year others
                  [...categoryData.digitalWorkplace, ...categoryData.hybridPlatforms].forEach(row => {
                    if (group.categories && group.categories.includes(row.CatLevel_Id4) && row.MfrName !== 'Apple') {
                      if (!otherManufacturers[row.MfrName]) {
                        otherManufacturers[row.MfrName] = { revenue: 0, quantity: 0 };
                      }
                      otherManufacturers[row.MfrName].revenue += parseFloat(row.RadbeloppSEK) || 0;
                      otherManufacturers[row.MfrName].quantity += parseFloat(row.Antal) || 0;
                    }
                  });
                  
                  // Previous year others
                  [...previousCategoryData.digitalWorkplace, ...previousCategoryData.hybridPlatforms].forEach(row => {
                    if (group.categories && group.categories.includes(row.CatLevel_Id4) && row.MfrName !== 'Apple') {
                      if (!otherManufacturersPrev[row.MfrName]) {
                        otherManufacturersPrev[row.MfrName] = { revenue: 0, quantity: 0 };
                      }
                      otherManufacturersPrev[row.MfrName].revenue += parseFloat(row.RadbeloppSEK) || 0;
                      otherManufacturersPrev[row.MfrName].quantity += parseFloat(row.Antal) || 0;
                    }
                  });
                  
                  // Sortera och ta topp 10 andra tillverkare
                  const top10Others = Object.entries(otherManufacturers)
                    .map(([name, data]) => ({ name, ...data }))
                    .sort((a, b) => b.revenue - a.revenue)
                    .slice(0, 10);
                  
                  // Konvertera till MSEK
                  const appleRevMSEK = appleRevenue / 1000000;
                  const appleRevPrevMSEK = appleRevenuePrev / 1000000;
                  
                  // Beräkna tillväxt för Apple
                  const appleGrowth = appleRevPrevMSEK > 0 
                    ? ((appleRevMSEK - appleRevPrevMSEK) / appleRevPrevMSEK * 100) 
                    : (appleRevMSEK > 0 ? 100 : 0);
                  const appleGrowthQty = appleQuantityPrev > 0
                    ? ((appleQuantity - appleQuantityPrev) / appleQuantityPrev * 100)
                    : (appleQuantity > 0 ? 100 : 0);
                  
                  // Skapa chart data
                  const chartData = [
                    {
                      name: 'Apple',
                      [selectedYear]: appleRevMSEK,
                      [parseInt(selectedYear)-1]: appleRevPrevMSEK
                    },
                    ...top10Others.map(mfr => {
                      const prevData = otherManufacturersPrev[mfr.name] || { revenue: 0, quantity: 0 };
                      return {
                        name: mfr.name,
                        [selectedYear]: mfr.revenue / 1000000,
                        [parseInt(selectedYear)-1]: prevData.revenue / 1000000
                      };
                    })
                  ];
                  
                  // Tabell data med tillväxt
                  const tableData = [
                    {
                      name: 'Apple',
                      current: appleRevMSEK,
                      previous: appleRevPrevMSEK,
                      currentQty: appleQuantity,
                      previousQty: appleQuantityPrev,
                      growth: appleGrowth,
                      growthQty: appleGrowthQty
                    },
                    ...top10Others.map(mfr => {
                      const prevData = otherManufacturersPrev[mfr.name] || { revenue: 0, quantity: 0 };
                      const currentRev = mfr.revenue / 1000000;
                      const prevRev = prevData.revenue / 1000000;
                      const growth = prevRev > 0 ? ((currentRev - prevRev) / prevRev * 100) : (currentRev > 0 ? 100 : 0);
                      const growthQty = prevData.quantity > 0 ? ((mfr.quantity - prevData.quantity) / prevData.quantity * 100) : (mfr.quantity > 0 ? 100 : 0);
                      return {
                        name: mfr.name,
                        current: currentRev,
                        previous: prevRev,
                        currentQty: mfr.quantity,
                        previousQty: prevData.quantity,
                        growth,
                        growthQty
                      };
                    })
                  ];
                  
                  return (
                    <div key={group.id || groupIndex} style={{gridColumn: '1 / -1', marginBottom: '40px'}}>
                      <h4 style={{marginBottom: '15px', color: '#008647'}}>
                        6️⃣.{groupIndex + 1} {group.name} - Apple vs Andra Tillverkare (Topp 10)
                      </h4>
                      
                      {/* Chart */}
                      <ResponsiveContainer width="100%" height={350}>
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" angle={-45} textAnchor="end" height={120} />
                          <YAxis label={{ value: 'MSEK', angle: -90, position: 'insideLeft' }} />
                          <Tooltip formatter={(value) => value.toFixed(2) + ' MSEK'} />
                          <Legend />
                          <Bar dataKey={selectedYear} fill="#00a758" />
                          <Bar dataKey={parseInt(selectedYear)-1} fill="#A8E6CF" />
                        </BarChart>
                      </ResponsiveContainer>
                      
                      {/* Tabell med tillväxt */}
                      <div style={{marginTop: '20px'}}>
                        <table className="groups-table" style={{fontSize: '12px'}}>
                          <thead>
                            <tr>
                              <th>Tillverkare</th>
                              <th>{selectedYear} Oms (MSEK)</th>
                              <th>{parseInt(selectedYear)-1} Oms (MSEK)</th>
                              <th>Tillväxt Oms (%)</th>
                              <th>{selectedYear} Antal</th>
                              <th>{parseInt(selectedYear)-1} Antal</th>
                              <th>Tillväxt Antal (%)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {tableData.map((row, idx) => (
                              <tr key={row.name} style={{
                                backgroundColor: row.name === 'Apple' ? '#e8f5e9' : (idx % 2 === 0 ? '#fafafa' : '#fff'),
                                fontWeight: row.name === 'Apple' ? 'bold' : 'normal'
                              }}>
                                <td style={{textAlign: 'left'}}>{row.name}</td>
                                <td>{row.current.toFixed(2)}</td>
                                <td>{row.previous.toFixed(2)}</td>
                                <td style={{
                                  color: row.growth > 0 ? '#2e7d32' : (row.growth < 0 ? '#c62828' : '#666'),
                                  fontWeight: 'bold'
                                }}>
                                  {row.growth > 0 ? '↗' : (row.growth < 0 ? '↘' : '→')} {row.growth.toFixed(1)}%
                                </td>
                                <td>{row.currentQty.toLocaleString('sv-SE')}</td>
                                <td>{row.previousQty.toLocaleString('sv-SE')}</td>
                                <td style={{
                                  color: row.growthQty > 0 ? '#2e7d32' : (row.growthQty < 0 ? '#c62828' : '#666'),
                                  fontWeight: 'bold'
                                }}>
                                  {row.growthQty > 0 ? '↗' : (row.growthQty < 0 ? '↘' : '→')} {row.growthQty.toFixed(1)}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        
                        {/* CRT Business/Education breakdown för Apple */}
                        {hasCRTData && (
                          <div style={{marginTop: '30px', padding: '15px', backgroundColor: '#f0f7ff', borderRadius: '8px', border: '1px solid #90caf9'}}>
                            <h5 style={{marginBottom: '10px', color: '#1565c0'}}>🍎 Apple CRT - Business vs Education Split</h5>
                            <table className="groups-table" style={{fontSize: '12px'}}>
                              <thead>
                                <tr>
                                  <th>Segment</th>
                                  <th>{selectedYear} Oms (MSEK)</th>
                                  <th>{parseInt(selectedYear)-1} Oms (MSEK)</th>
                                  <th>Tillväxt Oms (%)</th>
                                  <th>{selectedYear} Antal</th>
                                  <th>{parseInt(selectedYear)-1} Antal</th>
                                  <th>Tillväxt Antal (%)</th>
                                </tr>
                              </thead>
                              <tbody>
                                <tr style={{backgroundColor: '#fff3e0'}}>
                                  <td style={{textAlign: 'left', fontWeight: 'bold'}}>Business</td>
                                  <td>{appleCRTBusinessRevMSEK.toFixed(2)}</td>
                                  <td>{appleCRTBusinessRevPrevMSEK.toFixed(2)}</td>
                                  <td style={{
                                    color: appleCRTBusinessRevPrevMSEK > 0 && appleCRTBusinessRevMSEK > appleCRTBusinessRevPrevMSEK ? '#2e7d32' : 
                                          (appleCRTBusinessRevMSEK < appleCRTBusinessRevPrevMSEK ? '#c62828' : '#666'),
                                    fontWeight: 'bold'
                                  }}>
                                    {appleCRTBusinessRevPrevMSEK > 0 ? (
                                      <>
                                        {appleCRTBusinessRevMSEK > appleCRTBusinessRevPrevMSEK ? '↗' : (appleCRTBusinessRevMSEK < appleCRTBusinessRevPrevMSEK ? '↘' : '→')}
                                        {' '}
                                        {(((appleCRTBusinessRevMSEK - appleCRTBusinessRevPrevMSEK) / appleCRTBusinessRevPrevMSEK) * 100).toFixed(1)}%
                                      </>
                                    ) : (appleCRTBusinessRevMSEK > 0 ? '↗ 100.0%' : '→ 0.0%')}
                                  </td>
                                  <td>{appleCRTBusinessQty.toLocaleString('sv-SE')}</td>
                                  <td>{appleCRTBusinessQtyPrev.toLocaleString('sv-SE')}</td>
                                  <td style={{
                                    color: appleCRTBusinessQtyPrev > 0 && appleCRTBusinessQty > appleCRTBusinessQtyPrev ? '#2e7d32' : 
                                          (appleCRTBusinessQty < appleCRTBusinessQtyPrev ? '#c62828' : '#666'),
                                    fontWeight: 'bold'
                                  }}>
                                    {appleCRTBusinessQtyPrev > 0 ? (
                                      <>
                                        {appleCRTBusinessQty > appleCRTBusinessQtyPrev ? '↗' : (appleCRTBusinessQty < appleCRTBusinessQtyPrev ? '↘' : '→')}
                                        {' '}
                                        {(((appleCRTBusinessQty - appleCRTBusinessQtyPrev) / appleCRTBusinessQtyPrev) * 100).toFixed(1)}%
                                      </>
                                    ) : (appleCRTBusinessQty > 0 ? '↗ 100.0%' : '→ 0.0%')}
                                  </td>
                                </tr>
                                <tr style={{backgroundColor: '#e1f5fe'}}>
                                  <td style={{textAlign: 'left', fontWeight: 'bold'}}>Education</td>
                                  <td>{appleCRTEducationRevMSEK.toFixed(2)}</td>
                                  <td>{appleCRTEducationRevPrevMSEK.toFixed(2)}</td>
                                  <td style={{
                                    color: appleCRTEducationRevPrevMSEK > 0 && appleCRTEducationRevMSEK > appleCRTEducationRevPrevMSEK ? '#2e7d32' : 
                                          (appleCRTEducationRevMSEK < appleCRTEducationRevPrevMSEK ? '#c62828' : '#666'),
                                    fontWeight: 'bold'
                                  }}>
                                    {appleCRTEducationRevPrevMSEK > 0 ? (
                                      <>
                                        {appleCRTEducationRevMSEK > appleCRTEducationRevPrevMSEK ? '↗' : (appleCRTEducationRevMSEK < appleCRTEducationRevPrevMSEK ? '↘' : '→')}
                                        {' '}
                                        {(((appleCRTEducationRevMSEK - appleCRTEducationRevPrevMSEK) / appleCRTEducationRevPrevMSEK) * 100).toFixed(1)}%
                                      </>
                                    ) : (appleCRTEducationRevMSEK > 0 ? '↗ 100.0%' : '→ 0.0%')}
                                  </td>
                                  <td>{appleCRTEducationQty.toLocaleString('sv-SE')}</td>
                                  <td>{appleCRTEducationQtyPrev.toLocaleString('sv-SE')}</td>
                                  <td style={{
                                    color: appleCRTEducationQtyPrev > 0 && appleCRTEducationQty > appleCRTEducationQtyPrev ? '#2e7d32' : 
                                          (appleCRTEducationQty < appleCRTEducationQtyPrev ? '#c62828' : '#666'),
                                    fontWeight: 'bold'
                                  }}>
                                    {appleCRTEducationQtyPrev > 0 ? (
                                      <>
                                        {appleCRTEducationQty > appleCRTEducationQtyPrev ? '↗' : (appleCRTEducationQty < appleCRTEducationQtyPrev ? '↘' : '→')}
                                        {' '}
                                        {(((appleCRTEducationQty - appleCRTEducationQtyPrev) / appleCRTEducationQtyPrev) * 100).toFixed(1)}%
                                      </>
                                    ) : (appleCRTEducationQty > 0 ? '↗ 100.0%' : '→ 0.0%')}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                            <p style={{marginTop: '10px', fontSize: '11px', color: '#666', fontStyle: 'italic'}}>
                              💡 Denna data kommer från Apple CRT och visar splitten mellan Business och Education program för denna kategori.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                
                {/* Diagram 7: Produktklassgrupper */}
                <div style={{gridColumn: '1 / -1', marginTop: '40px'}}>
                  <h4 style={{marginBottom: '15px', color: '#008647'}}>7️⃣ Per Produktklassgrupp ({selectedYear})</h4>
                  {(() => {
                    // Beräkna per produktklassgrupp
                    const productClassGroupData = {};
                    
                    if (selectedProductClassGroup && productClassGroups.length > 0) {
                      const group = productClassGroups.find(g => g.name === selectedProductClassGroup);
                      if (group && group.productClasses) {
                        // Räkna bara den valda gruppen
                        let revenue = 0;
                        let quantity = 0;
                        
                        if (crtData && crtData.Full) {
                          crtData.Full.forEach(row => {
                            if (group.productClasses.includes(row.ProductClass)) {
                              revenue += (parseFloat(row.TotalPrice) || 0) / 1000000;
                              quantity += parseFloat(row.Quantity) || 0;
                            }
                          });
                        }
                        
                        productClassGroupData[group.name] = { revenue, quantity };
                      }
                    } else {
                      // Visa alla produktklassgrupper
                      productClassGroups.forEach(group => {
                        let revenue = 0;
                        let quantity = 0;
                        
                        if (crtData && crtData.Full) {
                          crtData.Full.forEach(row => {
                            if (group.productClasses && group.productClasses.includes(row.ProductClass)) {
                              revenue += (parseFloat(row.TotalPrice) || 0) / 1000000;
                              quantity += parseFloat(row.Quantity) || 0;
                            }
                          });
                        }
                        
                        if (revenue > 0 || quantity > 0) {
                          productClassGroupData[group.name] = { revenue, quantity };
                        }
                      });
                    }
                    
                    const productClassGroupArray = Object.entries(productClassGroupData)
                      .map(([name, data]) => ({ name, ...data }))
                      .sort((a, b) => b.revenue - a.revenue);
                    
                    return (
                      <>
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={productClassGroupArray}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                            <YAxis label={{ value: 'MSEK', angle: -90, position: 'insideLeft' }} />
                            <Tooltip formatter={(value) => value.toFixed(2) + ' MSEK'} />
                            <Bar dataKey="revenue" fill="#2196F3" />
                          </BarChart>
                        </ResponsiveContainer>
                        
                        {/* Tabell */}
                        <div style={{marginTop: '15px'}}>
                          <table className="groups-table" style={{fontSize: '12px'}}>
                            <thead>
                              <tr>
                                <th>Produktklassgrupp</th>
                                <th>Omsättning (MSEK)</th>
                                <th>Antal units</th>
                              </tr>
                            </thead>
                            <tbody>
                              {productClassGroupArray.map(({ name, revenue, quantity }) => (
                                <tr key={name}>
                                  <td>{name}</td>
                                  <td>{revenue.toFixed(2)}</td>
                                  <td>{quantity.toLocaleString('sv-SE')}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    );
                  })()}
                </div>
                
              </div>
            );
          })()}
          
          {/* Debug tabell */}
          <div style={{marginTop: '30px'}}>
            <h4 style={{marginBottom: '15px', color: '#008647'}}>🔍 Debug - Beräkningsdetaljer</h4>
            {(() => {
              const appleDW_Revenue = (filteredCategoryData.byManufacturer?.['Apple']?.revenue || 0);
              const appleDW_MSEK = appleDW_Revenue / 1000000;
              const appleCRT_MSEK = filteredCRTData.revenue;
              const appleOther_MSEK = Math.max(0, appleDW_MSEK - appleCRT_MSEK);
              
              return (
                <>
                  <div style={{
                    padding: '12px',
                    backgroundColor: appleCRT_MSEK > appleDW_MSEK ? '#ffebee' : '#e8f5e9',
                    borderRadius: '8px',
                    marginBottom: '15px',
                    fontSize: '13px'
                  }}>
                    {appleCRT_MSEK > appleDW_MSEK ? (
                      <span style={{color: '#c62828'}}>
                        ⚠️ <strong>VARNING:</strong> CRT-data ({appleCRT_MSEK.toFixed(2)} MSEK) är större än Apple från DW ({appleDW_MSEK.toFixed(2)} MSEK). 
                        Detta betyder att CRT innehåller produkter som inte finns i Digital Workplace-data (t.ex. iPads, tillbehör, etc.)
                      </span>
                    ) : (
                      <span style={{color: '#2e7d32'}}>
                        ✅ Apple DW ({appleDW_MSEK.toFixed(2)} MSEK) ≥ CRT ({appleCRT_MSEK.toFixed(2)} MSEK). Övrig Apple = {appleOther_MSEK.toFixed(2)} MSEK
                      </span>
                    )}
                  </div>
                  
                  <table className="groups-table" style={{fontSize: '13px'}}>
                    <thead>
                      <tr>
                        <th>Beskrivning</th>
                        <th>Värde (MSEK)</th>
                        <th>Antal units</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{backgroundColor: '#f0fdf4', fontWeight: 'bold'}}>
                        <td>📊 Total Digital Workplace</td>
                        <td>{filteredCategoryData.revenue.toFixed(2)}</td>
                        <td>{filteredCategoryData.quantity.toLocaleString('sv-SE')}</td>
                      </tr>
                      <tr style={{backgroundColor: '#e8f5e9'}}>
                        <td style={{paddingLeft: '20px'}}>🍏 Apple (från DW)</td>
                        <td>{appleDW_MSEK.toFixed(2)}</td>
                        <td>{(filteredCategoryData.byManufacturer?.['Apple']?.quantity || 0).toLocaleString('sv-SE')}</td>
                      </tr>
                      <tr style={{backgroundColor: '#fff3e0'}}>
                        <td style={{paddingLeft: '40px'}}>📦 Apple CRT Total</td>
                        <td>{appleCRT_MSEK.toFixed(2)}</td>
                        <td>{filteredCRTData.quantity.toLocaleString('sv-SE')}</td>
                      </tr>
                      <tr style={{backgroundColor: '#fff9e6'}}>
                        <td style={{paddingLeft: '60px'}}>💼 Business (CRT)</td>
                        <td>{(filteredCRTData.byProgramGroup?.['Business']?.revenue || 0).toFixed(2)}</td>
                        <td>{(filteredCRTData.byProgramGroup?.['Business']?.quantity || 0).toLocaleString('sv-SE')}</td>
                      </tr>
                      <tr style={{backgroundColor: '#fff9e6'}}>
                        <td style={{paddingLeft: '60px'}}>🎓 Education (CRT)</td>
                        <td>{(filteredCRTData.byProgramGroup?.['Education']?.revenue || 0).toFixed(2)}</td>
                        <td>{(filteredCRTData.byProgramGroup?.['Education']?.quantity || 0).toLocaleString('sv-SE')}</td>
                      </tr>
                      <tr style={{backgroundColor: '#fff9e6'}}>
                        <td style={{paddingLeft: '60px'}}>🏫 K12 (CRT)</td>
                        <td>{(filteredCRTData.byProgramGroup?.['K12']?.revenue || 0).toFixed(2)}</td>
                        <td>{(filteredCRTData.byProgramGroup?.['K12']?.quantity || 0).toLocaleString('sv-SE')}</td>
                      </tr>
                      <tr style={{backgroundColor: appleOther_MSEK > 0 ? '#e1f5fe' : '#ffebee'}}>
                        <td style={{paddingLeft: '40px'}}>📱 Apple Övrig (DW - CRT)</td>
                        <td>{appleOther_MSEK.toFixed(2)}</td>
                        <td>{Math.max(0, (filteredCategoryData.byManufacturer?.['Apple']?.quantity || 0) - filteredCRTData.quantity).toLocaleString('sv-SE')}</td>
                      </tr>
                      {Object.entries(filteredCategoryData.byManufacturer || {})
                        .filter(([name]) => name !== 'Apple')
                        .sort((a, b) => b[1].revenue - a[1].revenue)
                        .slice(0, 10)
                        .map(([name, data], index) => (
                          <tr key={name} style={{backgroundColor: index % 2 === 0 ? '#fafafa' : '#fff'}}>
                            <td style={{paddingLeft: '20px'}}>💻 {name}</td>
                            <td>{(data.revenue / 1000000).toFixed(2)}</td>
                            <td>{data.quantity.toLocaleString('sv-SE')}</td>
                          </tr>
                        ))
                      }
                      <tr style={{backgroundColor: '#f5f5f5', fontWeight: 'bold', borderTop: '2px solid #ddd'}}>
                        <td>🔢 Summa PC (topp 10)</td>
                        <td>
                          {Object.entries(filteredCategoryData.byManufacturer || {})
                            .filter(([name]) => name !== 'Apple')
                            .sort((a, b) => b[1].revenue - a[1].revenue)
                            .slice(0, 10)
                            .reduce((sum, [, data]) => sum + data.revenue / 1000000, 0)
                            .toFixed(2)
                          }
                        </td>
                        <td>
                          {Object.entries(filteredCategoryData.byManufacturer || {})
                            .filter(([name]) => name !== 'Apple')
                            .sort((a, b) => b[1].revenue - a[1].revenue)
                            .slice(0, 10)
                            .reduce((sum, [, data]) => sum + data.quantity, 0)
                            .toLocaleString('sv-SE')
                          }
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="groups-table-container">
        <h3 style={{marginBottom: '20px', color: '#008647'}}>📊 Dataöversikt - {selectedYear}</h3>
        <table className="groups-table">
          <thead>
            <tr>
              <th>Datakälla</th>
              <th>Antal units</th>
              <th>Omsättning (MSEK)</th>
              <th>Andel av master (%)</th>
            </tr>
          </thead>
          <tbody>
            <tr style={{backgroundColor: '#f0fdf4', fontWeight: 'bold'}}>
              <td>📦 Master Data (Filtrerad)</td>
              <td>{filteredCategoryData.quantity.toLocaleString('sv-SE')}</td>
              <td>{filteredCategoryData.revenue.toFixed(2)}</td>
              <td>100%</td>
            </tr>
            <tr>
              <td style={{paddingLeft: '30px'}}>🍎 Apple CRT (Overlay)</td>
              <td>{filteredCRTData.quantity.toLocaleString('sv-SE')}</td>
              <td>{filteredCRTData.revenue.toFixed(2)}</td>
              <td>
                {filteredCategoryData.quantity > 0 
                  ? ((filteredCRTData.quantity / filteredCategoryData.quantity) * 100).toFixed(1) + '%'
                  : '0%'}
              </td>
            </tr>
            <tr style={{backgroundColor: '#fef3f2'}}>
              <td style={{paddingLeft: '30px'}}>📊 Övrig (Master - CRT)</td>
              <td>{Math.max(0, filteredCategoryData.quantity - filteredCRTData.quantity).toLocaleString('sv-SE')}</td>
              <td>{Math.max(0, filteredCategoryData.revenue - filteredCRTData.revenue).toFixed(2)}</td>
              <td>
                {filteredCategoryData.quantity > 0 
                  ? (Math.max(0, (filteredCategoryData.quantity - filteredCRTData.quantity) / filteredCategoryData.quantity) * 100).toFixed(1) + '%'
                  : '0%'}
              </td>
            </tr>
          </tbody>
        </table>
        
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#f0f9ff',
          borderRadius: '8px',
          fontSize: '14px',
          color: '#666'
        }}>
          <strong>ℹ️ Förklaring:</strong>
          <ul style={{marginTop: '8px', marginLeft: '20px', lineHeight: '1.8'}}>
            <li><strong>Master Data:</strong> All data från Kategorijämförelse (DigitalWorkplace + HybridPlatforms)</li>
            <li><strong>Apple CRT Overlay:</strong> Visar vilken del av Master Data som är kopplad till Apple CRT-program</li>
            <li><strong>Övrig:</strong> Den del av Master Data som inte är kopplad till CRT</li>
          </ul>
          <p style={{marginTop: '10px', fontStyle: 'italic'}}>
            💡 CRT summeras INTE till master data - det är samma transaktioner, bara taggade med program-information
          </p>
        </div>
      </div>
    </div>
  );
};

export default CategoryCRTAnalysis;
