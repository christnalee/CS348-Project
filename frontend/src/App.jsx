import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [vacations, setVacations] = useState([]);
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [duration, setDuration] = useState('');
  const [flightId, setFlightId] = useState('');
  const [reservationId, setReservationId] = useState('');
  const [editingId, setEditingId] = useState(null);

  const [availableFlights, setAvailableFlights] = useState([]);
  const [filterLocation, setFilterLocation] = useState('');
  const [filterFlightId, setFilterFlightId] = useState('');
  const [reportData, setReportData] = useState([]);
  const [reportStats, setReportStats] = useState({ total_vacations: 0, average_duration: 0 });

  useEffect(() => {
    fetchVacations();
    fetchFilterOptions();
    fetchReport();
  }, []);

  const fetchVacations = async () => {
    try {
      const response = await fetch('http://localhost:5001/api/vacations');
      const data = await response.json();
      setVacations(data);
    } catch (error) {
      console.error('Error fetching vacations:', error);
    }
  };

  const fetchFilterOptions = async () => {
    try {
      const response = await fetch('http://localhost:5001/api/filter-options');
      const data = await response.json();
      setAvailableFlights(data.flights);
    } catch (error) {
      console.error('Error fetching filter options:', error);
    }
  };

  const fetchReport = async () => {
    try {
      const params = new URLSearchParams();
      if (filterLocation) params.append('location', filterLocation);
      if (filterFlightId) params.append('flight_id', filterFlightId);

      const response = await fetch(`http://localhost:5001/api/reports/vacations?${params.toString()}`);
      const data = await response.json();
      setReportData(data.vacations);
      setReportStats({
        total_vacations: data.total_vacations,
        average_duration: data.average_duration
      });
    } catch (error) {
      console.error('Error fetching report:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { 
      location, 
      start_date: startDate, 
      end_date: endDate,
      duration: parseInt(duration),
      flight_id: flightId ? parseInt(flightId) : null,
      reservation_id: reservationId ? parseInt(reservationId) : null
    };

    if (editingId) {
      await fetch(`http://localhost:5001/api/vacations/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setEditingId(null);
    } else {
      await fetch('http://localhost:5001/api/vacations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }

    setLocation('');
    setStartDate('');
    setEndDate('');
    setDuration('');
    setFlightId('');
    setReservationId('');
    fetchVacations();
    fetchReport();
  };

  const handleEdit = (vacation) => {
    setEditingId(vacation.vacation_id);
    setLocation(vacation.location);
    setStartDate(vacation.start_date);
    setEndDate(vacation.end_date);
    setDuration(vacation.duration);
    setFlightId(vacation.flight_id || '');
  };

  const handleDelete = async (id) => {
    await fetch(`http://localhost:5001/api/vacations/${id}`, { method: 'DELETE' });
    fetchVacations();
    fetchReport();
  };

  return (
    <div style={{ padding: '2rem', fontFamily: 'Arial', maxWidth: '900px', margin: 'auto' }}>
      <h1>Vacation Tracker Dashboard</h1>

      {/* Form */}
      <div style={{ background: '#f8f9fa', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
        <h3>{editingId ? 'Edit Vacation' : 'Add New Vacation'}</h3>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '10px' }}>
            <input
              type="text"
              placeholder="Location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
              style={{ padding: '8px', marginRight: '10px', width: '180px' }}
            />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
              style={{ padding: '8px', marginRight: '10px' }}
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
              style={{ padding: '8px', marginRight: '10px' }}
            />
            <input
              type="number"
              placeholder="Duration (days)"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              required
              style={{ padding: '8px', width: '130px' }}
            />
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label style={{ marginRight: '10px' }}>Select Flight (Optional):</label>
            <select 
              value={flightId} 
              onChange={(e) => setFlightId(e.target.value)}
              style={{ padding: '8px' }}
            >
              <option value="">-- No Flight Assigned --</option>
              {availableFlights.map((f) => (
                <option key={f.flight_id} value={f.flight_id}>
                  Flight {f.flight_id}: {f.route}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" style={{ padding: '8px 16px', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px' }}>
            {editingId ? 'Update Vacation' : 'Add Vacation'}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setLocation(''); setStartDate(''); setEndDate(''); setDuration(''); setFlightId(''); }} style={{ marginLeft: '10px', padding: '8px' }}>
              Cancel
            </button>
          )}
        </form>
      </div>

      {/* Report & Filtering Interface */}
      <div style={{ background: '#e9ecef', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
        <h3>Vacation Filter & Report</h3>
        <div style={{ marginBottom: '15px' }}>
          <input
            type="text"
            placeholder="Filter by location..."
            value={filterLocation}
            onChange={(e) => setFilterLocation(e.target.value)}
            style={{ padding: '8px', marginRight: '10px', width: '200px' }}
          />

          <select 
            value={filterFlightId} 
            onChange={(e) => setFilterFlightId(e.target.value)}
            style={{ padding: '8px', marginRight: '10px' }}
          >
            <option value="">All Flights</option>
            {availableFlights.map((f) => (
              <option key={f.flight_id} value={f.flight_id}>
                {f.route}
              </option>
            ))}
          </select>

          <button onClick={fetchReport} style={{ padding: '8px 16px', background: '#28a745', color: 'white', border: 'none', borderRadius: '4px' }}>
            Generate Report
          </button>
        </div>

        {/* Report Statistics Summary */}
        <div style={{ background: 'white', padding: '12px', borderRadius: '5px', marginBottom: '15px', display: 'flex', gap: '20px' }}>
          <div><strong>Total Vacations:</strong> {reportStats.total_vacations}</div>
          <div><strong>Average Duration:</strong> {reportStats.average_duration} days</div>
        </div>

        {/* Report Table */}
        <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', background: 'white' }}>
          <thead>
            <tr style={{ background: '#dee2e6' }}>
              <th>ID</th>
              <th>Location</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Duration</th>
              <th>Flight ID</th>
            </tr>
          </thead>
          <tbody>
            {reportData.map((v) => (
              <tr key={v.vacation_id}>
                <td>{v.vacation_id}</td>
                <td>{v.location}</td>
                <td>{v.start_date}</td>
                <td>{v.end_date}</td>
                <td>{v.duration} days</td>
                <td>{v.flight_id || 'None'}</td>
              </tr>
            ))}
            {reportData.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center' }}>No matching vacations found for this filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Main Management Table */}
      <h3>All Vacations Management Table</h3>
      <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#eee' }}>
            <th>ID</th>
            <th>Location</th>
            <th>Start Date</th>
            <th>End Date</th>
            <th>Duration</th>
            <th>Flight ID</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {vacations.map((v) => (
            <tr key={v.vacation_id}>
              <td>{v.vacation_id}</td>
              <td>{v.location}</td>
              <td>{v.start_date}</td>
              <td>{v.end_date}</td>
              <td>{v.duration} days</td>
              <td>{v.flight_id || 'None'}</td>
              <td>
                <button onClick={() => handleEdit(v)} style={{ marginRight: '8px', background: '#ffc107', border: 'none', padding: '5px 10px' }}>Edit</button>
                <button onClick={() => handleDelete(v.vacation_id)} style={{ background: '#dc3545', color: 'white', border: 'none', padding: '5px 10px' }}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;