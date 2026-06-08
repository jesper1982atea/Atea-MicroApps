import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

const YearComparison = ({ allData, selectedYear, metric, selectedCategories, selectedManufacturers }) => {
  const currentYear = selectedYear;
  const previousYear = String(parseInt(selectedYear) - 1);

  if (!allData[currentYear] || !allData[previousYear]) {
    return (
      <div className="comparison-info">
        <p>Ingen data för {previousYear} att jämföra med. Lägg till Sales-{previousYear}-*.xlsx i data-mappen.</p>
      </div>
    );
  }

  // Funktion för att hämta all data för ett år (alla månader)
  const getYearData = (year) => {
    if (!allData[year]) return [];
    const yearDataByMonth = allData[year];
    let combinedData = [];
    Object.keys(yearDataByMonth).forEach(month => {
      combinedData = [...combinedData, ...yearDataByMonth[month]];
    });
    return combinedData;
  };

  const calculateYearData = (year) => {
    let yearData = getYearData(year);
    
    if (selectedCategories.length > 0) {
      yearData = yearData.filter(row => selectedCategories.includes(row.CatLevel_Id4));
    }
    
    if (selectedManufacturers.length > 0) {
      yearData = yearData.filter(row => selectedManufacturers.includes(row.MfrName));
    }

    const manufacturerData = {};
    yearData.forEach(row => {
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
    
    return Object.entries(manufacturerData).map(([name, value]) => ({
      name,
      value,
      percentage: total > 0 ? ((value / total) * 100) : 0
    }));
  };

  const currentData = calculateYearData(currentYear);
  const previousData = calculateYearData(previousYear);

  const comparison = currentData.map(current => {
    const previous = previousData.find(p => p.name === current.name);
    const change = previous ? current.percentage - previous.percentage : current.percentage;
    
    return {
      name: current.name,
      current: parseFloat(current.percentage.toFixed(2)),
      previous: previous ? parseFloat(previous.percentage.toFixed(2)) : 0,
      change: parseFloat(change.toFixed(2))
    };
  }).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));

  const getCategoryBreakdown = (manufacturer) => {
    const currentYearData = getYearData(currentYear).filter(row => row.MfrName === manufacturer);
    const previousYearData = getYearData(previousYear).filter(row => row.MfrName === manufacturer);

    const getCategoryStats = (data) => {
      const categoryData = {};
      data.forEach(row => {
        const category = row.CatLevel_Id4 || 'Okänd';
        const value = metric === 'omsattning' 
          ? (parseFloat(row.RadbeloppSEK) || 0)
          : (parseFloat(row.Antal) || 1);
        
        if (!categoryData[category]) {
          categoryData[category] = 0;
        }
        categoryData[category] += value;
      });
      return categoryData;
    };

    const currentCats = getCategoryStats(currentYearData);
    const previousCats = getCategoryStats(previousYearData);

    const allCategories = new Set([...Object.keys(currentCats), ...Object.keys(previousCats)]);
    
    return Array.from(allCategories).map(cat => ({
      category: cat,
      current: currentCats[cat] || 0,
      previous: previousCats[cat] || 0,
      change: (currentCats[cat] || 0) - (previousCats[cat] || 0)
    })).sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, 5);
  };

  return (
    <div className="year-comparison">
      <h2>📊 Jämförelse {previousYear} vs {currentYear}</h2>
      
      <div className="comparison-chart">
        <h3>Share of Wallet - Förändring per Tillverkare</h3>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={comparison}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" angle={-45} textAnchor="end" height={120} />
            <YAxis label={{ value: 'Share of Wallet (%)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="previous" fill="#95a5a6" name={previousYear} />
            <Bar dataKey="current" fill="#667eea" name={currentYear} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="comparison-table">
        <h3>Detaljerad Förändring</h3>
        <table>
          <thead>
            <tr>
              <th>Tillverkare</th>
              <th>{previousYear} (%)</th>
              <th>{currentYear} (%)</th>
              <th>Förändring</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {comparison.map((row, index) => (
              <React.Fragment key={index}>
                <tr className={row.change > 0 ? 'positive' : row.change < 0 ? 'negative' : ''}>
                  <td><strong>{row.name}</strong></td>
                  <td>{row.previous.toFixed(2)}%</td>
                  <td>{row.current.toFixed(2)}%</td>
                  <td>
                    <span className={`change ${row.change > 0 ? 'up' : row.change < 0 ? 'down' : 'neutral'}`}>
                      {row.change > 0 ? '▲' : row.change < 0 ? '▼' : '='} {Math.abs(row.change).toFixed(2)}%
                    </span>
                  </td>
                  <td>
                    {row.change > 0 ? '📈 Ökar' : row.change < 0 ? '📉 Minskar' : '➡️ Oförändrad'}
                  </td>
                </tr>
                <tr className="category-breakdown">
                  <td colSpan="5">
                    <details>
                      <summary>Visa top 5 kategorier med störst förändring</summary>
                      <div className="category-details">
                        {getCategoryBreakdown(row.name).map((cat, i) => (
                          <div key={i} className="category-item">
                            <span className="cat-name">{cat.category}</span>
                            <span className={`cat-change ${cat.change > 0 ? 'up' : 'down'}`}>
                              {cat.change > 0 ? '▲' : '▼'} {metric === 'omsattning' 
                                ? `${Math.abs(cat.change).toLocaleString('sv-SE', { maximumFractionDigits: 0 })} SEK`
                                : `${Math.abs(cat.change).toLocaleString('sv-SE')} st`
                              }
                            </span>
                          </div>
                        ))}
                      </div>
                    </details>
                  </td>
                </tr>
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default YearComparison;
