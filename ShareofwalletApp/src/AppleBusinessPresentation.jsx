import React, { useState, useEffect } from 'react';
import PptxGenJS from 'pptxgenjs';

const AppleBusinessPresentation = () => {
  const [categoryData, setCategoryData] = useState({ digitalWorkplace: [], hybridPlatforms: [] });
  const [crtData, setCRTData] = useState({ Full: [] });
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState('2025');
  const [availableYears, setAvailableYears] = useState([]);
  const [programGroups, setProgramGroups] = useState([]);

  useEffect(() => {
    loadData();
    loadSavedGroups();
  }, [selectedYear]);

  const loadSavedGroups = () => {
    const savedProgramGroups = localStorage.getItem('appleCRTProgramGroups');
    if (savedProgramGroups) {
      setProgramGroups(JSON.parse(savedProgramGroups));
    }
  };

  const loadData = async () => {
    setLoading(true);
    
    try {
      // Ladda Digital Workplace data
      const dwResponse = await fetch(`/data/DigitalWorkplace/sales-${selectedYear}.json`);
      const dwData = await dwResponse.json();
      const dwFlat = Object.values(dwData).flat();
      
      // Ladda HybridPlatforms data
      let hpFlat = [];
      try {
        const hpResponse = await fetch(`/data/HybridPlatforms/sales-${selectedYear}.json`);
        const hpData = await hpResponse.json();
        hpFlat = Object.values(hpData).flat();
      } catch (e) {
        console.log('No HybridPlatforms data for', selectedYear);
      }
      
      setCategoryData({ digitalWorkplace: dwFlat, hybridPlatforms: hpFlat });
      
      // Ladda Apple CRT data
      const crtResponse = await fetch(`/data/AppleCrt/sales-${selectedYear}.json`);
      const crtDataLoaded = await crtResponse.json();
      setCRTData(crtDataLoaded);
      
      // Hitta tillgängliga år
      const years = ['2024', '2025'];
      setAvailableYears(years);
      
    } catch (error) {
      console.error('Error loading data:', error);
    }
    
    setLoading(false);
  };

  const generatePresentation = async () => {
    const pptx = new PptxGenJS();
    
    // Atea färger
    const ateaGreen = '00a758';
    const ateaDarkGreen = '008647';
    const ateaLightGreen = 'E8F5E9';
    
    // Beräkna Apple totaler från DW/HP
    let appleTotalRevenue = 0;
    let appleTotalQuantity = 0;
    
    [...categoryData.digitalWorkplace, ...categoryData.hybridPlatforms].forEach(row => {
      if (row.MfrName === 'Apple') {
        appleTotalRevenue += parseFloat(row.RadbeloppSEK) || 0;
        appleTotalQuantity += parseFloat(row.Antal) || 0;
      }
    });
    
    // Beräkna CRT Business/Education split
    const educationProgramGroup = programGroups.find(pg => pg.name === 'Education');
    const educationPrograms = educationProgramGroup ? educationProgramGroup.programs : [];
    const businessProgramGroup = programGroups.find(pg => pg.name === 'Business');
    const businessPrograms = businessProgramGroup ? businessProgramGroup.programs : [];
    
    let crtBusinessRev = 0;
    let crtBusinessQty = 0;
    let crtEducationRev = 0;
    let crtEducationQty = 0;
    
    if (crtData && crtData.Full) {
      crtData.Full.forEach(row => {
        const rev = parseFloat(row.TotalPrice) || 0;
        const qty = parseFloat(row.Quantity) || 0;
        
        if (educationPrograms.includes(row.Program)) {
          crtEducationRev += rev;
          crtEducationQty += qty;
        } else if (businessPrograms.includes(row.Program)) {
          crtBusinessRev += rev;
          crtBusinessQty += qty;
        }
      });
    }
    
    // Beräkna per produktklass
    const productClassData = {};
    if (crtData && crtData.Full) {
      crtData.Full.forEach(row => {
        const productClass = row.ProductClass || 'Unknown';
        if (!productClassData[productClass]) {
          productClassData[productClass] = { revenue: 0, quantity: 0 };
        }
        productClassData[productClass].revenue += parseFloat(row.TotalPrice) || 0;
        productClassData[productClass].quantity += parseFloat(row.Quantity) || 0;
      });
    }
    
    // Sortera och gruppera produktklasser
    const macProducts = ['MacBook Air', 'MacBook Pro', 'iMac', 'Mac mini', 'Mac Pro', 'Mac Studio'];
    const iPadProducts = ['iPad', 'iPad Air', 'iPad Pro', 'iPad mini'];
    const iPhoneProducts = ['iPhone'];
    
    let macRevenue = 0;
    let iPadRevenue = 0;
    let iPhoneRevenue = 0;
    let otherRevenue = 0;
    
    let macQuantity = 0;
    let iPadQuantity = 0;
    let iPhoneQuantity = 0;
    let otherQuantity = 0;
    
    Object.entries(productClassData).forEach(([productClass, data]) => {
      if (macProducts.some(mac => productClass.includes(mac))) {
        macRevenue += data.revenue;
        macQuantity += data.quantity;
      } else if (iPadProducts.some(ipad => productClass.includes(ipad))) {
        iPadRevenue += data.revenue;
        iPadQuantity += data.quantity;
      } else if (productClass.includes('iPhone')) {
        iPhoneRevenue += data.revenue;
        iPhoneQuantity += data.quantity;
      } else {
        otherRevenue += data.revenue;
        otherQuantity += data.quantity;
      }
    });
    
    // ============ SLIDE 1: TITLE SLIDE ============
    let slide = pptx.addSlide();
    slide.background = { color: ateaDarkGreen };
    slide.addText('Apple Business Review', {
      x: 0.5, y: 2.5, w: 9, h: 1,
      fontSize: 44, bold: true, color: 'FFFFFF', align: 'center'
    });
    slide.addText(`FY${selectedYear}`, {
      x: 0.5, y: 3.5, w: 9, h: 0.5,
      fontSize: 28, color: 'A8E6CF', align: 'center'
    });
    slide.addText('Atea Share of Wallet Analysis', {
      x: 0.5, y: 4.5, w: 9, h: 0.3,
      fontSize: 16, color: 'FFFFFF', align: 'center', italic: true
    });
    
    // ============ SLIDE 2: PARTNER PROFILE & PERFORMANCE ============
    slide = pptx.addSlide();
    slide.addText('Partner Profile & Performance', {
      x: 0.5, y: 0.3, w: 9, h: 0.5,
      fontSize: 28, bold: true, color: ateaDarkGreen
    });
    
    const overviewData = [
      ['Metric', `FY${selectedYear}`, 'Notes'],
      ['Total Apple Revenue', `${(appleTotalRevenue / 1000000).toFixed(2)} MSEK`, 'All Apple products'],
      ['Total Units Sold', `${appleTotalQuantity.toLocaleString('sv-SE')} st`, 'Combined DW + HP'],
      ['Business Revenue (CRT)', `${(crtBusinessRev / 1000000).toFixed(2)} MSEK`, 'From CRT programs'],
      ['Education Revenue (CRT)', `${(crtEducationRev / 1000000).toFixed(2)} MSEK`, 'From CRT programs'],
      ['Average Deal Size', `${appleTotalQuantity > 0 ? ((appleTotalRevenue / appleTotalQuantity) / 1000).toFixed(0) : 0} kSEK`, 'Per unit']
    ];
    
    slide.addTable(overviewData, {
      x: 1, y: 1.5, w: 8, h: 3,
      fontSize: 14,
      border: { pt: 1, color: 'CFCFCF' },
      fill: { color: ateaLightGreen },
      color: '333333'
    });
    
    // ============ SLIDE 3: BUSINESS PERFORMANCE BY LOB ============
    slide = pptx.addSlide();
    slide.addText(`Business Performance by Line of Business - FY${selectedYear}`, {
      x: 0.5, y: 0.3, w: 9, h: 0.5,
      fontSize: 24, bold: true, color: ateaDarkGreen
    });
    
    const lobChartData = [
      {
        name: `FY${selectedYear}`,
        labels: ['Mac', 'iPad', 'iPhone', 'Other'],
        values: [
          macRevenue / 1000000,
          iPadRevenue / 1000000,
          iPhoneRevenue / 1000000,
          otherRevenue / 1000000
        ]
      }
    ];
    
    slide.addChart(pptx.ChartType.bar, lobChartData, {
      x: 0.5, y: 1.5, w: 9, h: 3.5,
      chartColors: [ateaGreen, '4CAF50', '66BB6A', 'A8E6CF'],
      showLegend: false,
      showTitle: false,
      valAxisTitle: 'Revenue (MSEK)',
      catAxisLabelFontSize: 14,
      valAxisLabelFontSize: 12
    });
    
    // Tabell under diagram
    const lobTableData = [
      ['Product Line', 'Revenue (MSEK)', 'Units', '% of Total'],
      [
        'Mac',
        (macRevenue / 1000000).toFixed(2),
        macQuantity.toLocaleString('sv-SE'),
        `${((macRevenue / (crtBusinessRev + crtEducationRev)) * 100).toFixed(1)}%`
      ],
      [
        'iPad',
        (iPadRevenue / 1000000).toFixed(2),
        iPadQuantity.toLocaleString('sv-SE'),
        `${((iPadRevenue / (crtBusinessRev + crtEducationRev)) * 100).toFixed(1)}%`
      ],
      [
        'iPhone',
        (iPhoneRevenue / 1000000).toFixed(2),
        iPhoneQuantity.toLocaleString('sv-SE'),
        `${((iPhoneRevenue / (crtBusinessRev + crtEducationRev)) * 100).toFixed(1)}%`
      ],
      [
        'Other',
        (otherRevenue / 1000000).toFixed(2),
        otherQuantity.toLocaleString('sv-SE'),
        `${((otherRevenue / (crtBusinessRev + crtEducationRev)) * 100).toFixed(1)}%`
      ]
    ];
    
    slide.addTable(lobTableData, {
      x: 1.5, y: 5.2, w: 7, h: 1.2,
      fontSize: 11,
      border: { pt: 1, color: 'CFCFCF' }
    });
    
    // ============ SLIDE 4: BUSINESS PERFORMANCE BY SEGMENT ============
    slide = pptx.addSlide();
    slide.addText(`Business Performance by Segment - FY${selectedYear}`, {
      x: 0.5, y: 0.3, w: 9, h: 0.5,
      fontSize: 24, bold: true, color: ateaDarkGreen
    });
    
    const segmentChartData = [
      {
        name: `FY${selectedYear}`,
        labels: ['Business', 'Education'],
        values: [
          crtBusinessRev / 1000000,
          crtEducationRev / 1000000
        ]
      }
    ];
    
    slide.addChart(pptx.ChartType.bar, segmentChartData, {
      x: 1.5, y: 1.5, w: 7, h: 3,
      chartColors: ['FF9800', '2196F3'],
      showLegend: false,
      showTitle: false,
      valAxisTitle: 'Revenue (MSEK)',
      catAxisLabelFontSize: 16,
      valAxisLabelFontSize: 12
    });
    
    const segmentTableData = [
      ['Segment', 'Revenue (MSEK)', 'Units', '% of Total', 'Avg Deal Size (kSEK)'],
      [
        'Business',
        (crtBusinessRev / 1000000).toFixed(2),
        crtBusinessQty.toLocaleString('sv-SE'),
        `${((crtBusinessRev / (crtBusinessRev + crtEducationRev)) * 100).toFixed(1)}%`,
        crtBusinessQty > 0 ? ((crtBusinessRev / crtBusinessQty) / 1000).toFixed(0) : '0'
      ],
      [
        'Education',
        (crtEducationRev / 1000000).toFixed(2),
        crtEducationQty.toLocaleString('sv-SE'),
        `${((crtEducationRev / (crtBusinessRev + crtEducationRev)) * 100).toFixed(1)}%`,
        crtEducationQty > 0 ? ((crtEducationRev / crtEducationQty) / 1000).toFixed(0) : '0'
      ]
    ];
    
    slide.addTable(segmentTableData, {
      x: 1, y: 5, w: 8, h: 1,
      fontSize: 12,
      border: { pt: 1, color: 'CFCFCF' }
    });
    
    // ============ SLIDE 5: TOP PRODUCTS DETAIL ============
    slide = pptx.addSlide();
    slide.addText(`Top Products by Revenue - FY${selectedYear}`, {
      x: 0.5, y: 0.3, w: 9, h: 0.5,
      fontSize: 24, bold: true, color: ateaDarkGreen
    });
    
    const topProducts = Object.entries(productClassData)
      .filter(([name, data]) => data.revenue > 0)
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 10);
    
    const topProductsTableData = [
      ['Rank', 'Product Class', 'Revenue (MSEK)', 'Units', '% of Total'],
      ...topProducts.map(([name, data], idx) => [
        `${idx + 1}`,
        name,
        (data.revenue / 1000000).toFixed(2),
        data.quantity.toLocaleString('sv-SE'),
        `${((data.revenue / (crtBusinessRev + crtEducationRev)) * 100).toFixed(1)}%`
      ])
    ];
    
    slide.addTable(topProductsTableData, {
      x: 0.5, y: 1.2, w: 9, h: 4.5,
      fontSize: 11,
      border: { pt: 1, color: 'CFCFCF' },
      rowH: 0.4
    });
    
    // ============ SLIDE 6: SUMMARY & RECOMMENDATIONS ============
    slide = pptx.addSlide();
    slide.addText('Key Insights & Recommendations', {
      x: 0.5, y: 0.3, w: 9, h: 0.5,
      fontSize: 28, bold: true, color: ateaDarkGreen
    });
    
    const totalCRT = crtBusinessRev + crtEducationRev;
    const businessPercent = (crtBusinessRev / totalCRT * 100).toFixed(1);
    const educationPercent = (crtEducationRev / totalCRT * 100).toFixed(1);
    
    const insights = [
      `• Total Apple revenue: ${(appleTotalRevenue / 1000000).toFixed(2)} MSEK`,
      `• Business segment represents ${businessPercent}% of CRT revenue`,
      `• Education segment represents ${educationPercent}% of CRT revenue`,
      `• Mac products account for ${((macRevenue / totalCRT) * 100).toFixed(1)}% of revenue`,
      `• iPad products account for ${((iPadRevenue / totalCRT) * 100).toFixed(1)}% of revenue`,
      `• Average deal size: ${appleTotalQuantity > 0 ? ((appleTotalRevenue / appleTotalQuantity) / 1000).toFixed(0) : 0} kSEK per unit`
    ];
    
    slide.addText(insights.join('\n'), {
      x: 1, y: 1.5, w: 8, h: 3.5,
      fontSize: 16, color: '333333', lineSpacing: 32
    });
    
    slide.addText('Generated by Atea Share of Wallet Analysis Tool', {
      x: 0.5, y: 6.5, w: 9, h: 0.3,
      fontSize: 10, color: '999999', align: 'center', italic: true
    });
    
    // Spara presentationen
    pptx.writeFile({ fileName: `Apple_Business_Review_FY${selectedYear}.pptx` });
    alert(`Apple Business Presentation skapad för FY${selectedYear}!`);
  };

  if (loading) {
    return (
      <div className="apple-business-presentation" style={{padding: '20px'}}>
        <div className="loading">Laddar data...</div>
      </div>
    );
  }

  return (
    <div className="apple-business-presentation" style={{padding: '20px'}}>
      <div style={{marginBottom: '30px', borderBottom: '3px solid #008647', paddingBottom: '20px'}}>
        <h2 style={{color: '#008647', marginBottom: '10px'}}>📊 Apple Business Presentation</h2>
        <p style={{color: '#666', fontSize: '14px'}}>
          Generera en professionell business review presentation baserad på Apple CRT och Digital Workplace data.
        </p>
      </div>

      <div style={{marginBottom: '30px', padding: '20px', backgroundColor: '#f9f9f9', borderRadius: '8px'}}>
        <h3 style={{marginBottom: '15px', color: '#008647'}}>⚙️ Inställningar</h3>
        
        <div style={{marginBottom: '20px'}}>
          <label style={{display: 'block', marginBottom: '8px', fontWeight: '500'}}>
            Välj år:
          </label>
          <select 
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            style={{padding: '8px', fontSize: '14px', minWidth: '150px'}}
          >
            {availableYears.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>

        <button
          onClick={generatePresentation}
          style={{
            padding: '12px 24px',
            fontSize: '16px',
            backgroundColor: '#00a758',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          🎯 Generera Business Presentation
        </button>
      </div>

      <div style={{padding: '20px', backgroundColor: '#e8f5e9', borderRadius: '8px', border: '1px solid #00a758'}}>
        <h3 style={{marginBottom: '15px', color: '#008647'}}>📋 Presentationen innehåller:</h3>
        <ul style={{lineHeight: '1.8', color: '#333'}}>
          <li>✅ <strong>Title Slide</strong> - Apple Business Review FY{selectedYear}</li>
          <li>✅ <strong>Partner Profile & Performance</strong> - Översikt och nyckeltal</li>
          <li>✅ <strong>Business Performance by LOB</strong> - Mac, iPad, iPhone, Other</li>
          <li>✅ <strong>Business Performance by Segment</strong> - Business vs Education</li>
          <li>✅ <strong>Top Products Detail</strong> - Topp 10 produkter</li>
          <li>✅ <strong>Key Insights & Recommendations</strong> - Sammanfattning</li>
        </ul>
      </div>
    </div>
  );
};

export default AppleBusinessPresentation;
