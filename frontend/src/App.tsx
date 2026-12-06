import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { HogarProvider } from './context/HogarContext';
import ComprasPage from './pages/ComprasPage';
import ConfiguracionPage from './pages/ConfiguracionPage';
import DashboardPage from './pages/DashboardPage';
import DespensaPage from './pages/DespensaPage';
import GastosPage from './pages/GastosPage';
import RecetasPage from './pages/RecetasPage';

export default function App() {
  return (
    <HogarProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/despensa" element={<DespensaPage />} />
            <Route path="/recetas" element={<RecetasPage />} />
            <Route path="/compras" element={<ComprasPage />} />
            <Route path="/gastos" element={<GastosPage />} />
            <Route path="/configuracion" element={<ConfiguracionPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </HogarProvider>
  );
}
