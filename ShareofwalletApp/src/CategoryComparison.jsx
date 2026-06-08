import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const CategoryComparison = ({ currentYearData, previousYearData, selectedYear }) => {
  const [categoryGroups, setCategoryGroups] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [availableCategories, setAvailableCategories] = useState([]);
  const [categorySearchTerm, setCategorySearchTerm] = useState('');
  const [manufacturers, setManufacturers] = useState([]);
  const [selectedManufacturers, setSelectedManufacturers] = useState([]);
  const [manufacturerSearchTerm, setManufacturerSearchTerm] = useState('');
  const [manufacturerMode, setManufacturerMode] = useState('all'); // 'all', 'specific', 'except'
  const [groupName, setGroupName] = useState('');
  const [editingGroup, setEditingGroup] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showGroupsList, setShowGroupsList] = useState(false);

  const STRATEGIC_MANUFACTURERS = [
    'Apple', 'HP', 'Lenovo', 'Dell', 'Microsoft', 
    'Samsung', 'Cisco', 'Poly', 'Logitech', 'LG Electronics'
  ];

  useEffect(() => {
    loadSavedGroups();
    extractCategories();
    extractManufacturers();
  }, [currentYearData]);

  const loadSavedGroups = () => {
    const saved = localStorage.getItem('categoryGroups');
    if (saved) {
      setCategoryGroups(JSON.parse(saved));
    }
  };

  const saveGroups = (groups) => {
    localStorage.setItem('categoryGroups', JSON.stringify(groups));
    setCategoryGroups(groups);
  };

  const extractCategories = () => {
    if (!currentYearData) return;
    
    const currentData = Array.isArray(currentYearData) 
      ? currentYearData 
      : Object.values(currentYearData).flat();
    
    const categorySet = new Set();
    currentData.forEach(row => {
      if (row.CatLevel_Id4) {
        categorySet.add(row.CatLevel_Id4);
      }
    });
    
    setAvailableCategories(Array.from(categorySet).sort());
  };

  const extractManufacturers = () => {
    if (!currentYearData) return;
    
    const currentData = Array.isArray(currentYearData) 
      ? currentYearData 
      : Object.values(currentYearData).flat();
    
    const mfrSet = new Set();
    currentData.forEach(row => {
      if (row.MfrName) {
        mfrSet.add(row.MfrName);
      }
    });
    
    setManufacturers(Array.from(mfrSet).sort());
  };

  const createGroup = () => {
    if (!groupName || selectedCategories.length === 0) {
      alert('Ange gruppnamn och välj minst en kategori');
      return;
    }

    const newGroup = {
      id: Date.now(),
      name: groupName,
      categories: selectedCategories,
      manufacturerMode: manufacturerMode,
      manufacturers: selectedManufacturers
    };

    const updatedGroups = [...categoryGroups, newGroup];
    saveGroups(updatedGroups);
    
    setGroupName('');
    setSelectedCategories([]);
    setSelectedManufacturers([]);
    setManufacturerMode('all');
    setShowCreateForm(false);
  };

  const updateGroup = () => {
    if (!groupName || selectedCategories.length === 0) {
      alert('Ange gruppnamn och välj minst en kategori');
      return;
    }

    const updatedGroups = categoryGroups.map(g => 
      g.id === editingGroup.id 
        ? { 
            ...g, 
            name: groupName, 
            categories: selectedCategories, 
            manufacturerMode: manufacturerMode,
            manufacturers: selectedManufacturers
          }
        : g
    );
    
    saveGroups(updatedGroups);
    setEditingGroup(null);
    setGroupName('');
    setSelectedCategories([]);
    setSelectedManufacturers([]);
    setManufacturerMode('all');
  };

  const deleteGroup = (groupId) => {
    if (confirm('Är du säker på att du vill ta bort denna grupp?')) {
      const updatedGroups = categoryGroups.filter(g => g.id !== groupId);
      saveGroups(updatedGroups);
    }
  };

  const startEditGroup = (group) => {
    setEditingGroup(group);
    setGroupName(group.name);
    setSelectedCategories(group.categories);
    setManufacturerMode(group.manufacturerMode || 'all');
    setSelectedManufacturers(group.manufacturers || []);
    setShowCreateForm(true);
  };

  const cancelEdit = () => {
    setEditingGroup(null);
    setGroupName('');
    setSelectedCategories([]);
    setSelectedManufacturers([]);
    setManufacturerMode('all');
    setCategorySearchTerm('');
    setManufacturerSearchTerm('');
    setShowCreateForm(false);
  };

  const getFilteredCategories = () => {
    if (!categorySearchTerm) return availableCategories;
    return availableCategories.filter(cat => 
      cat.toLowerCase().includes(categorySearchTerm.toLowerCase())
    );
  };

  const handleCategoryToggle = (category) => {
    if (selectedCategories.includes(category)) {
      setSelectedCategories(selectedCategories.filter(c => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  };

  const handleSelectAllCategories = () => {
    if (selectedCategories.length === availableCategories.length) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories([...availableCategories]);
    }
  };

  const handleSelectStrategicManufacturers = () => {
    const strategic = manufacturers.filter(m => STRATEGIC_MANUFACTURERS.includes(m));
    setSelectedManufacturers(strategic);
  };

  const handleSelectAllManufacturers = () => {
    if (selectedManufacturers.length === manufacturers.length) {
      setSelectedManufacturers([]);
    } else {
      setSelectedManufacturers([...manufacturers]);
    }
  };

  const getFilteredManufacturers = () => {
    if (!manufacturerSearchTerm) return manufacturers;
    return manufacturers.filter(mfr => 
      mfr.toLowerCase().includes(manufacturerSearchTerm.toLowerCase())
    );
  };

  const calculateGroupData = () => {
    if (!currentYearData || !previousYearData) return [];

    const currentData = Array.isArray(currentYearData) 
      ? currentYearData 
      : Object.values(currentYearData).flat();
    
    const previousData = Array.isArray(previousYearData)
      ? previousYearData
      : Object.values(previousYearData).flat();

    const groupResults = categoryGroups.map(group => {
      // Filtrera data baserat på kategorier och tillverkare
      const filterRows = (data) => {
        return data.filter(row => {
          const categoryMatch = group.categories.includes(row.CatLevel_Id4);
          
          let mfrMatch = true;
          if (group.manufacturerMode === 'specific') {
            // Bara specifika tillverkare
            mfrMatch = group.manufacturers && group.manufacturers.includes(row.MfrName);
          } else if (group.manufacturerMode === 'except') {
            // Alla utom specifika tillverkare
            mfrMatch = !group.manufacturers || !group.manufacturers.includes(row.MfrName);
          }
          // Om 'all' - alla tillverkare inkluderas (mfrMatch = true)
          
          return categoryMatch && mfrMatch;
        });
      };

      const currentRows = filterRows(currentData);
      const previousRows = filterRows(previousData);

      console.log('CategoryComparison - Group:', group.name);
      console.log('Mode:', group.manufacturerMode, 'Manufacturers:', group.manufacturers);
      console.log('Current rows:', currentRows.length);
      console.log('Previous rows:', previousRows.length);
      if (currentRows.length > 0) {
        console.log('Sample current row:', currentRows[0]);
      }

      const currentOmsattning = currentRows.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);
      const currentAntal = currentRows.reduce((sum, row) => sum + (parseFloat(row.Antal) || 0), 0);
      
      const previousOmsattning = previousRows.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);
      const previousAntal = previousRows.reduce((sum, row) => sum + (parseFloat(row.Antal) || 0), 0);

      console.log('Current omsättning:', currentOmsattning);
      console.log('Previous omsättning:', previousOmsattning);

      const omsattningChange = currentOmsattning - previousOmsattning;
      const omsattningChangePercent = previousOmsattning > 0 
        ? ((omsattningChange / previousOmsattning) * 100) 
        : 0;

      const antalChange = currentAntal - previousAntal;
      const antalChangePercent = previousAntal > 0 
        ? ((antalChange / previousAntal) * 100) 
        : 0;

      return {
        name: group.name,
        manufacturerMode: group.manufacturerMode,
        manufacturers: group.manufacturers,
        categories: group.categories,
        currentOmsattning: currentOmsattning / 1000000, // MSEK
        previousOmsattning: previousOmsattning / 1000000,
        currentAntal,
        previousAntal,
        omsattningChange: omsattningChange / 1000000,
        omsattningChangePercent,
        antalChange,
        antalChangePercent
      };
    });

    // Lägg till "Other" - alla kategorier som INTE är valda i någon grupp
    const allSelectedCategories = new Set();
    categoryGroups.forEach(group => {
      group.categories.forEach(cat => allSelectedCategories.add(cat));
    });

    // Filtrera data för "Other" kategorier
    const filterOtherRows = (data) => {
      return data.filter(row => !allSelectedCategories.has(row.CatLevel_Id4));
    };

    const currentOtherRows = filterOtherRows(currentData);
    const previousOtherRows = filterOtherRows(previousData);

    const currentOtherOmsattning = currentOtherRows.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);
    const currentOtherAntal = currentOtherRows.reduce((sum, row) => sum + (parseFloat(row.Antal) || 0), 0);
    
    const previousOtherOmsattning = previousOtherRows.reduce((sum, row) => sum + (parseFloat(row.RadbeloppSEK) || 0), 0);
    const previousOtherAntal = previousOtherRows.reduce((sum, row) => sum + (parseFloat(row.Antal) || 0), 0);

    const otherOmsattningChange = currentOtherOmsattning - previousOtherOmsattning;
    const otherOmsattningChangePercent = previousOtherOmsattning > 0 
      ? ((otherOmsattningChange / previousOtherOmsattning) * 100) 
      : 0;

    const otherAntalChange = currentOtherAntal - previousOtherAntal;
    const otherAntalChangePercent = previousOtherAntal > 0 
      ? ((otherAntalChange / previousOtherAntal) * 100) 
      : 0;

    // Lägg till "Other" i resultatet om det finns data
    if (currentOtherOmsattning > 0 || previousOtherOmsattning > 0) {
      groupResults.push({
        name: 'Other (Övriga kategorier)',
        manufacturerMode: 'all',
        manufacturers: [],
        categories: [],
        currentOmsattning: currentOtherOmsattning / 1000000,
        previousOmsattning: previousOtherOmsattning / 1000000,
        currentAntal: currentOtherAntal,
        previousAntal: previousOtherAntal,
        omsattningChange: otherOmsattningChange / 1000000,
        omsattningChangePercent: otherOmsattningChangePercent,
        antalChange: otherAntalChange,
        antalChangePercent: otherAntalChangePercent,
        isOther: true
      });
    }

    return groupResults;
  };

  const groupData = calculateGroupData();
  const currentYear = selectedYear;
  const previousYear = String(parseInt(selectedYear) - 1);

  return (
    <div className="category-comparison">
      <div className="comparison-header">
        <div className="header-content">
          <div>
            <h2>📊 Kategorijämförelse</h2>
            <p className="subtitle">Jämför flera kategorier tillsammans med anpassade grupperingar</p>
          </div>
          <div className="header-actions">
            {!showCreateForm && (
              <button 
                className="create-group-btn"
                onClick={() => setShowCreateForm(true)}
              >
                ➕ Skapa ny gruppering
              </button>
            )}
            {categoryGroups.length > 0 && (
              <button 
                className={`toggle-groups-btn ${showGroupsList ? 'active' : ''}`}
                onClick={() => setShowGroupsList(!showGroupsList)}
              >
                {showGroupsList ? '🗂️ Dölj grupperingar' : `📋 Visa grupperingar (${categoryGroups.length})`}
              </button>
            )}
          </div>
        </div>
      </div>

      {!showCreateForm && !showGroupsList && (
        <div className="quick-tips">
          <h3>💡 Snabbguide</h3>
          <div className="tips-grid">
            <div className="tip-card">
              <h4>🍎 Mac vs PC</h4>
              <p><strong>Mac:</strong> Notebook + Desktop, Endast Apple</p>
              <p><strong>PC:</strong> Notebook + Desktop, Alla UTOM Apple</p>
            </div>
            <div className="tip-card">
              <h4>📊 Strategiska tillverkare</h4>
              <p>Använd "📌 Strategiska"-knappen för att snabbt välja Apple, HP, Lenovo, Dell, Microsoft, m.fl.</p>
            </div>
            <div className="tip-card">
              <h4>🔍 Sökfunktion</h4>
              <p>Både kategorier och tillverkare har sökfält för snabb filtrering</p>
            </div>
          </div>
        </div>
      )}

      {showGroupsList && (
        <div className="groups-management">
          <div className="management-header">
            <h3>🗂️ Hantera grupperingar</h3>
            <button 
              className="close-groups-btn"
              onClick={() => setShowGroupsList(false)}
            >
              ✕ Stäng
            </button>
          </div>
          
          <div className="groups-table-container">
            <table className="groups-table">
              <thead>
                <tr>
                  <th>Namn</th>
                  <th>Tillverkare</th>
                  <th>Kategorier</th>
                  <th>Åtgärder</th>
                </tr>
              </thead>
              <tbody>
                {categoryGroups.map(group => {
                  const getManufacturerText = () => {
                    if (group.manufacturerMode === 'all' || !group.manufacturerMode) return '🌐 Alla';
                    if (group.manufacturerMode === 'specific') return `✅ ${group.manufacturers.join(', ')}`;
                    if (group.manufacturerMode === 'except') return `🚫 Alla utom ${group.manufacturers.join(', ')}`;
                    return 'Alla';
                  };
                  
                  return (
                    <tr key={group.id}>
                      <td><strong>{group.name}</strong></td>
                      <td className="manufacturer-cell">{getManufacturerText()}</td>
                      <td className="categories-cell">
                        <div className="categories-tags">
                          {group.categories.slice(0, 3).map((cat, i) => (
                            <span key={i} className="category-tag">{cat}</span>
                          ))}
                          {group.categories.length > 3 && (
                            <span className="category-tag more">+{group.categories.length - 3} till</span>
                          )}
                        </div>
                      </td>
                      <td className="actions-cell">
                        <button 
                          className="action-btn edit-btn"
                          onClick={() => {
                            startEditGroup(group);
                            setShowGroupsList(false);
                          }}
                          title="Redigera gruppering"
                        >
                          ✏️ Redigera
                        </button>
                        <button 
                          className="action-btn delete-btn"
                          onClick={() => deleteGroup(group.id)}
                          title="Ta bort gruppering"
                        >
                          🗑️ Ta bort
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            
            {categoryGroups.length === 0 && (
              <div className="empty-groups">
                <p>Inga grupperingar skapade än.</p>
                <button 
                  className="create-first-btn"
                  onClick={() => {
                    setShowGroupsList(false);
                    setShowCreateForm(true);
                  }}
                >
                  ➕ Skapa din första gruppering
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showCreateForm && (
        <div className="group-form">
          <h3>{editingGroup ? '✏️ Redigera gruppering' : '➕ Skapa ny gruppering'}</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label>Gruppnamn:</label>
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="T.ex. 'Mac-datorer', 'Servrar', etc."
              />
            </div>

            <div className="form-group">
              <label>Tillverkare:</label>
              <select 
                value={manufacturerMode}
                onChange={(e) => {
                  setManufacturerMode(e.target.value);
                  if (e.target.value === 'all') {
                    setSelectedManufacturers([]);
                  }
                }}
              >
                <option value="all">🌐 Alla tillverkare</option>
                <option value="specific">✅ Endast valda tillverkare</option>
                <option value="except">🚫 Alla UTOM valda tillverkare (för PC-jämförelse)</option>
              </select>
              <small>
                {manufacturerMode === 'all' && '💡 Alla tillverkare inkluderas'}
                {manufacturerMode === 'specific' && '💡 Endast de tillverkare du väljer nedan inkluderas'}
                {manufacturerMode === 'except' && '💡 Perfekt för att jämföra t.ex. Mac (Apple) mot PC (alla andra)'}
              </small>
            </div>
          </div>

          {manufacturerMode !== 'all' && (
            <div className="manufacturer-filter-section">
              <div className="filter-header">
                <label>
                  {manufacturerMode === 'specific' 
                    ? '🏢 Välj tillverkare att inkludera:' 
                    : '🚫 Välj tillverkare att exkludera:'}
                </label>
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
                    {selectedManufacturers.length === manufacturers.length 
                      ? 'Avmarkera alla' 
                      : 'Markera alla'}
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
                  placeholder="🔍 Sök tillverkare..." 
                  value={manufacturerSearchTerm}
                  onChange={(e) => setManufacturerSearchTerm(e.target.value)}
                  className="manufacturer-search-input"
                />
              </div>

              <div className="manufacturer-chips">
                {getFilteredManufacturers().map(mfr => (
                  <label 
                    key={mfr} 
                    className={`chip ${selectedManufacturers.includes(mfr) ? 'selected' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedManufacturers.includes(mfr)}
                      onChange={() => {
                        if (selectedManufacturers.includes(mfr)) {
                          setSelectedManufacturers(selectedManufacturers.filter(m => m !== mfr));
                        } else {
                          setSelectedManufacturers([...selectedManufacturers, mfr]);
                        }
                      }}
                    />
                    <span>{mfr}</span>
                  </label>
                ))}
                {getFilteredManufacturers().length === 0 && (
                  <div className="no-results">Inga tillverkare matchade sökningen</div>
                )}
              </div>
              {selectedManufacturers.length > 0 && (
                <div className="selected-count">
                  ✓ {selectedManufacturers.length} tillverkare valda
                  {manufacturerMode === 'except' && (
                    <span style={{marginLeft: '10px', color: '#666'}}>
                      ({manufacturers.length - selectedManufacturers.length} kommer inkluderas)
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="category-filter">
            <div className="filter-header">
              <label>Välj kategorier (CatLevel_Id4):</label>
              <div className="filter-buttons">
                <button 
                  className="select-all-btn" 
                  onClick={handleSelectAllCategories}
                >
                  {selectedCategories.length === availableCategories.length 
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
                placeholder="🔍 Sök kategorier..."
                value={categorySearchTerm}
                onChange={(e) => setCategorySearchTerm(e.target.value)}
                className="category-search-input"
              />
            </div>
            <div className="category-chips">
              {getFilteredCategories().map(cat => (
                <label 
                  key={cat} 
                  className={`chip ${selectedCategories.includes(cat) ? 'selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedCategories.includes(cat)}
                    onChange={() => handleCategoryToggle(cat)}
                  />
                  <span>{cat}</span>
                </label>
              ))}
              {getFilteredCategories().length === 0 && (
                <div className="no-results">Inga kategorier matchade sökningen</div>
              )}
            </div>
            {selectedCategories.length > 0 && (
              <div className="selected-count">
                ✓ {selectedCategories.length} kategorier valda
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
            <h3>Stapeldiagram - Omsättning (MSEK)</h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={groupData.filter(g => !g.isOther)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip 
                  formatter={(value) => typeof value === 'number' ? value.toFixed(2) : value}
                />
                <Legend />
                <Bar dataKey="currentOmsattning" name={currentYear} fill="#00a758" />
                <Bar dataKey="previousOmsattning" name={previousYear} fill="#888" />
              </BarChart>
            </ResponsiveContainer>
            <p style={{textAlign: 'center', color: '#666', fontSize: '0.9em', marginTop: '10px', fontStyle: 'italic'}}>
              💡 "Other (Övriga kategorier)" visas endast i tabellen nedan för bättre jämförelse av dina grupperingar
            </p>
          </div>

          <div className="chart-section">
            <h3>Stapeldiagram - Antal</h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={groupData.filter(g => !g.isOther)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="currentAntal" name={currentYear} fill="#00a758" />
                <Bar dataKey="previousAntal" name={previousYear} fill="#888" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="table-section">
            <h3>Tabell - Detaljerad jämförelse</h3>
            <table className="comparison-table">
              <thead>
                <tr>
                  <th rowSpan="2">Grupp</th>
                  <th rowSpan="2">Tillverkare</th>
                  <th colSpan="3">Omsättning (MSEK)</th>
                  <th colSpan="3">Antal</th>
                  <th rowSpan="2">Åtgärder</th>
                </tr>
                <tr>
                  <th>{currentYear}</th>
                  <th>{previousYear}</th>
                  <th>Förändring</th>
                  <th>{currentYear}</th>
                  <th>{previousYear}</th>
                  <th>Förändring</th>
                </tr>
              </thead>
              <tbody>
                {groupData.map((group, index) => {
                  const groupInfo = group.isOther ? null : categoryGroups[index];
                  return (
                    <tr key={group.isOther ? 'other' : groupInfo.id} className={group.isOther ? 'other-row' : ''}>
                      <td><strong>{group.name}</strong></td>
                      <td>
                        {group.isOther && <em>Alla tillverkare</em>}
                        {!group.isOther && group.manufacturerMode === 'all' && 'Alla'}
                        {!group.isOther && group.manufacturerMode === 'specific' && `Endast: ${group.manufacturers.join(', ')}`}
                        {!group.isOther && group.manufacturerMode === 'except' && `Alla utom: ${group.manufacturers.join(', ')}`}
                      </td>
                      <td>{group.currentOmsattning.toFixed(2)}</td>
                      <td>{group.previousOmsattning.toFixed(2)}</td>
                      <td className={group.omsattningChange >= 0 ? 'positive' : 'negative'}>
                        {group.omsattningChange >= 0 ? '↑' : '↓'} {Math.abs(group.omsattningChange).toFixed(2)} 
                        ({group.omsattningChangePercent.toFixed(1)}%)
                      </td>
                      <td>{group.currentAntal.toLocaleString()}</td>
                      <td>{group.previousAntal.toLocaleString()}</td>
                      <td className={group.antalChange >= 0 ? 'positive' : 'negative'}>
                        {group.antalChange >= 0 ? '↑' : '↓'} {Math.abs(group.antalChange).toLocaleString()} 
                        ({group.antalChangePercent.toFixed(1)}%)
                      </td>
                      <td>
                        {!group.isOther && (
                          <>
                            <button 
                              className="edit-btn-small"
                              onClick={() => startEditGroup(groupInfo)}
                              title="Redigera"
                            >
                              ✏️
                            </button>
                            <button 
                              className="delete-btn-small"
                              onClick={() => deleteGroup(groupInfo.id)}
                              title="Ta bort"
                            >
                              🗑️
                            </button>
                          </>
                        )}
                        {group.isOther && <em style={{color: '#999'}}>Auto-genererad</em>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {groupData.length === 0 && !showCreateForm && !showGroupsList && (
        <div className="empty-state">
          <p>Inga grupperingar skapade än. Skapa din första gruppering för att börja jämföra kategorier!</p>
        </div>
      )}
    </div>
  );
};

export default CategoryComparison;
