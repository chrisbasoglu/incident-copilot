import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import IncidentListPage from './pages/IncidentListPage.tsx';
import CreateIncidentPage from './pages/CreateIncidentPage.tsx';
import IncidentDetailPage from './pages/IncidentDetailPage.tsx';
import './App.css';

export default function App() {
  return (
    <BrowserRouter>
      <nav className="nav-bar">
        <Link to="/" className="nav-brand">Incident Copilot</Link>
        <Link to="/" className="nav-link">Home</Link>
        <Link to="/create" className="nav-link">New Incident</Link>
      </nav>
      <Routes>
        <Route path="/" element={<IncidentListPage />} />
        <Route path="/create" element={<CreateIncidentPage />} />
        <Route path="/incidents/:id" element={<IncidentDetailPage />} />
      </Routes>
    </BrowserRouter>
  );
}
