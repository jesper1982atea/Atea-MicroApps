import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, LabelList } from 'recharts';
import pptxgen from 'pptxgenjs';

// Custom Label för att visa text inuti bars
const CustomBarLabel = (props) => {
  const { x, y, width, height, value, name, totalValue, totalKey } = props;
  
  // Visa bara om stapeln är tillräckligt hög
  if (height < 30 || !value) return null;
  
  const percentage = totalValue > 0 ? ((value / totalValue) * 100).toFixed(0) : '0';
  
  // Korta programnamn för att få plats
  const shortName = name.length > 30 ? name.substring(0, 27) + '...' : name;
  
  return (
    <text
      x={x + width / 2}
      y={y + height / 2}
      fill="white"
      textAnchor="middle"
      dominantBaseline="middle"
      style={{ fontSize: '11px', fontWeight: 'bold', textShadow: '1px 1px 2px rgba(0,0,0,0.5)' }}
    >
      <tspan x={x + width / 2} dy="-6">{shortName}</tspan>
      <tspan x={x + width / 2} dy="14">{value.toFixed(1)} {totalKey === 'price' ? 'M' : ''} ({percentage}%)</tspan>
    </text>
  );
};

// Custom Tooltip som visar värde och procent
const CustomTooltip = ({ active, payload, label, totalKey }) => {
  if (!active || !payload || payload.length === 0) return null;

  // Beräkna total för denna produktklassgrupp
  const total = payload.reduce((sum, entry) => sum + (entry.value || 0), 0);

  return (
    <div style={{
      background: 'white',
      border: '2px solid #00a758',
      borderRadius: '8px',
      padding: '15px',
      boxShadow: '0 4px 8px rgba(0,0,0,0.15)'
    }}>
      <p style={{fontWeight: 'bold', marginBottom: '10px', color: '#008647'}}>
        {label}
      </p>
      <p style={{fontWeight: 'bold', marginBottom: '8px', borderBottom: '1px solid #ddd', paddingBottom: '5px'}}>
        Total: {total.toFixed(2)} {totalKey === 'price' ? 'MSEK' : 'st'}
      </p>
      {payload.map((entry, index) => {
        const percentage = total > 0 ? ((entry.value / total) * 100).toFixed(1) : '0.0';
        return (
          <div key={index} style={{marginBottom: '5px'}}>
            <span style={{
              display: 'inline-block',
              width: '12px',
              height: '12px',
              backgroundColor: entry.color,
              marginRight: '8px',
              borderRadius: '2px'
            }}></span>
            <span style={{fontWeight: '500'}}>{entry.name}:</span>
            <br/>
            <span style={{marginLeft: '20px', color: '#666'}}>
              {entry.value.toFixed(2)} {totalKey === 'price' ? 'MSEK' : 'st'} 
              <strong style={{color: '#00a758', marginLeft: '8px'}}>({percentage}%)</strong>
            </span>
          </div>
        );
      })}
    </div>
  );
};

