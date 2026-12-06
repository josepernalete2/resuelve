import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import RequireAuth from './components/RequireAuth';
import { AuthProvider } from './context/AuthContext';
import { HogarProvider } from './context/HogarContext';
import { ThemeProvider } from './context/ThemeContext';
import ComprasPage from './pages/ComprasPage';
import ConfiguracionPage from './pages/ConfiguracionPage';
import DashboardPage from './pages/DashboardPage';
import DespensaPage from './pages/DespensaPage';
import GastosPage from './pages/GastosPage';
import LoginPage from './pages/LoginPage';
import RecetasPage from './pages/RecetasPage';
import UnirseFamiliaPage from './pages/UnirseFamiliaPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <HogarProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/unirse/:codigo" element={<UnirseFamiliaPage />} />
              <Route
                element={
                  <RequireAuth>
                    <Layout />
                  </RequireAuth>
                }
              >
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
      </AuthProvider>
    </ThemeProvider>
  );
}
