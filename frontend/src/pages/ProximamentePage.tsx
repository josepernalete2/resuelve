import { BookOpen, ShoppingBasket, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Props {
  seccion: 'recetas' | 'compras' | 'gastos';
}

const INFO = {
  recetas: {
    titulo: 'Recetario mecánico',
    descripcion:
      'Aquí verás todas tus recetas familiares ordenadas por disponibilidad exacta según tu despensa, con botón para cocinar y descontar ingredientes.',
    icon: BookOpen,
  },
  compras: {
    titulo: 'Lista de compras',
    descripcion:
      'Aquí gestionarás tus compras agrupadas por categoría, con presupuesto estimado en USD/Bs y cierre automático hacia el inventario y gastos.',
    icon: ShoppingBasket,
  },
  gastos: {
    titulo: 'Control de gastos',
    descripcion:
      'Aquí consultarás el historial mensual y el desglose de tus gastos en Alimentos, Aseo y Mascotas.',
    icon: Wallet,
  },
};

export default function ProximamentePage({ seccion }: Props) {
  const { titulo, descripcion, icon: Icon } = INFO[seccion];

  return (
    <div className="max-w-xl mx-auto py-8">
      <div className="bg-white rounded-2xl border border-[#E8E2D9] p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EEF3EE] text-[#5C7C5E] flex items-center justify-center">
          <Icon className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-semibold text-[#2F2E2C]">{titulo}</h1>
        <p className="text-sm text-[#6E6A63] leading-relaxed">{descripcion}</p>
        <div className="pt-2">
          <Link
            to="/despensa"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#5C7C5E] hover:bg-[#4A664C] text-white text-sm font-semibold transition-colors"
          >
            Ir a la Despensa
          </Link>
        </div>
      </div>
    </div>
  );
}