const AppleCRTAnalysis = () => {
  const [crtData, setCrtData] = useState({});
  const [previousYearData, setPreviousYearData] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState('2024');
  const [availableYears, setAvailableYears] = useState([]);
  const [programGroups, setProgramGroups] = useState([]);
  const [productClassGroups, setProductClassGroups] = useState([]);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showCreateProductClassGroup, setShowCreateProductClassGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedPrograms, setSelectedPrograms] = useState([]);
  const [selectedProductClasses, setSelectedProductClasses] = useState([]);
  const [availablePrograms, setAvailablePrograms] = useState([]);
  const [availableProductClasses, setAvailableProductClasses] = useState([]);
  const [editingGroup, setEditingGroup] = useState(null);
  const [editingProductClassGroup, setEditingProductClassGroup] = useState(null);
  const [selectedProductClassGroupsForChart, setSelectedProductClassGroupsForChart] = useState([]);
  const [showChartSettings, setShowChartSettings] = useState(false);
  const [showYearComparison, setShowYearComparison] = useState(true);
  const [expandedTableRows, setExpandedTableRows] = useState([]);

  useEffect(() => {
    loadCRTData();
    loadSavedGroups();
    loadSavedProductClassGroups();
  }, []);

  useEffect(() => {
    if (selectedYear) {
      loadCRTData();
    }
  }, [selectedYear]);

  // Auto-select all product class groups when they change
  useEffect(() => {
    if (productClassGroups.length > 0) {
      setSelectedProductClassGroupsForChart(productClassGroups.map(g => g.id));
    }
  }, [productClassGroups]);

  const loadSavedGroups = () => {
    const saved = localStorage.getItem('appleCRTProgramGroups');
    if (saved) {
      setProgramGroups(JSON.parse(saved));
    }
  };

  const loadSavedProductClassGroups = () => {
    const saved = localStorage.getItem('appleCRTProductClassGroups');
    if (saved) {
      setProductClassGroups(JSON.parse(saved));
    }
  };

  const saveGroups = (groups) => {
    localStorage.setItem('appleCRTProgramGroups', JSON.stringify(groups));
    setProgramGroups(groups);
  };

  const saveProductClassGroups = (groups) => {
    localStorage.setItem('appleCRTProductClassGroups', JSON.stringify(groups));
    setProductClassGroups(groups);
  };

  const loadCRTData = async () => {
    setLoading(true);
    try {
      // Ladda metadata
      const metadataResponse = await fetch('/data/AppleCrt/metadata.json');
      const metadata = await metadataResponse.json();
      
      const years = Object.keys(metadata).sort().reverse();
      setAvailableYears(years);
      
      if (years.length > 0) {
        const yearToLoad = selectedYear || years[0];
        if (!selectedYear) {
          setSelectedYear(yearToLoad);
        }
        
        // Ladda data för valt år
        const yearDataResponse = await fetch(`/data/AppleCrt/sales-${yearToLoad}.json`);
        const yearData = await yearDataResponse.json();
        
        setCrtData(yearData);
        
        // Ladda föregående år om det finns
        const currentYearIndex = years.indexOf(yearToLoad);
        if (currentYearIndex < years.length - 1) {
          const previousYear = years[currentYearIndex + 1];
          try {
            const previousYearResponse = await fetch(`/data/AppleCrt/sales-${previousYear}.json`);
            const prevYearData = await previousYearResponse.json();
            setPreviousYearData(prevYearData);
          } catch (err) {
            console.log('No previous year data available');
            setPreviousYearData({});
          }
        } else {
          setPreviousYearData({});
        }
        
        // Extrahera unika program
        const programs = new Set();
        const productClasses = new Set();
        Object.values(yearData).flat().forEach(row => {
          if (row.Program) {
            programs.add(row.Program);
          }
          if (row.ProductClass) {
            productClasses.add(row.ProductClass);
          }
        });
        setAvailablePrograms(Array.from(programs).sort());
        setAvailableProductClasses(Array.from(productClasses).sort());
      }
      
    } catch (error) {
      console.error('Error loading CRT data:', error);
    }
    setLoading(false);
  };

  const calculateProductClassGroupData = () => {
    if (!crtData || Object.keys(crtData).length === 0) return [];

    const allData = Object.values(crtData).flat();
    const allPreviousData = previousYearData && Object.keys(previousYearData).length > 0 
      ? Object.values(previousYearData).flat() 
      : [];

    return productClassGroups.map(group => {
      const groupData = allData.filter(row => group.productClasses.includes(row.ProductClass));
      
      const totalQuantity = groupData.reduce((sum, row) => 
        sum + (parseFloat(row.Quantity) || 0), 0
      );
      
      const totalPrice = groupData.reduce((sum, row) => 
        sum + (parseFloat(row.TotalPrice) || 0), 0
      );

      // Beräkna föregående år
      let previousQuantity = 0;
      let previousPrice = 0;
      if (allPreviousData.length > 0) {
        const previousGroupData = allPreviousData.filter(row => 
          group.productClasses.includes(row.ProductClass)
        );
        previousQuantity = previousGroupData.reduce((sum, row) => 
          sum + (parseFloat(row.Quantity) || 0), 0
        );
        previousPrice = previousGroupData.reduce((sum, row) => 
          sum + (parseFloat(row.TotalPrice) || 0), 0
        );
      }

      // Beräkna per program (individuellt, inte programgrupp)
      const programBreakdown = {};
      const programGroupBreakdown = {};
      const uniquePrograms = [...new Set(groupData.map(row => row.Program))];
      
      uniquePrograms.forEach(program => {
        const programData = groupData.filter(row => row.Program === program);
        const programQuantity = programData.reduce((sum, row) => 
          sum + (parseFloat(row.Quantity) || 0), 0
        );
        const programPrice = programData.reduce((sum, row) => 
          sum + (parseFloat(row.TotalPrice) || 0), 0
        );
        
        if (programQuantity > 0 || programPrice > 0) {
          programBreakdown[program + '_quantity'] = programQuantity;
          programBreakdown[program + '_price'] = programPrice / 1000000; // MSEK
        }
      });

      // Beräkna per programgrupp
      programGroups.forEach(programGroup => {
        const pgData = groupData.filter(row => programGroup.programs.includes(row.Program));
        const pgQuantity = pgData.reduce((sum, row) => 
          sum + (parseFloat(row.Quantity) || 0), 0
        );
        const pgPrice = pgData.reduce((sum, row) => 
          sum + (parseFloat(row.TotalPrice) || 0), 0
        );
        
        if (pgQuantity > 0 || pgPrice > 0) {
          programGroupBreakdown[programGroup.name] = {
            quantity: pgQuantity,
            price: pgPrice / 1000000 // MSEK
          };
        }
      });

      return {
        name: group.name,
        quantity: totalQuantity,
        price: totalPrice / 1000000, // MSEK
        previousQuantity: previousQuantity,
        previousPrice: previousPrice / 1000000, // MSEK
        quantityChange: previousQuantity > 0 ? ((totalQuantity - previousQuantity) / previousQuantity * 100) : 0,
        priceChange: previousPrice > 0 ? ((totalPrice - previousPrice) / previousPrice * 100) : 0,
        productClasses: group.productClasses.length,
        programGroupBreakdown: programGroupBreakdown,
        ...programBreakdown
      };
    });
  };

  const calculateProductClassProgramBreakdown = () => {
    if (!crtData || Object.keys(crtData).length === 0) return [];

    const allData = Object.values(crtData).flat();
    const allPreviousData = previousYearData && Object.keys(previousYearData).length > 0 
      ? Object.values(previousYearData).flat() 
      : [];
    const breakdown = [];

    productClassGroups.forEach(group => {
      group.productClasses.forEach(productClass => {
        // Gruppera per program - nuvarande år
        const programData = {};
        
        allData
          .filter(row => row.ProductClass === productClass)
          .forEach(row => {
            if (!programData[row.Program]) {
              programData[row.Program] = {
                quantity: 0,
                price: 0
              };
            }
            programData[row.Program].quantity += parseFloat(row.Quantity) || 0;
            programData[row.Program].price += parseFloat(row.TotalPrice) || 0;
          });

        // Gruppera per program - föregående år
        const previousProgramData = {};
        if (allPreviousData.length > 0) {
          allPreviousData
            .filter(row => row.ProductClass === productClass)
            .forEach(row => {
              if (!previousProgramData[row.Program]) {
                previousProgramData[row.Program] = {
                  quantity: 0,
                  price: 0
                };
              }
              previousProgramData[row.Program].quantity += parseFloat(row.Quantity) || 0;
              previousProgramData[row.Program].price += parseFloat(row.TotalPrice) || 0;
            });
        }

        // Konvertera till array
        Object.entries(programData).forEach(([program, data]) => {
          if (data.quantity > 0 || data.price > 0) {
            // Hitta vilken programgrupp detta program tillhör
            const programGroup = programGroups.find(pg => pg.programs.includes(program));
            
            const prevData = previousProgramData[program] || { quantity: 0, price: 0 };
            const avgUnitPrice = data.quantity > 0 ? data.price / data.quantity : 0;
            const previousAvgUnitPrice = prevData.quantity > 0 ? prevData.price / prevData.quantity : 0;
            
            breakdown.push({
              productClassGroupName: group.name,
              productClass: productClass,
              program: program,
              programGroup: programGroup ? programGroup.name : 'Okategoriserad',
              quantity: data.quantity,
              price: data.price / 1000000, // MSEK
              previousQuantity: prevData.quantity,
              previousPrice: prevData.price / 1000000, // MSEK
              avgUnitPrice: avgUnitPrice,
              previousAvgUnitPrice: previousAvgUnitPrice,
              avgPriceChange: previousAvgUnitPrice > 0 ? ((avgUnitPrice - previousAvgUnitPrice) / previousAvgUnitPrice * 100) : 0
            });
          }
        });
      });
    });

    return breakdown;
  };

  // Ny funktion för att beräkna produktklass-breakdown per programgrupp
  const calculateProductClassByProgramGroup = () => {
    if (!crtData || Object.keys(crtData).length === 0) return [];

    const allData = Object.values(crtData).flat();
    const allPreviousData = previousYearData && Object.keys(previousYearData).length > 0 
      ? Object.values(previousYearData).flat() 
      : [];
    const breakdown = [];

    programGroups.forEach(programGroup => {
      // Hämta alla unika produktklasser för denna programgrupp
      const productClasses = new Set();
      allData
        .filter(row => programGroup.programs.includes(row.Program))
        .forEach(row => {
          if (row.ProductClass) productClasses.add(row.ProductClass);
        });

      productClasses.forEach(productClass => {
        // Beräkna totaler för denna produktklass i programgruppen
        const currentData = allData.filter(row => 
          programGroup.programs.includes(row.Program) && row.ProductClass === productClass
        );

        const quantity = currentData.reduce((sum, row) => sum + (parseFloat(row.Quantity) || 0), 0);
        const price = currentData.reduce((sum, row) => sum + (parseFloat(row.TotalPrice) || 0), 0);

        // Föregående år
        let previousQuantity = 0;
        let previousPrice = 0;
        if (allPreviousData.length > 0) {
          const previousData = allPreviousData.filter(row =>
            programGroup.programs.includes(row.Program) && row.ProductClass === productClass
          );
          previousQuantity = previousData.reduce((sum, row) => sum + (parseFloat(row.Quantity) || 0), 0);
          previousPrice = previousData.reduce((sum, row) => sum + (parseFloat(row.TotalPrice) || 0), 0);
        }

        const avgUnitPrice = quantity > 0 ? price / quantity : 0;
        const previousAvgUnitPrice = previousQuantity > 0 ? previousPrice / previousQuantity : 0;

        if (quantity > 0 || previousQuantity > 0) {
          breakdown.push({
            programGroupName: programGroup.name,
            productClass: productClass,
            quantity: quantity,
            price: price / 1000000, // MSEK
            previousQuantity: previousQuantity,
            previousPrice: previousPrice / 1000000, // MSEK
            quantityChange: previousQuantity > 0 ? ((quantity - previousQuantity) / previousQuantity * 100) : 0,
            priceChange: previousPrice > 0 ? ((price - previousPrice) / previousPrice * 100) : 0,
            avgUnitPrice: avgUnitPrice,
            previousAvgUnitPrice: previousAvgUnitPrice,
            avgPriceChange: previousAvgUnitPrice > 0 ? ((avgUnitPrice - previousAvgUnitPrice) / previousAvgUnitPrice * 100) : 0
          });
        }
      });
    });

    return breakdown;
  };

  const calculateGroupData = () => {
    if (!crtData || Object.keys(crtData).length === 0) return [];

    const allData = Object.values(crtData).flat();
    const allPreviousData = previousYearData && Object.keys(previousYearData).length > 0 
      ? Object.values(previousYearData).flat() 
      : [];

    return programGroups.map(group => {
      const groupData = allData.filter(row => group.programs.includes(row.Program));
      
      console.log('Group:', group.name, 'Rows:', groupData.length);
      if (groupData.length > 0) {
        console.log('Sample row:', groupData[0]);
      }
      
      const totalQuantity = groupData.reduce((sum, row) => 
        sum + (parseFloat(row.Quantity) || 0), 0
      );
      
      const totalPrice = groupData.reduce((sum, row) => 
        sum + (parseFloat(row.TotalPrice) || 0), 0
      );
      
      // Beräkna föregående år
      let previousQuantity = 0;
      let previousPrice = 0;
      if (allPreviousData.length > 0) {
        const previousGroupData = allPreviousData.filter(row => 
          group.programs.includes(row.Program)
        );
        previousQuantity = previousGroupData.reduce((sum, row) => 
          sum + (parseFloat(row.Quantity) || 0), 0
        );
        previousPrice = previousGroupData.reduce((sum, row) => 
          sum + (parseFloat(row.TotalPrice) || 0), 0
        );
      }
      
      console.log('Total price:', totalPrice, 'Total quantity:', totalQuantity);

      // Beräkna genomsnittspris per enhet (AUP = Average Unit Price)
      const avgUnitPrice = totalQuantity > 0 ? totalPrice / totalQuantity : 0;
      const previousAvgUnitPrice = previousQuantity > 0 ? previousPrice / previousQuantity : 0;
      const avgPriceChange = previousAvgUnitPrice > 0 ? ((avgUnitPrice - previousAvgUnitPrice) / previousAvgUnitPrice * 100) : 0;

      return {
        name: group.name,
        quantity: totalQuantity,
        price: totalPrice / 1000000, // MSEK
        previousQuantity: previousQuantity,
        previousPrice: previousPrice / 1000000, // MSEK
        quantityChange: previousQuantity > 0 ? ((totalQuantity - previousQuantity) / previousQuantity * 100) : 0,
        priceChange: previousPrice > 0 ? ((totalPrice - previousPrice) / previousPrice * 100) : 0,
        avgUnitPrice: avgUnitPrice,
        previousAvgUnitPrice: previousAvgUnitPrice,
        avgPriceChange: avgPriceChange,
        programs: group.programs.length
      };
    });
  };

  const calculateProgramBreakdown = () => {
    if (!crtData || Object.keys(crtData).length === 0) return [];

    const allData = Object.values(crtData).flat();
    const allPreviousData = previousYearData && Object.keys(previousYearData).length > 0 
      ? Object.values(previousYearData).flat() 
      : [];
    const breakdown = [];

    programGroups.forEach(group => {
      group.programs.forEach(program => {
        const programData = allData.filter(row => row.Program === program);
        
        const totalQuantity = programData.reduce((sum, row) => 
          sum + (parseFloat(row.Quantity) || 0), 0
        );
        
        const totalPrice = programData.reduce((sum, row) => 
          sum + (parseFloat(row.TotalPrice) || 0), 0
        );

        // Föregående år
        let previousQuantity = 0;
        let previousPrice = 0;
        if (allPreviousData.length > 0) {
          const previousProgramData = allPreviousData.filter(row => row.Program === program);
          previousQuantity = previousProgramData.reduce((sum, row) => 
            sum + (parseFloat(row.Quantity) || 0), 0
          );
          previousPrice = previousProgramData.reduce((sum, row) => 
            sum + (parseFloat(row.TotalPrice) || 0), 0
          );
        }

        const avgUnitPrice = totalQuantity > 0 ? totalPrice / totalQuantity : 0;
        const previousAvgUnitPrice = previousQuantity > 0 ? previousPrice / previousQuantity : 0;

        if (totalQuantity > 0 || totalPrice > 0) {
          breakdown.push({
            groupName: group.name,
            programName: program,
            quantity: totalQuantity,
            price: totalPrice / 1000000, // MSEK
            previousQuantity: previousQuantity,
            previousPrice: previousPrice / 1000000, // MSEK
            avgUnitPrice: avgUnitPrice,
            previousAvgUnitPrice: previousAvgUnitPrice,
            avgPriceChange: previousAvgUnitPrice > 0 ? ((avgUnitPrice - previousAvgUnitPrice) / previousAvgUnitPrice * 100) : 0
          });
        }
      });
    });

    return breakdown;
  };

  const createGroup = () => {
    if (!groupName || selectedPrograms.length === 0) {
      alert('Ange gruppnamn och välj minst ett program');
      return;
    }

    const newGroup = {
      id: Date.now(),
      name: groupName,
      programs: selectedPrograms
    };

    const updatedGroups = [...programGroups, newGroup];
    saveGroups(updatedGroups);
    
    setGroupName('');
    setSelectedPrograms([]);
    setShowCreateGroup(false);
  };

  const createProductClassGroup = () => {
    if (!groupName || selectedProductClasses.length === 0) {
      alert('Ange gruppnamn och välj minst en produktklass');
      return;
    }

    const newGroup = {
      id: Date.now(),
      name: groupName,
      productClasses: selectedProductClasses
    };

    const updatedGroups = [...productClassGroups, newGroup];
    saveProductClassGroups(updatedGroups);
    
    setGroupName('');
    setSelectedProductClasses([]);
    setShowCreateProductClassGroup(false);
  };

  const updateGroup = () => {
    if (!groupName || selectedPrograms.length === 0) {
      alert('Ange gruppnamn och välj minst ett program');
      return;
    }

    const updatedGroups = programGroups.map(g => 
      g.id === editingGroup.id 
        ? { ...g, name: groupName, programs: selectedPrograms }
        : g
    );
    
    saveGroups(updatedGroups);
    setEditingGroup(null);
    setGroupName('');
    setSelectedPrograms([]);
    setShowCreateGroup(false);
  };

  const updateProductClassGroup = () => {
    if (!groupName || selectedProductClasses.length === 0) {
      alert('Ange gruppnamn och välj minst en produktklass');
      return;
    }

    const updatedGroups = productClassGroups.map(g => 
      g.id === editingProductClassGroup.id 
        ? { ...g, name: groupName, productClasses: selectedProductClasses }
        : g
    );
    
    saveProductClassGroups(updatedGroups);
    setEditingProductClassGroup(null);
    setGroupName('');
    setSelectedProductClasses([]);
    setShowCreateProductClassGroup(false);
  };

  const deleteGroup = (groupId) => {
    if (confirm('Är du säker på att du vill ta bort denna grupp?')) {
      const updatedGroups = programGroups.filter(g => g.id !== groupId);
      saveGroups(updatedGroups);
    }
  };

  const deleteProductClassGroup = (groupId) => {
    if (confirm('Är du säker på att du vill ta bort denna produktklassgrupp?')) {
      const updatedGroups = productClassGroups.filter(g => g.id !== groupId);
      saveProductClassGroups(updatedGroups);
    }
  };

  const startEditGroup = (group) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setSelectedPrograms(group.programs);
    setShowCreateGroup(true);
  };

  const startEditProductClassGroup = (group) => {
    setEditingProductClassGroup(group);
    setGroupName(group.name);
    setSelectedProductClasses(group.productClasses);
    setShowCreateProductClassGroup(true);
  };

  const cancelEdit = () => {
    setEditingGroup(null);
    setGroupName('');
    setSelectedPrograms([]);
    setShowCreateGroup(false);
  };

  const cancelProductClassEdit = () => {
    setEditingProductClassGroup(null);
    setGroupName('');
    setSelectedProductClasses([]);
    setShowCreateProductClassGroup(false);
  };

  const exportToPowerPoint = async () => {
    const pptx = new pptxgen();
    pptx.layout = 'LAYOUT_16x9';
    pptx.author = 'Atea Share of Wallet Analys';
    pptx.company = 'Atea';
    pptx.subject = 'Apple CRT Analys';
    pptx.title = `Apple CRT Analys ${selectedYear}`;

    const previousYear = parseInt(selectedYear) - 1;
    const hasPreviousYearData = Object.keys(previousYearData).length > 0;

    // Förstasida
    const titleSlide = pptx.addSlide();
    titleSlide.background = { color: '00A758' };
    titleSlide.addText('Apple CRT Analys', {
      x: 0.5, y: 2.5, w: 9, h: 1,
      fontSize: 44, bold: true, color: 'FFFFFF', align: 'center'
    });
    titleSlide.addText(`${selectedYear}${hasPreviousYearData ? ` vs ${previousYear}` : ''}`, {
      x: 0.5, y: 3.5, w: 9, h: 0.5,
      fontSize: 32, color: 'FFFFFF', align: 'center'
    });
    titleSlide.addText('Programgrupper och Produktklassanalys', {
      x: 0.5, y: 4.3, w: 9, h: 0.4,
      fontSize: 20, color: 'FFFFFF', align: 'center', italic: true
    });

    // Executive Summary
    const summarySlide = pptx.addSlide();
    summarySlide.addText('📊 Executive Summary', {
      x: 0.5, y: 0.3, w: 9, h: 0.5,
      fontSize: 28, bold: true, color: '008647'
    });

    const totalRevenue = groupData.reduce((sum, g) => sum + g.price, 0);
    const totalUnits = groupData.reduce((sum, g) => sum + g.quantity, 0);
    const totalPrevRevenue = hasPreviousYearData ? groupData.reduce((sum, g) => sum + (g.previousPrice || 0), 0) : 0;
    const totalPrevUnits = hasPreviousYearData ? groupData.reduce((sum, g) => sum + (g.previousQuantity || 0), 0) : 0;

    const summaryData = [
      ['Mått', selectedYear, hasPreviousYearData ? previousYear.toString() : '', hasPreviousYearData ? 'Förändring' : ''],
      ['Total Omsättning (MSEK)', totalRevenue.toFixed(2), 
       hasPreviousYearData ? totalPrevRevenue.toFixed(2) : '', 
       hasPreviousYearData && totalPrevRevenue > 0 ? `${((totalRevenue - totalPrevRevenue) / totalPrevRevenue * 100).toFixed(1)}%` : ''],
      ['Total Antal Enheter', totalUnits.toLocaleString('sv-SE'), 
       hasPreviousYearData ? totalPrevUnits.toLocaleString('sv-SE') : '',
       hasPreviousYearData && totalPrevUnits > 0 ? `${((totalUnits - totalPrevUnits) / totalPrevUnits * 100).toFixed(1)}%` : ''],
      ['Programgrupper', programGroups.length.toString(), '', ''],
      ['Produktklassgrupper', productClassGroups.length.toString(), '', '']
    ];

    summarySlide.addTable(summaryData, {
      x: 1, y: 1.2, w: 8, h: 2.5,
      fontSize: 14,
      color: '363636',
      fill: { color: 'F5F5F5' },
      border: { pt: 1, color: 'CFCFCF' },
      align: 'center',
      valign: 'middle'
    });

    // Key Insights
    const insights = [];
    if (hasPreviousYearData && totalPrevRevenue > 0) {
      const revenueChange = ((totalRevenue - totalPrevRevenue) / totalPrevRevenue * 100);
      insights.push(revenueChange > 0 
        ? `✓ Omsättningen ökade med ${revenueChange.toFixed(1)}%`
        : `⚠ Omsättningen minskade med ${Math.abs(revenueChange).toFixed(1)}%`);
      
      const unitsChange = ((totalUnits - totalPrevUnits) / totalPrevUnits * 100);
      insights.push(unitsChange > 0
        ? `✓ Antal enheter ökade med ${unitsChange.toFixed(1)}%`
        : `⚠ Antal enheter minskade med ${Math.abs(unitsChange).toFixed(1)}%`);
    }

    if (insights.length > 0) {
      summarySlide.addText('🔍 Viktiga insikter:', {
        x: 1, y: 4, w: 8, h: 0.4,
        fontSize: 18, bold: true, color: '008647'
      });
      insights.forEach((insight, idx) => {
        summarySlide.addText(insight, {
          x: 1.5, y: 4.5 + (idx * 0.4), w: 7, h: 0.3,
          fontSize: 14, color: '363636'
        });
      });
    }

    // Totala siffror först - översikt av alla programgrupper
    const totalOverviewSlide = pptx.addSlide();
    totalOverviewSlide.addText('📊 Total Översikt - Alla Programgrupper', {
      x: 0.5, y: 0.3, w: 9, h: 0.5,
      fontSize: 24, bold: true, color: '008647'
    });

    const totalRows = groupData.map(g => [
      g.name,
      `${g.price.toFixed(2)} MSEK`,
      g.quantity.toLocaleString('sv-SE'),
      hasPreviousYearData && g.previousPrice > 0 ? `${g.priceChange > 0 ? '↗ +' : '↘ '}${g.priceChange.toFixed(1)}%` : '-'
    ]);

    totalOverviewSlide.addTable([
      ['Programgrupp', 'Omsättning', 'Antal', 'Förändring'],
      ...totalRows
    ], {
      x: 1, y: 1.2, w: 8, h: 3,
      fontSize: 14,
      color: '363636',
      fill: { color: 'F9F9F9' },
      border: { pt: 1, color: 'CFCFCF' },
      align: 'center'
    });

    // Totala diagram om det finns föregående år
    if (hasPreviousYearData) {
      const totalChartData = groupData.filter(g => g.previousPrice > 0).map(g => ({
        name: g.name,
        labels: [previousYear.toString(), selectedYear],
        values: [g.previousPrice, g.price]
      }));

      if (totalChartData.length > 0) {
        totalOverviewSlide.addChart(pptx.ChartType.bar, totalChartData, {
          x: 1.5, y: 4.5, w: 7, h: 2,
          showTitle: true,
          title: 'Omsättning per Programgrupp (MSEK)',
          titleColor: '008647',
          titleFontSize: 16,
          showLegend: true,
          barDir: 'col',
          chartColors: ['E0E0E0', '00A758', '2196F3', 'FF9800'],
          catAxisLabelFontSize: 12,
          valAxisLabelFontSize: 12,
          showValue: true
        });
      }
    }

    // Programgrupper - detaljerade slides för varje grupp
    for (const programGroup of programGroups) {
      const groupDataItem = groupData.find(g => g.name === programGroup.name);
      if (!groupDataItem) continue;

      // Slide 1: Översikt med total och jämförelse
      const overviewSlide = pptx.addSlide();
      overviewSlide.addText(`📋 ${programGroup.name} - Total Översikt`, {
        x: 0.5, y: 0.3, w: 9, h: 0.5,
        fontSize: 24, bold: true, color: '008647'
      });

      // Total tabell
      const pgSummaryRows = [
        ['Mått', selectedYear, hasPreviousYearData ? previousYear.toString() : ''],
        ['Omsättning (MSEK)', groupDataItem.price.toFixed(2), hasPreviousYearData && groupDataItem.previousPrice > 0 ? groupDataItem.previousPrice.toFixed(2) : '-'],
        ['Antal enheter', groupDataItem.quantity.toLocaleString('sv-SE'), hasPreviousYearData && groupDataItem.previousQuantity > 0 ? groupDataItem.previousQuantity.toLocaleString('sv-SE') : '-'],
        ['Antal program', programGroup.programs.length.toString(), '']
      ];

      if (hasPreviousYearData && groupDataItem.previousPrice > 0) {
        pgSummaryRows.push(
          ['Förändring oms.', `${groupDataItem.priceChange > 0 ? '↗ +' : '↘ '}${groupDataItem.priceChange.toFixed(1)}%`, ''],
          ['Förändring enheter', `${groupDataItem.quantityChange > 0 ? '↗ +' : '↘ '}${groupDataItem.quantityChange.toFixed(1)}%`, ''],
          ['Snitt-pris/enhet', `${(groupDataItem.avgUnitPrice / 1000).toFixed(1)}k SEK`, `${(groupDataItem.previousAvgUnitPrice / 1000).toFixed(1)}k SEK`],
          ['Förändring snitt-pris', `${groupDataItem.avgPriceChange > 0 ? '↗ +' : '↘ '}${groupDataItem.avgPriceChange.toFixed(1)}%`, '']
        );
      }

      overviewSlide.addTable(pgSummaryRows, {
        x: 0.5, y: 1, w: 5, h: 2.5,
        fontSize: 13,
        color: '363636',
        fill: { color: 'F9F9F9' },
        border: { pt: 1, color: 'CFCFCF' }
      });

      // Breakdown per individuellt program
      const programDetailsRows = programGroup.programs.map((prog, idx) => {
        const progData = programBreakdown.find(p => p.programName === prog && p.groupName === programGroup.name);
        return [
          prog,
          progData ? `${progData.price.toFixed(2)}` : '-',
          progData ? progData.quantity.toLocaleString('sv-SE') : '-'
        ];
      });
      
      overviewSlide.addTable([
        ['Program', 'Oms. (MSEK)', 'Antal'],
        ...programDetailsRows
      ], {
        x: 5.7, y: 1, w: 4, h: 2.5,
        fontSize: 10,
        color: '363636',
        fill: { color: 'E3F2FD' },
        border: { pt: 1, color: 'CFCFCF' }
      });

      // Analys text
      const analysisText = [];
      if (hasPreviousYearData && groupDataItem.previousPrice > 0) {
        // Omsättning vs Volym analys
        if (groupDataItem.priceChange < 0 && groupDataItem.quantityChange > 0) {
          analysisText.push('⚠ Omsättning ner trots fler enheter sålda');
          analysisText.push(`→ Genomsnittspris sjönk ${Math.abs(groupDataItem.avgPriceChange).toFixed(1)}%`);
          analysisText.push('💡 Produktmix förskjutning mot lägre prismodeller');
        } else if (groupDataItem.priceChange > 0 && groupDataItem.quantityChange < 0) {
          analysisText.push('⚠ Omsättning upp trots färre enheter');
          analysisText.push(`→ Genomsnittspris ökade ${groupDataItem.avgPriceChange.toFixed(1)}%`);
          analysisText.push('💡 Produktmix förskjutning mot högre prismodeller');
        } else {
          if (groupDataItem.priceChange > 5) {
            analysisText.push('✓ Stark tillväxt i omsättning');
          } else if (groupDataItem.priceChange < -5) {
            analysisText.push('⚠ Betydande minskning i omsättning');
          } else {
            analysisText.push('→ Stabil omsättning');
          }

          if (groupDataItem.quantityChange > 5) {
            analysisText.push('✓ Stark tillväxt i enheter');
          } else if (groupDataItem.quantityChange < -5) {
            analysisText.push('⚠ Betydande minskning i enheter');
          } else {
            analysisText.push('→ Stabilt antal enheter');
          }

          if (Math.abs(groupDataItem.avgPriceChange) > 3) {
            analysisText.push(`${groupDataItem.avgPriceChange > 0 ? '↗' : '↘'} Genomsnittspris ${groupDataItem.avgPriceChange > 0 ? 'ökade' : 'sjönk'} ${Math.abs(groupDataItem.avgPriceChange).toFixed(1)}%`);
          }
        }
      }

      if (analysisText.length > 0) {
        overviewSlide.addText('Analys:', {
          x: 0.5, y: 3.8, w: 9, h: 0.3,
          fontSize: 16, bold: true, color: '008647'
        });
        analysisText.forEach((text, idx) => {
          overviewSlide.addText(text, {
            x: 1, y: 4.2 + (idx * 0.3), w: 8, h: 0.25,
            fontSize: 12, color: '363636'
          });
        });
      }

      // Slide 2: Omsättningsdiagram
      if (hasPreviousYearData && groupDataItem.previousPrice > 0) {
        const revenueChartSlide = pptx.addSlide();
        revenueChartSlide.addText(`📋 ${programGroup.name} - Omsättning`, {
          x: 0.5, y: 0.3, w: 9, h: 0.5,
          fontSize: 24, bold: true, color: '008647'
        });

        const chartData = [
          {
            name: 'Omsättning',
            labels: [previousYear.toString(), selectedYear],
            values: [groupDataItem.previousPrice, groupDataItem.price]
          }
        ];

        revenueChartSlide.addChart(pptx.ChartType.bar, chartData, {
          x: 1, y: 1.5, w: 8, h: 3.5,
          showTitle: true,
          title: 'Omsättning (MSEK)',
          titleColor: '008647',
          titleFontSize: 18,
          showLegend: true,
          barDir: 'col',
          chartColors: ['E0E0E0', '00A758'],
          valAxisMaxVal: Math.max(groupDataItem.previousPrice, groupDataItem.price) * 1.2,
          catAxisLabelFontSize: 14,
          valAxisLabelFontSize: 14,
          dataLabelFontSize: 16,
          showValue: true
        });

        // Change indicator
        const changeColor = groupDataItem.priceChange > 0 ? '00A758' : 'F44336';
        const changeSymbol = groupDataItem.priceChange > 0 ? '↗' : '↘';
        revenueChartSlide.addText(`${changeSymbol} ${Math.abs(groupDataItem.priceChange).toFixed(1)}% förändring`, {
          x: 3.5, y: 5.3, w: 3, h: 0.4,
          fontSize: 20, bold: true, color: changeColor, align: 'center'
        });
      }

      // Slide 3: Enhetsdiagram
      if (hasPreviousYearData && groupDataItem.previousQuantity > 0) {
        const unitsChartSlide = pptx.addSlide();
        unitsChartSlide.addText(`📋 ${programGroup.name} - Antal Enheter`, {
          x: 0.5, y: 0.3, w: 9, h: 0.5,
          fontSize: 24, bold: true, color: '008647'
        });

        const chartData = [
          {
            name: 'Enheter',
            labels: [previousYear.toString(), selectedYear],
            values: [groupDataItem.previousQuantity, groupDataItem.quantity]
          }
        ];

        unitsChartSlide.addChart(pptx.ChartType.bar, chartData, {
          x: 1, y: 1.5, w: 8, h: 3.5,
          showTitle: true,
          title: 'Antal Enheter',
          titleColor: '008647',
          titleFontSize: 18,
          showLegend: true,
          barDir: 'col',
          chartColors: ['E0E0E0', '2196F3'],
          valAxisMaxVal: Math.max(groupDataItem.previousQuantity, groupDataItem.quantity) * 1.2,
          catAxisLabelFontSize: 14,
          valAxisLabelFontSize: 14,
          dataLabelFontSize: 16,
          showValue: true
        });

        // Change indicator
        const changeColor = groupDataItem.quantityChange > 0 ? '00A758' : 'F44336';
        const changeSymbol = groupDataItem.quantityChange > 0 ? '↗' : '↘';
        unitsChartSlide.addText(`${changeSymbol} ${Math.abs(groupDataItem.quantityChange).toFixed(1)}% förändring`, {
          x: 3.5, y: 5.3, w: 3, h: 0.4,
          fontSize: 20, bold: true, color: changeColor, align: 'center'
        });
      }

      // Slide 4: Produktmix-analys (visar per program med genomsnittspris)
      if (hasPreviousYearData && groupDataItem.previousPrice > 0) {
        const mixSlide = pptx.addSlide();
        mixSlide.addText(`📋 ${programGroup.name} - Produktmix Analys`, {
          x: 0.5, y: 0.3, w: 9, h: 0.5,
          fontSize: 24, bold: true, color: '008647'
        });

        mixSlide.addText('Jämförelse per program - förklaring av omsättningsförändring:', {
          x: 0.5, y: 0.9, w: 9, h: 0.3,
          fontSize: 14, color: '363636', italic: true
        });

        const mixRows = programGroup.programs
          .map(prog => programBreakdown.find(p => p.programName === prog && p.groupName === programGroup.name))
          .filter(p => p && (p.quantity > 0 || p.previousQuantity > 0))
          .sort((a, b) => b.quantity - a.quantity)
          .map(progData => [
            progData.programName,
            progData.quantity.toLocaleString('sv-SE'),
            progData.previousQuantity > 0 ? progData.previousQuantity.toLocaleString('sv-SE') : '-',
            `${(progData.avgUnitPrice / 1000).toFixed(1)}k`,
            progData.previousAvgUnitPrice > 0 ? `${(progData.previousAvgUnitPrice / 1000).toFixed(1)}k` : '-',
            progData.avgPriceChange !== 0 && progData.previousAvgUnitPrice > 0 
              ? `${progData.avgPriceChange > 0 ? '↗' : '↘'} ${Math.abs(progData.avgPriceChange).toFixed(1)}%` 
              : '-'
          ]);

        if (mixRows.length > 0) {
          mixSlide.addTable([
            ['Program', `Antal ${selectedYear}`, `Antal ${previousYear}`, `Snitt-pris ${selectedYear}`, `Snitt-pris ${previousYear}`, 'Prisförändring'],
            ...mixRows
          ], {
            x: 0.5, y: 1.4, w: 9, h: 4.5,
            fontSize: 10,
            color: '363636',
            fill: { color: 'F9F9F9' },
            border: { pt: 1, color: 'CFCFCF' },
            align: 'center'
          });

          // Förklaringstext
          mixSlide.addText('💡 Tips: Jämför antal och genomsnittspris för att förstå om omsättningsförändring beror på volym eller produktmix.', {
            x: 0.5, y: 6.1, w: 9, h: 0.3,
            fontSize: 11, color: '666666', italic: true
          });
        }
      }

      // Slide 5: Produktklass breakdown (t.ex. MacBook Air, MacBook Pro)
      if (hasPreviousYearData) {
        const productClassBreakdown = productClassByProgramGroup.filter(pc => pc.programGroupName === programGroup.name);
        
        if (productClassBreakdown.length > 0) {
          const pcSlide = pptx.addSlide();
          pcSlide.addText(`📋 ${programGroup.name} - Produktklass Breakdown`, {
            x: 0.5, y: 0.3, w: 9, h: 0.5,
            fontSize: 24, bold: true, color: '008647'
          });

          pcSlide.addText('Vilka produkter såldes och hur påverkade det genomsnittspriset?', {
            x: 0.5, y: 0.9, w: 9, h: 0.3,
            fontSize: 14, color: '363636', italic: true
          });

          const pcRows = productClassBreakdown
            .sort((a, b) => b.quantity - a.quantity)
            .map(pc => [
              pc.productClass,
              pc.quantity.toLocaleString('sv-SE'),
              pc.previousQuantity > 0 ? pc.previousQuantity.toLocaleString('sv-SE') : '-',
              pc.quantityChange !== 0 && pc.previousQuantity > 0 
                ? `${pc.quantityChange > 0 ? '↗' : '↘'} ${Math.abs(pc.quantityChange).toFixed(1)}%` 
                : '-',
              `${(pc.avgUnitPrice / 1000).toFixed(1)}k SEK`,
              pc.previousAvgUnitPrice > 0 ? `${(pc.previousAvgUnitPrice / 1000).toFixed(1)}k SEK` : '-',
              pc.avgPriceChange !== 0 && pc.previousAvgUnitPrice > 0 
                ? `${pc.avgPriceChange > 0 ? '↗' : '↘'} ${Math.abs(pc.avgPriceChange).toFixed(1)}%` 
                : '-'
            ]);

          pcSlide.addTable([
            ['Produktklass', `Antal ${selectedYear}`, `Antal ${previousYear}`, 'Antal Δ', `Snitt-pris ${selectedYear}`, `Snitt-pris ${previousYear}`, 'Pris Δ'],
            ...pcRows
          ], {
            x: 0.3, y: 1.4, w: 9.4, h: 4.3,
            fontSize: 9,
            color: '363636',
            fill: { color: 'F9F9F9' },
            border: { pt: 1, color: 'CFCFCF' },
            align: 'center'
          });

          // Insiktstext
          pcSlide.addText('💡 Exempel: Om MacBook Air-volym ökat kraftigt men snitt-priset sjunkit, förklarar det lägre total omsättning.', {
            x: 0.5, y: 6, w: 9, h: 0.3,
            fontSize: 10, color: '666666', italic: true
          });
        }
      }
    }

    // Produktklassgrupper - detaljerade slides
    for (const productClassGroup of productClassGroups) {
      const groupDataItem = productClassGroupData.find(g => g.name === productClassGroup.name);
      if (!groupDataItem) continue;

      // Slide 1: Översikt
      const pcOverviewSlide = pptx.addSlide();
      pcOverviewSlide.addText(`📦 ${productClassGroup.name} - Översikt`, {
        x: 0.5, y: 0.3, w: 9, h: 0.5,
        fontSize: 24, bold: true, color: '008647'
      });

      const pcSummaryRows = [
        ['Mått', 'Värde'],
        ['Omsättning', `${groupDataItem.price.toFixed(2)} MSEK`],
        ['Antal enheter', groupDataItem.quantity.toLocaleString('sv-SE')],
        ['Antal produktklasser', productClassGroup.productClasses.length.toString()]
      ];

      if (hasPreviousYearData && groupDataItem.previousPrice > 0) {
        pcSummaryRows.push(
          ['Tidigare omsättning', `${groupDataItem.previousPrice.toFixed(2)} MSEK`],
          ['Förändring omsättning', `${groupDataItem.priceChange > 0 ? '↗ +' : '↘ '}${groupDataItem.priceChange.toFixed(1)}%`],
          ['Tidigare enheter', groupDataItem.previousQuantity.toLocaleString('sv-SE')],
          ['Förändring enheter', `${groupDataItem.quantityChange > 0 ? '↗ +' : '↘ '}${groupDataItem.quantityChange.toFixed(1)}%`]
        );
      }

      pcOverviewSlide.addTable(pcSummaryRows, {
        x: 0.5, y: 1, w: 4.5, h: 3,
        fontSize: 14,
        color: '363636',
        fill: { color: 'F9F9F9' },
        border: { pt: 1, color: 'CFCFCF' }
      });

      // Produktklasser lista
      const pcRows = productClassGroup.productClasses.map((pc, idx) => [`${idx + 1}. ${pc}`]);
      pcOverviewSlide.addTable([
        ['Produktklasser'],
        ...pcRows
      ], {
        x: 5.5, y: 1, w: 4, h: 3,
        fontSize: 10,
        color: '363636',
        fill: { color: 'FFF3E0' },
        border: { pt: 1, color: 'CFCFCF' }
      });

      // Analys
      const pcAnalysisText = [];
      if (hasPreviousYearData && groupDataItem.previousPrice > 0) {
        if (groupDataItem.priceChange > 5) {
          pcAnalysisText.push('✓ Stark tillväxt i omsättning');
        } else if (groupDataItem.priceChange < -5) {
          pcAnalysisText.push('⚠ Betydande minskning i omsättning');
        } else {
          pcAnalysisText.push('→ Stabil omsättning');
        }

        if (groupDataItem.quantityChange > 5) {
          pcAnalysisText.push('✓ Stark tillväxt i enheter');
        } else if (groupDataItem.quantityChange < -5) {
          pcAnalysisText.push('⚠ Betydande minskning i enheter');
        } else {
          pcAnalysisText.push('→ Stabilt antal enheter');
        }
      }

      if (pcAnalysisText.length > 0) {
        pcOverviewSlide.addText('Analys:', {
          x: 0.5, y: 4.3, w: 9, h: 0.3,
          fontSize: 16, bold: true, color: '008647'
        });
        pcAnalysisText.forEach((text, idx) => {
          pcOverviewSlide.addText(text, {
            x: 1, y: 4.7 + (idx * 0.35), w: 8, h: 0.3,
            fontSize: 13, color: '363636'
          });
        });
      }

      // Slide 2: Programgrupp breakdown tabell
      const pgBreakdownSlide = pptx.addSlide();
      pgBreakdownSlide.addText(`📦 ${productClassGroup.name} - Per Programgrupp`, {
        x: 0.5, y: 0.3, w: 9, h: 0.5,
        fontSize: 24, bold: true, color: '008647'
      });

      const pgBreakdownRows = programGroups
        .filter(pg => groupDataItem.programGroupBreakdown && groupDataItem.programGroupBreakdown[pg.name])
        .map(pg => {
          const pgData = groupDataItem.programGroupBreakdown[pg.name];
          return [
            pg.name,
            `${pgData.price.toFixed(2)} MSEK`,
            pgData.quantity.toLocaleString('sv-SE'),
            `${(pgData.price / groupDataItem.price * 100).toFixed(1)}%`
          ];
        });

      if (pgBreakdownRows.length > 0) {
        pgBreakdownSlide.addTable([
          ['Programgrupp', 'Omsättning', 'Antal', '% av Total'],
          ...pgBreakdownRows
        ], {
          x: 1.5, y: 1.5, w: 7, h: 3,
          fontSize: 14,
          color: '363636',
          fill: { color: 'E8F5E9' },
          border: { pt: 1, color: 'CFCFCF' },
          align: 'left'
        });
      }

      // Slide 3: Omsättningsdiagram
      if (hasPreviousYearData && groupDataItem.previousPrice > 0) {
        const pcRevenueSlide = pptx.addSlide();
        pcRevenueSlide.addText(`📦 ${productClassGroup.name} - Omsättning`, {
          x: 0.5, y: 0.3, w: 9, h: 0.5,
          fontSize: 24, bold: true, color: '008647'
        });

        const chartData = [
          {
            name: 'Omsättning',
            labels: [previousYear.toString(), selectedYear],
            values: [groupDataItem.previousPrice, groupDataItem.price]
          }
        ];

        pcRevenueSlide.addChart(pptx.ChartType.bar, chartData, {
          x: 1, y: 1.5, w: 8, h: 3.5,
          showTitle: true,
          title: 'Omsättning (MSEK)',
          titleColor: '008647',
          titleFontSize: 18,
          showLegend: true,
          barDir: 'col',
          chartColors: ['E0E0E0', 'FF9800'],
          valAxisMaxVal: Math.max(groupDataItem.previousPrice, groupDataItem.price) * 1.2,
          catAxisLabelFontSize: 14,
          valAxisLabelFontSize: 14,
          dataLabelFontSize: 16,
          showValue: true
        });

        const changeColor = groupDataItem.priceChange > 0 ? '00A758' : 'F44336';
        const changeSymbol = groupDataItem.priceChange > 0 ? '↗' : '↘';
        pcRevenueSlide.addText(`${changeSymbol} ${Math.abs(groupDataItem.priceChange).toFixed(1)}% förändring`, {
          x: 3.5, y: 5.3, w: 3, h: 0.4,
          fontSize: 20, bold: true, color: changeColor, align: 'center'
        });
      }

      // Slide 4: Enhetsdiagram
      if (hasPreviousYearData && groupDataItem.previousQuantity > 0) {
        const pcUnitsSlide = pptx.addSlide();
        pcUnitsSlide.addText(`📦 ${productClassGroup.name} - Antal Enheter`, {
          x: 0.5, y: 0.3, w: 9, h: 0.5,
          fontSize: 24, bold: true, color: '008647'
        });

        const chartData = [
          {
            name: 'Enheter',
            labels: [previousYear.toString(), selectedYear],
            values: [groupDataItem.previousQuantity, groupDataItem.quantity]
          }
        ];

        pcUnitsSlide.addChart(pptx.ChartType.bar, chartData, {
          x: 1, y: 1.5, w: 8, h: 3.5,
          showTitle: true,
          title: 'Antal Enheter',
          titleColor: '008647',
          titleFontSize: 18,
          showLegend: true,
          barDir: 'col',
          chartColors: ['E0E0E0', 'FF5722'],
          valAxisMaxVal: Math.max(groupDataItem.previousQuantity, groupDataItem.quantity) * 1.2,
          catAxisLabelFontSize: 14,
          valAxisLabelFontSize: 14,
          dataLabelFontSize: 16,
          showValue: true
        });

        const changeColor = groupDataItem.quantityChange > 0 ? '00A758' : 'F44336';
        const changeSymbol = groupDataItem.quantityChange > 0 ? '↗' : '↘';
        pcUnitsSlide.addText(`${changeSymbol} ${Math.abs(groupDataItem.quantityChange).toFixed(1)}% förändring`, {
          x: 3.5, y: 5.3, w: 3, h: 0.4,
          fontSize: 20, bold: true, color: changeColor, align: 'center'
        });
      }
    }

    // Slutslide
    const endSlide = pptx.addSlide();
    endSlide.background = { color: '00A758' };
    endSlide.addText('Tack!', {
      x: 0.5, y: 2.5, w: 9, h: 1,
      fontSize: 44, bold: true, color: 'FFFFFF', align: 'center'
    });
    endSlide.addText(`Genererad: ${new Date().toLocaleDateString('sv-SE')}`, {
      x: 0.5, y: 3.5, w: 9, h: 0.5,
      fontSize: 16, color: 'FFFFFF', align: 'center', italic: true
    });

    // Spara filen
    await pptx.writeFile({ fileName: `Apple_CRT_Analys_${selectedYear}_${new Date().getTime()}.pptx` });
  };

  const groupData = calculateGroupData();
  const programBreakdown = calculateProgramBreakdown();
  const productClassGroupData = calculateProductClassGroupData();
  const productClassProgramBreakdown = calculateProductClassProgramBreakdown();
  const productClassByProgramGroup = calculateProductClassByProgramGroup();
  
  // Filtrera produktklassgrupper för diagram
  const filteredProductClassGroupData = productClassGroupData.filter(group => {
    const groupInfo = productClassGroups.find(g => g.name === group.name);
    return groupInfo && selectedProductClassGroupsForChart.includes(groupInfo.id);
  });

  // Skapa kombinerad dataset med både nuvarande och föregående år för diagram
  const combinedChartData = showYearComparison && Object.keys(previousYearData).length > 0
    ? filteredProductClassGroupData.flatMap(group => [
        { ...group, name: `${group.name} (${selectedYear})`, year: selectedYear, isPrevious: false },
        { 
          name: `${group.name} (${parseInt(selectedYear) - 1})`, 
          year: parseInt(selectedYear) - 1,
          isPrevious: true,
          price: group.previousPrice,
          quantity: group.previousQuantity,
          productClasses: group.productClasses
        }
      ])
    : filteredProductClassGroupData;

  if (loading) {
    return <div className="loading">Laddar Apple CRT data...</div>;
  }

  return (
    <div className="category-comparison apple-crt-analysis">
      <div className="comparison-header">
        <div className="header-content">
          <div>
            <h2>🍎 Apple CRT Program-analys</h2>
            <p className="subtitle">Analysera Apple-program (Business, Education, K12) och produktklasser</p>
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
            <button 
              className="create-group-btn"
              onClick={exportToPowerPoint}
              disabled={programGroups.length === 0 && productClassGroups.length === 0}
              style={{
                opacity: (programGroups.length === 0 && productClassGroups.length === 0) ? 0.5 : 1,
                cursor: (programGroups.length === 0 && productClassGroups.length === 0) ? 'not-allowed' : 'pointer'
              }}
            >
              📊 Exportera till PowerPoint
            </button>
            {!showCreateGroup && (
              <button 
                className="create-group-btn"
                onClick={() => setShowCreateGroup(true)}
              >
                ➕ Skapa programgrupp
              </button>
            )}
          </div>
        </div>
      </div>

      {showCreateGroup && (
        <div className="group-form">
          <h3>{editingGroup ? '✏️ Redigera programgrupp' : '➕ Skapa programgrupp'}</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label>Gruppnamn:</label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="T.ex. 'Business', 'Education', 'K12'"
              />
            </div>
          </div>

          <div className="category-filter">
            <div className="filter-header">
              <label>Välj program ({selectedPrograms.length} valda):</label>
              <div className="filter-buttons">
                <button 
                  className="select-all-btn" 
                  onClick={() => {
                    if (selectedPrograms.length === availablePrograms.length) {
                      setSelectedPrograms([]);
                    } else {
                      setSelectedPrograms([...availablePrograms]);
                    }
                  }}
                >
                  {selectedPrograms.length === availablePrograms.length 
                    ? 'Avmarkera alla' 
                    : 'Markera alla'}
                </button>
                {selectedPrograms.length > 0 && (
                  <button 
                    className="clear-btn" 
                    onClick={() => setSelectedPrograms([])}
                  >
                    🗑️ Rensa
                  </button>
                )}
              </div>
            </div>

            <div className="category-chips">
              {availablePrograms.map(program => (
                <label 
                  key={program} 
                  className={`chip ${selectedPrograms.includes(program) ? 'selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedPrograms.includes(program)}
                    onChange={() => {
                      if (selectedPrograms.includes(program)) {
                        setSelectedPrograms(selectedPrograms.filter(p => p !== program));
                      } else {
                        setSelectedPrograms([...selectedPrograms, program]);
                      }
                    }}
                  />
                  <span>{program}</span>
                </label>
              ))}
            </div>

            {selectedPrograms.length > 0 && (
              <div className="selected-count">
                ✓ {selectedPrograms.length} program valda
              </div>
            )}
          </div>

          <div className="form-actions">
            <button 
              className="save-btn"
              onClick={editingGroup ? updateGroup : createGroup}
            >
              {editingGroup ? '💾 Uppdatera' : '✅ Skapa'}
            </button>
            <button 
              className="cancel-btn"
              onClick={cancelEdit}
            >
              ❌ Avbryt
            </button>
          </div>
        </div>
      )}

      {groupData.length > 0 && (
        <>
          <div className="chart-section">
            <h3>Omsättning per programgrupp (MSEK)</h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={groupData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => value.toFixed(2)} />
                <Legend />
                <Bar dataKey="price" name="Omsättning (MSEK)" fill="#00a758" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-section">
            <h3>Antal units per programgrupp</h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={groupData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="quantity" name="Antal" fill="#008647" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="groups-table-container">
            <table className="groups-table">
              <thead>
                <tr>
                  <th>Grupp</th>
                  <th>Antal program</th>
                  <th>Omsättning (MSEK)</th>
                  <th>Antal units</th>
                  {Object.keys(previousYearData).length > 0 && (
                    <>
                      <th>Snitt-pris/enhet</th>
                      <th>Föregående år</th>
                      <th>Prisförändring</th>
                    </>
                  )}
                  <th>Åtgärder</th>
                </tr>
              </thead>
              <tbody>
                {groupData.map((group, index) => {
                  const groupInfo = programGroups[index];
                  return (
                    <tr key={groupInfo.id}>
                      <td><strong>{group.name}</strong></td>
                      <td>{group.programs}</td>
                      <td>
                        {group.price.toFixed(2)}
                        {Object.keys(previousYearData).length > 0 && group.previousPrice > 0 && (
                          <span style={{
                            marginLeft: '8px',
                            fontSize: '0.85em',
                            color: group.priceChange > 0 ? '#00a758' : '#f44336'
                          }}>
                            {group.priceChange > 0 ? '↗' : '↘'} {Math.abs(group.priceChange).toFixed(1)}%
                          </span>
                        )}
                      </td>
                      <td>
                        {group.quantity.toLocaleString()}
                        {Object.keys(previousYearData).length > 0 && group.previousQuantity > 0 && (
                          <span style={{
                            marginLeft: '8px',
                            fontSize: '0.85em',
                            color: group.quantityChange > 0 ? '#00a758' : '#f44336'
                          }}>
                            {group.quantityChange > 0 ? '↗' : '↘'} {Math.abs(group.quantityChange).toFixed(1)}%
                          </span>
                        )}
                      </td>
                      {Object.keys(previousYearData).length > 0 && (
                        <>
                          <td>{(group.avgUnitPrice / 1000).toFixed(1)}k SEK</td>
                          <td>{group.previousAvgUnitPrice > 0 ? `${(group.previousAvgUnitPrice / 1000).toFixed(1)}k SEK` : '-'}</td>
                          <td>
                            {group.avgPriceChange !== 0 && group.previousAvgUnitPrice > 0 ? (
                              <span style={{
                                color: group.avgPriceChange > 0 ? '#00a758' : '#f44336',
                                fontWeight: 'bold'
                              }}>
                                {group.avgPriceChange > 0 ? '↗' : '↘'} {Math.abs(group.avgPriceChange).toFixed(1)}%
                              </span>
                            ) : '-'}
                          </td>
                        </>
                      )}
                      <td className="action-cell">
                        <button 
                          className="action-btn edit-btn"
                          onClick={() => startEditGroup(groupInfo)}
                        >
                          ✏️ Redigera
                        </button>
                        <button 
                          className="action-btn delete-btn"
                          onClick={() => deleteGroup(groupInfo.id)}
                        >
                          🗑️ Ta bort
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Program-level breakdown */}
          {programBreakdown.length > 0 && (
            <div className="groups-table-container">
              <h3 style={{marginBottom: '20px', color: '#008647'}}>📋 Detaljerad programnedbrytning</h3>
              <table className="groups-table">
                <thead>
                  <tr>
                    <th>Programgrupp</th>
                    <th>Program</th>
                    <th>Omsättning (MSEK)</th>
                    <th>Antal units</th>
                    {Object.keys(previousYearData).length > 0 && (
                      <>
                        <th>Snitt-pris/enhet</th>
                        <th>Prisförändring</th>
                      </>
                    )}
                    <th>Andel av grupp (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {programGroups.map(group => {
                    const groupTotal = groupData.find(g => g.name === group.name);
                    const groupPrograms = programBreakdown.filter(p => p.groupName === group.name);
                    
                    return groupPrograms.map((program, index) => (
                      <tr key={`${group.name}-${program.programName}`}>
                        {index === 0 && (
                          <td rowSpan={groupPrograms.length} style={{
                            backgroundColor: '#f0fdf4',
                            fontWeight: 'bold',
                            verticalAlign: 'middle'
                          }}>
                            {group.name}
                          </td>
                        )}
                        <td style={{paddingLeft: '20px'}}>{program.programName}</td>
                        <td>
                          {program.price.toFixed(2)}
                          {Object.keys(previousYearData).length > 0 && program.previousPrice > 0 && (
                            <span style={{
                              marginLeft: '8px',
                              fontSize: '0.85em',
                              color: ((program.price - program.previousPrice) / program.previousPrice * 100) > 0 ? '#00a758' : '#f44336'
                            }}>
                              {((program.price - program.previousPrice) / program.previousPrice * 100) > 0 ? '↗' : '↘'} 
                              {Math.abs(((program.price - program.previousPrice) / program.previousPrice * 100)).toFixed(1)}%
                            </span>
                          )}
                        </td>
                        <td>
                          {program.quantity.toLocaleString('sv-SE')}
                          {Object.keys(previousYearData).length > 0 && program.previousQuantity > 0 && (
                            <span style={{
                              marginLeft: '8px',
                              fontSize: '0.85em',
                              color: ((program.quantity - program.previousQuantity) / program.previousQuantity * 100) > 0 ? '#00a758' : '#f44336'
                            }}>
                              {((program.quantity - program.previousQuantity) / program.previousQuantity * 100) > 0 ? '↗' : '↘'} 
                              {Math.abs(((program.quantity - program.previousQuantity) / program.previousQuantity * 100)).toFixed(1)}%
                            </span>
                          )}
                        </td>
                        {Object.keys(previousYearData).length > 0 && (
                          <>
                            <td>
                              {(program.avgUnitPrice / 1000).toFixed(1)}k SEK
                              {program.previousAvgUnitPrice > 0 && (
                                <div style={{ fontSize: '0.85em', color: '#666' }}>
                                  ({(program.previousAvgUnitPrice / 1000).toFixed(1)}k)
                                </div>
                              )}
                            </td>
                            <td>
                              {program.avgPriceChange !== 0 && program.previousAvgUnitPrice > 0 ? (
                                <span style={{
                                  color: program.avgPriceChange > 0 ? '#00a758' : '#f44336',
                                  fontWeight: 'bold'
                                }}>
                                  {program.avgPriceChange > 0 ? '↗' : '↘'} {Math.abs(program.avgPriceChange).toFixed(1)}%
                                </span>
                              ) : '-'}
                            </td>
                          </>
                        )}
                        <td>
                          {groupTotal && groupTotal.price > 0 
                            ? ((program.price / groupTotal.price) * 100).toFixed(1) + '%'
                            : '0%'}
                        </td>
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Produktklass breakdown per programgrupp */}
          {productClassByProgramGroup.length > 0 && Object.keys(previousYearData).length > 0 && (
            <div className="groups-table-container">
              <h3 style={{marginBottom: '20px', color: '#008647'}}>🔍 Produktklass-analys per programgrupp</h3>
              <p style={{marginBottom: '15px', color: '#666', fontSize: '14px'}}>
                Visa vilka produktmodeller som sålts inom varje programgrupp (t.ex. MacBook Air vs MacBook Pro)
              </p>
              <table className="groups-table">
                <thead>
                  <tr>
                    <th>Programgrupp</th>
                    <th>Produktklass</th>
                    <th>Antal {selectedYear}</th>
                    <th>Antal {parseInt(selectedYear) - 1}</th>
                    <th>Volym Δ</th>
                    <th>Snitt-pris {selectedYear}</th>
                    <th>Snitt-pris {parseInt(selectedYear) - 1}</th>
                    <th>Pris Δ</th>
                  </tr>
                </thead>
                <tbody>
                  {programGroups.map(group => {
                    const groupProductClasses = productClassByProgramGroup
                      .filter(pc => pc.programGroupName === group.name)
                      .sort((a, b) => b.quantity - a.quantity);
                    
                    return groupProductClasses.map((pc, index) => (
                      <tr key={`${group.name}-${pc.productClass}`}>
                        {index === 0 && (
                          <td rowSpan={groupProductClasses.length} style={{
                            backgroundColor: '#f0fdf4',
                            fontWeight: 'bold',
                            verticalAlign: 'middle'
                          }}>
                            {group.name}
                          </td>
                        )}
                        <td style={{paddingLeft: '20px', fontWeight: '500'}}>{pc.productClass}</td>
                        <td>{pc.quantity.toLocaleString('sv-SE')}</td>
                        <td>{pc.previousQuantity > 0 ? pc.previousQuantity.toLocaleString('sv-SE') : '-'}</td>
                        <td>
                          {pc.quantityChange !== 0 && pc.previousQuantity > 0 ? (
                            <span style={{
                              color: pc.quantityChange > 0 ? '#00a758' : '#f44336',
                              fontWeight: 'bold'
                            }}>
                              {pc.quantityChange > 0 ? '↗' : '↘'} {Math.abs(pc.quantityChange).toFixed(1)}%
                            </span>
                          ) : '-'}
                        </td>
                        <td>{(pc.avgUnitPrice / 1000).toFixed(1)}k SEK</td>
                        <td>{pc.previousAvgUnitPrice > 0 ? `${(pc.previousAvgUnitPrice / 1000).toFixed(1)}k SEK` : '-'}</td>
                        <td>
                          {pc.avgPriceChange !== 0 && pc.previousAvgUnitPrice > 0 ? (
                            <span style={{
                              color: pc.avgPriceChange > 0 ? '#00a758' : '#f44336',
                              fontWeight: 'bold'
                            }}>
                              {pc.avgPriceChange > 0 ? '↗' : '↘'} {Math.abs(pc.avgPriceChange).toFixed(1)}%
                            </span>
                          ) : '-'}
                        </td>
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
              <div style={{
                marginTop: '15px',
                padding: '12px',
                backgroundColor: '#f0f9ff',
                borderRadius: '8px',
                fontSize: '13px',
                color: '#666'
              }}>
                💡 <strong>Tips:</strong> Jämför volym- och prisförändringar för att förstå produktmix-förskjutningar. 
                T.ex. om MacBook Air ökat kraftigt i volym men snitt-priset sjunkit, förklarar det lägre total omsättning.
              </div>
            </div>
          )}
        </>
      )}

      {groupData.length === 0 && !showCreateGroup && (
        <div className="empty-state">
          <p>Inga programgrupper skapade än. Skapa din första grupp för att börja analysera Apple CRT-program!</p>
        </div>
      )}

      {/* Product Class Groups Section */}
      <div className="section-header">
        <h2>📦 Produktklassgrupper</h2>
        <button 
          className="create-group-btn"
          onClick={() => setShowCreateProductClassGroup(!showCreateProductClassGroup)}
        >
          {showCreateProductClassGroup ? '✖ Stäng' : '+ Skapa produktklassgrupp'}
        </button>
      </div>

      {showCreateProductClassGroup && (
        <div className="group-form">
          <h3>{editingProductClassGroup ? '✏️ Redigera produktklassgrupp' : '➕ Skapa produktklassgrupp'}</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label>Gruppnamn:</label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="t.ex. MacBook-produkter"
              />
            </div>
          </div>

          <div className="category-filter">
            <div className="filter-header">
              <label>Välj produktklasser ({selectedProductClasses.length} valda):</label>
              <div className="filter-buttons">
                <button 
                  className="select-all-btn" 
                  onClick={() => {
                    if (selectedProductClasses.length === availableProductClasses.length) {
                      setSelectedProductClasses([]);
                    } else {
                      setSelectedProductClasses([...availableProductClasses]);
                    }
                  }}
                >
                  {selectedProductClasses.length === availableProductClasses.length 
                    ? 'Avmarkera alla' 
                    : 'Markera alla'}
                </button>
                {selectedProductClasses.length > 0 && (
                  <button 
                    className="clear-btn" 
                    onClick={() => setSelectedProductClasses([])}
                  >
                    🗑️ Rensa
                  </button>
                )}
              </div>
            </div>

            <div className="category-chips">
              {availableProductClasses.map(pc => (
                <label 
                  key={pc} 
                  className={`chip ${selectedProductClasses.includes(pc) ? 'selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedProductClasses.includes(pc)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedProductClasses([...selectedProductClasses, pc]);
                      } else {
                        setSelectedProductClasses(selectedProductClasses.filter(p => p !== pc));
                      }
                    }}
                  />
                  <span>{pc}</span>
                </label>
              ))}
            </div>

            {selectedProductClasses.length > 0 && (
              <div className="selected-count">
                ✓ {selectedProductClasses.length} produktklasser valda
              </div>
            )}
          </div>

          <div className="form-actions">
            <button 
              className="save-btn"
              onClick={editingProductClassGroup ? updateProductClassGroup : createProductClassGroup}
            >
              {editingProductClassGroup ? '💾 Uppdatera' : '✅ Skapa'}
            </button>
            <button 
              className="cancel-btn"
              onClick={editingProductClassGroup ? cancelProductClassEdit : () => {
                setGroupName('');
                setSelectedProductClasses([]);
                setShowCreateProductClassGroup(false);
              }}
            >
              ❌ Avbryt
            </button>
          </div>
        </div>
      )}

      {productClassGroupData.length > 0 && (
        <>
          {/* Chart Settings */}
          <div className="chart-settings-container" style={{
            background: 'white',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '20px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            border: '2px solid #e0e0e0'
          }}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <h3 style={{margin: 0, color: '#008647'}}>⚙️ Diagraminställningar</h3>
              <button 
                className="toggle-groups-btn"
                onClick={() => setShowChartSettings(!showChartSettings)}
                style={{
                  padding: '8px 16px',
                  background: showChartSettings ? '#00a758' : '#f5f5f5',
                  color: showChartSettings ? 'white' : '#333',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.2s'
                }}
              >
                {showChartSettings ? '✓ Stäng inställningar' : '📊 Visa inställningar'}
              </button>
            </div>

            {showChartSettings && (
              <div style={{marginTop: '20px', paddingTop: '20px', borderTop: '2px solid #e0e0e0'}}>
                <div style={{marginBottom: '15px'}}>
                  <div style={{display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'center'}}>
                    <strong style={{color: '#333'}}>Välj produktklassgrupper att visa i diagram:</strong>
                    <button 
                      className="select-all-btn"
                      onClick={() => {
                        if (selectedProductClassGroupsForChart.length === productClassGroups.length) {
                          setSelectedProductClassGroupsForChart([]);
                        } else {
                          setSelectedProductClassGroupsForChart(productClassGroups.map(g => g.id));
                        }
                      }}
                      style={{
                        padding: '6px 12px',
                        fontSize: '0.9em',
                        background: '#2196f3',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: '500'
                      }}
                    >
                      {selectedProductClassGroupsForChart.length === productClassGroups.length 
                        ? 'Avmarkera alla' 
                        : 'Markera alla'}
                    </button>
                  </div>
                  
                  <div className="category-chips" style={{marginTop: '10px'}}>
                    {productClassGroups.map(group => (
                      <label 
                        key={group.id} 
                        className={`chip ${selectedProductClassGroupsForChart.includes(group.id) ? 'selected' : ''}`}
                        style={{cursor: 'pointer'}}
                      >
                        <input
                          type="checkbox"
                          checked={selectedProductClassGroupsForChart.includes(group.id)}
                          onChange={() => {
                            if (selectedProductClassGroupsForChart.includes(group.id)) {
                              setSelectedProductClassGroupsForChart(
                                selectedProductClassGroupsForChart.filter(id => id !== group.id)
                              );
                            } else {
                              setSelectedProductClassGroupsForChart([...selectedProductClassGroupsForChart, group.id]);
                            }
                          }}
                        />
                        <span>{group.name}</span>
                      </label>
                    ))}
                  </div>

                  <div style={{marginTop: '10px', color: '#666', fontSize: '0.9em', fontStyle: 'italic'}}>
                    ✓ {selectedProductClassGroupsForChart.length} av {productClassGroups.length} produktklassgrupper valda för diagram
                  </div>
                </div>

                {/* Year comparison toggle */}
                <div style={{marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #e0e0e0'}}>
                  <label style={{display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer'}}>
                    <input
                      type="checkbox"
                      checked={showYearComparison}
                      onChange={(e) => setShowYearComparison(e.target.checked)}
                      style={{width: '18px', height: '18px', cursor: 'pointer'}}
                    />
                    <strong style={{color: '#333'}}>Visa jämförelse med föregående år</strong>
                  </label>
                  {Object.keys(previousYearData).length === 0 && (
                    <div style={{marginTop: '8px', color: '#999', fontSize: '0.85em', marginLeft: '28px'}}>
                      ⚠️ Ingen data för föregående år tillgänglig
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="chart-section">
            <h3>Omsättning per produktklassgrupp {showYearComparison && Object.keys(previousYearData).length > 0 ? 'med årsjämförelse' : 'uppdelat på program'} (MSEK)</h3>
            <ResponsiveContainer width="100%" height={500}>
              <BarChart data={filteredProductClassGroupData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip content={<CustomTooltip totalKey="price" />} />
                <Legend />
                
                {/* Föregående år total - ljusgrå stapel */}
                {showYearComparison && Object.keys(previousYearData).length > 0 && (
                  <Bar 
                    dataKey="previousPrice"
                    fill="#e0e0e0"
                    name={`Total ${parseInt(selectedYear) - 1}`}
                    label={(props) => {
                      const { x, y, width, height, value } = props;
                      if (height < 20 || !value) return null;
                      return (
                        <text
                          x={x + width / 2}
                          y={y + height / 2}
                          fill="#666"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          style={{ fontSize: '10px', fontWeight: 'bold' }}
                        >
                          {value.toFixed(1)}M
                        </text>
                      );
                    }}
                  />
                )}

                {/* Nuvarande år - uppdelat på program */}
                {availablePrograms.map((program) => {
                  // Hitta vilken programgrupp detta program tillhör
                  const programGroup = programGroups.find(pg => pg.programs.includes(program));
                  
                  // Färgpaletter per programgrupp
                  const colorPalettes = {
                    'Business': ['#00a758', '#008647', '#006b3a', '#00523d'],
                    'Education': ['#2196f3', '#1976d2', '#1565c0', '#0d47a1'],
                    'K12': ['#ff9800', '#f57c00', '#e65100', '#bf360c'],
                    'default': ['#9c27b0', '#7b1fa2', '#6a1b9a', '#4a148c']
                  };
                  
                  const palette = programGroup 
                    ? (colorPalettes[programGroup.name] || colorPalettes.default)
                    : colorPalettes.default;
                  
                  // Hitta index inom programgruppen för att välja färg
                  const programIndex = programGroup 
                    ? programGroup.programs.indexOf(program)
                    : 0;
                  
                  const color = palette[programIndex % palette.length];
                  
                  return (
                    <Bar 
                      key={program}
                      dataKey={`${program}_price`} 
                      stackId="price"
                      fill={color} 
                      name={program}
                      label={(props) => {
                        const { x, y, width, height, value, index } = props;
                        const dataPoint = filteredProductClassGroupData[index];
                        const total = dataPoint ? dataPoint.price : 0;
                        return (
                          <CustomBarLabel 
                            {...props} 
                            name={program}
                            totalValue={total}
                            totalKey="price"
                          />
                        );
                      }}
                    />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-section">
            <h3>Antal enheter per produktklassgrupp {showYearComparison && Object.keys(previousYearData).length > 0 ? 'med årsjämförelse' : 'uppdelat på program'}</h3>
            <ResponsiveContainer width="100%" height={500}>
              <BarChart data={filteredProductClassGroupData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip content={<CustomTooltip totalKey="quantity" />} />
                <Legend />

                {/* Föregående år total - ljusgrå stapel */}
                {showYearComparison && Object.keys(previousYearData).length > 0 && (
                  <Bar 
                    dataKey="previousQuantity"
                    fill="#e0e0e0"
                    name={`Total ${parseInt(selectedYear) - 1}`}
                    label={(props) => {
                      const { x, y, width, height, value } = props;
                      if (height < 20 || !value) return null;
                      return (
                        <text
                          x={x + width / 2}
                          y={y + height / 2}
                          fill="#666"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          style={{ fontSize: '10px', fontWeight: 'bold' }}
                        >
                          {value.toLocaleString('sv-SE', {maximumFractionDigits: 0})}
                        </text>
                      );
                    }}
                  />
                )}

                {/* Nuvarande år - uppdelat på program */}
                {availablePrograms.map((program) => {
                  // Hitta vilken programgrupp detta program tillhör
                  const programGroup = programGroups.find(pg => pg.programs.includes(program));
                  
                  // Färgpaletter per programgrupp
                  const colorPalettes = {
                    'Business': ['#00a758', '#008647', '#006b3a', '#00523d'],
                    'Education': ['#2196f3', '#1976d2', '#1565c0', '#0d47a1'],
                    'K12': ['#ff9800', '#f57c00', '#e65100', '#bf360c'],
                    'default': ['#9c27b0', '#7b1fa2', '#6a1b9a', '#4a148c']
                  };
                  
                  const palette = programGroup 
                    ? (colorPalettes[programGroup.name] || colorPalettes.default)
                    : colorPalettes.default;
                  
                  // Hitta index inom programgruppen för att välja färg
                  const programIndex = programGroup 
                    ? programGroup.programs.indexOf(program)
                    : 0;
                  
                  const color = palette[programIndex % palette.length];
                  
                  return (
                    <Bar 
                      key={program}
                      dataKey={`${program}_quantity`} 
                      stackId="quantity"
                      fill={color} 
                      name={program}
                      label={(props) => {
                        const { x, y, width, height, value, index } = props;
                        const dataPoint = filteredProductClassGroupData[index];
                        const total = dataPoint ? dataPoint.quantity : 0;
                        return (
                          <CustomBarLabel 
                            {...props} 
                            name={program}
                            totalValue={total}
                            totalKey="quantity"
                          />
                        );
                      }}
                    />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="groups-table-container">
            <table className="groups-table">
              <thead>
                <tr>
                  <th>Gruppnamn</th>
                  <th>Produktklasser</th>
                  <th>Omsättning (MSEK)</th>
                  {showYearComparison && Object.keys(previousYearData).length > 0 && (
                    <th>Förra året</th>
                  )}
                  {showYearComparison && Object.keys(previousYearData).length > 0 && (
                    <th>Förändring</th>
                  )}
                  <th>Antal enheter</th>
                  {showYearComparison && Object.keys(previousYearData).length > 0 && (
                    <th>Förra året</th>
                  )}
                  {showYearComparison && Object.keys(previousYearData).length > 0 && (
                    <th>Förändring</th>
                  )}
                  {programGroups.map(pg => (
                    <th key={pg.name} style={{fontSize: '0.9em'}}>{pg.name}</th>
                  ))}
                  <th>Åtgärder</th>
                </tr>
              </thead>
              <tbody>
                {productClassGroups.map((groupInfo) => {
                  const data = productClassGroupData.find(g => g.name === groupInfo.name);
                  return (
                    <tr key={groupInfo.id}>
                      <td><strong>{groupInfo.name}</strong></td>
                      <td>
                        <div className="category-tags">
                          {groupInfo.productClasses.slice(0, 3).map(pc => (
                            <span key={pc} className="category-chip">{pc}</span>
                          ))}
                          {groupInfo.productClasses.length > 3 && (
                            <span className="more-badge">+{groupInfo.productClasses.length - 3} mer</span>
                          )}
                        </div>
                      </td>
                      <td>{data ? data.price.toFixed(2) : '0.00'}</td>
                      {showYearComparison && Object.keys(previousYearData).length > 0 && (
                        <td style={{color: '#666', fontSize: '0.9em'}}>
                          {data && data.previousPrice ? data.previousPrice.toFixed(2) : '-'}
                        </td>
                      )}
                      {showYearComparison && Object.keys(previousYearData).length > 0 && (
                        <td style={{
                          fontWeight: 'bold',
                          color: data && data.priceChange > 0 ? '#00a758' : data && data.priceChange < 0 ? '#f44336' : '#666'
                        }}>
                          {data && data.priceChange ? (
                            <>
                              {data.priceChange > 0 ? '↗' : '↘'} {Math.abs(data.priceChange).toFixed(1)}%
                            </>
                          ) : '-'}
                        </td>
                      )}
                      <td>{data ? data.quantity.toLocaleString('sv-SE') : '0'}</td>
                      {showYearComparison && Object.keys(previousYearData).length > 0 && (
                        <td style={{color: '#666', fontSize: '0.9em'}}>
                          {data && data.previousQuantity ? data.previousQuantity.toLocaleString('sv-SE') : '-'}
                        </td>
                      )}
                      {showYearComparison && Object.keys(previousYearData).length > 0 && (
                        <td style={{
                          fontWeight: 'bold',
                          color: data && data.quantityChange > 0 ? '#00a758' : data && data.quantityChange < 0 ? '#f44336' : '#666'
                        }}>
                          {data && data.quantityChange ? (
                            <>
                              {data.quantityChange > 0 ? '↗' : '↘'} {Math.abs(data.quantityChange).toFixed(1)}%
                            </>
                          ) : '-'}
                        </td>
                      )}
                      {programGroups.map(pg => {
                        const pgData = data && data.programGroupBreakdown ? data.programGroupBreakdown[pg.name] : null;
                        return (
                          <td key={pg.name} style={{fontSize: '0.9em'}}>
                            {pgData ? (
                              <>
                                <div>{pgData.price.toFixed(2)} MSEK</div>
                                <div style={{color: '#666', fontSize: '0.85em'}}>
                                  {pgData.quantity.toLocaleString('sv-SE')} st
                                </div>
                              </>
                            ) : (
                              <span style={{color: '#999'}}>-</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="action-cell">
                        <button 
                          className="action-btn edit-btn"
                          onClick={() => startEditProductClassGroup(groupInfo)}
                        >
                          ✏️ Redigera
                        </button>
                        <button 
                          className="action-btn delete-btn"
                          onClick={() => deleteProductClassGroup(groupInfo.id)}
                        >
                          🗑️ Ta bort
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Program-level breakdown for Product Classes */}
          {productClassProgramBreakdown.length > 0 && (
            <div className="groups-table-container">
              <h3 style={{marginBottom: '20px', color: '#008647'}}>📋 Produktklass per program</h3>
              <p style={{color: '#666', marginBottom: '20px', fontStyle: 'italic'}}>
                Visar varje produktklass uppdelad på individuella program
              </p>
              <table className="groups-table">
                <thead>
                  <tr>
                    <th>Produktklassgrupp</th>
                    <th>Produktklass</th>
                    <th>Program</th>
                    <th>Programgrupp</th>
                    <th>Omsättning (MSEK)</th>
                    <th>Antal units</th>
                  </tr>
                </thead>
                <tbody>
                  {productClassGroups.map(group => {
                    const groupItems = productClassProgramBreakdown.filter(
                      p => p.productClassGroupName === group.name
                    );
                    
                    if (groupItems.length === 0) return null;

                    return groupItems.map((item, index) => (
                      <tr key={`${group.name}-${item.productClass}-${item.program}`}>
                        {index === 0 && (
                          <td rowSpan={groupItems.length} style={{
                            backgroundColor: '#f0fdf4',
                            fontWeight: 'bold',
                            verticalAlign: 'middle',
                            borderRight: '2px solid #00a758'
                          }}>
                            {group.name}
                          </td>
                        )}
                        <td style={{paddingLeft: '15px', fontSize: '0.95em'}}>
                          {item.productClass}
                        </td>
                        <td style={{fontSize: '0.9em', color: '#444'}}>
                          {item.program}
                        </td>
                        <td>
                          <span style={{
                            padding: '4px 10px',
                            background: '#e3f2fd',
                            borderRadius: '12px',
                            fontSize: '0.85em',
                            fontWeight: '500'
                          }}>
                            {item.programGroup}
                          </span>
                        </td>
                        <td>{item.price.toFixed(2)}</td>
                        <td>{item.quantity.toLocaleString('sv-SE')}</td>
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {productClassGroupData.length === 0 && !showCreateProductClassGroup && (
        <div className="empty-state">
          <p>Inga produktklassgrupper skapade än. Skapa din första grupp för att analysera produktklasser!</p>
        </div>
      )}
    </div>
  );
};

export default AppleCRTAnalysis;
