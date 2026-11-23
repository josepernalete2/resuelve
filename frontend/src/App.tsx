import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { HogarProvider } from './context/HogarContext';
import ConfiguracionPage from './pages/ConfiguracionPage';
import DashboardPage from './pages/DashboardPage';
import DespensaPage from './pages/DespensaPage';
import ProximamentePage from './pages/ProximamentePage';

export default function App() {
  return (
    <HogarProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/despensa" element={<DespensaPage />} />
            <Route
              path="/recetas"
              element={<ProximamentePage seccion="recetas" />}
            />
            <Route
              path="/compras"
              element={<ProximamentePage seccion="compras" />}
            />
            <Route
              path="/gastos"
              element={<ProximamentePage seccion="gastos" />}
            />
            <Route path="/configuracion" element={<ConfiguracionPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </HogarProvider>
  );
}
