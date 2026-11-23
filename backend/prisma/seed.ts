import {
  CategoriaProducto,
  DificultadReceta,
  EpocaReceta,
  EstadoRapido,
  PrismaClient,
  UnidadMedida,
} from '@prisma/client';

const prisma = new PrismaClient();

function normalizarNombre(nombre: string): string {
  return nombre
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const DEFAULT_HOGAR_ID = '00000000-0000-0000-0000-000000000001';

async function main() {
  console.log('Iniciando seed de Resuelve v1.0 (Venezuela)...');

  // 1. Hogar por defecto
  const hogar = await prisma.hogar.upsert({
    where: { id: DEFAULT_HOGAR_ID },
    update: {},
    create: {
      id: DEFAULT_HOGAR_ID,
      nombre: 'Mi Hogar',
      cantidadPersonasBase: 1,
      activarAseo: true,
      activarMascotas: false,
      monedaPrincipal: 'USD',
      tasaCambioReferencia: 1,
    },
  });

  console.log(`Hogar listo: ${hogar.nombre} (${hogar.id})`);

  // 2. 15 productos básicos en Venezuela
  const productosBase: Array<{
    nombre: string;
    categoria: CategoriaProducto;
    esComestible: boolean;
    cantidadActual: number;
    unidad: UnidadMedida;
    stockMinimo: number;
    estadoRapido: EstadoRapido | null;
    ultimoPrecioUnitario: number;
  }> = [
    // Alimentos (11)
    {
      nombre: 'Harina PAN',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 2,
      unidad: UnidadMedida.KG,
      stockMinimo: 1,
      estadoRapido: null,
      ultimoPrecioUnitario: 1.4,
    },
    {
      nombre: 'Arroz',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 2,
      unidad: UnidadMedida.KG,
      stockMinimo: 1,
      estadoRapido: null,
      ultimoPrecioUnitario: 1.35,
    },
    {
      nombre: 'Pasta',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 1.5,
      unidad: UnidadMedida.KG,
      stockMinimo: 0.5,
      estadoRapido: null,
      ultimoPrecioUnitario: 1.5,
    },
    {
      nombre: 'Carne molida',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 1,
      unidad: UnidadMedida.KG,
      stockMinimo: 0.5,
      estadoRapido: null,
      ultimoPrecioUnitario: 6.5,
    },
    {
      nombre: 'Pollo',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 1.5,
      unidad: UnidadMedida.KG,
      stockMinimo: 0.5,
      estadoRapido: null,
      ultimoPrecioUnitario: 3.8,
    },
    {
      nombre: 'Tomate',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 1,
      unidad: UnidadMedida.KG,
      stockMinimo: 0.5,
      estadoRapido: null,
      ultimoPrecioUnitario: 1.8,
    },
    {
      nombre: 'Cebolla',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 1,
      unidad: UnidadMedida.KG,
      stockMinimo: 0.5,
      estadoRapido: null,
      ultimoPrecioUnitario: 1.5,
    },
    {
      nombre: 'Huevos',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 15,
      unidad: UnidadMedida.UNIDAD,
      stockMinimo: 6,
      estadoRapido: null,
      ultimoPrecioUnitario: 0.2,
    },
    {
      nombre: 'Queso',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 0.5,
      unidad: UnidadMedida.KG,
      stockMinimo: 0.25,
      estadoRapido: null,
      ultimoPrecioUnitario: 5.5,
    },
    {
      nombre: 'Aceite',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 1,
      unidad: UnidadMedida.L,
      stockMinimo: 0.5,
      estadoRapido: null,
      ultimoPrecioUnitario: 2.8,
    },
    {
      nombre: 'Sal',
      categoria: CategoriaProducto.ALIMENTOS,
      esComestible: true,
      cantidadActual: 1,
      unidad: UnidadMedida.KG,
      stockMinimo: 0.25,
      estadoRapido: null,
      ultimoPrecioUnitario: 0.8,
    },
    // Aseo y Limpieza (3)
    {
      nombre: 'Papel toilette',
      categoria: CategoriaProducto.ASEO_LIMPIEZA,
      esComestible: false,
      cantidadActual: 1,
      unidad: UnidadMedida.PAQUETE,
      stockMinimo: 1,
      estadoRapido: EstadoRapido.MEDIO,
      ultimoPrecioUnitario: 2.5,
    },
    {
      nombre: 'Jabón de baño',
      categoria: CategoriaProducto.ASEO_LIMPIEZA,
      esComestible: false,
      cantidadActual: 3,
      unidad: UnidadMedida.UNIDAD,
      stockMinimo: 1,
      estadoRapido: EstadoRapido.LLENO,
      ultimoPrecioUnitario: 1.0,
    },
    {
      nombre: 'Detergente',
      categoria: CategoriaProducto.ASEO_LIMPIEZA,
      esComestible: false,
      cantidadActual: 1,
      unidad: UnidadMedida.KG,
      stockMinimo: 0.5,
      estadoRapido: EstadoRapido.MEDIO,
      ultimoPrecioUnitario: 3.2,
    },
    // Mascotas (1)
    {
      nombre: 'Perrarina',
      categoria: CategoriaProducto.MASCOTAS,
      esComestible: false,
      cantidadActual: 2,
      unidad: UnidadMedida.KG,
      stockMinimo: 1,
      estadoRapido: EstadoRapido.BAJO,
      ultimoPrecioUnitario: 2.6,
    },
  ];

  const mapaProductos = new Map<string, { id: string; nombre: string }>();

  for (const prod of productosBase) {
    const registro = await prisma.producto.upsert({
      where: {
        hogarId_nombre: {
          hogarId: hogar.id,
          nombre: prod.nombre,
        },
      },
      update: {
        categoria: prod.categoria,
        esComestible: prod.esComestible,
        unidad: prod.unidad,
        stockMinimo: prod.stockMinimo,
        estadoRapido: prod.estadoRapido,
        ultimoPrecioUnitario: prod.ultimoPrecioUnitario,
      },
      create: {
        hogarId: hogar.id,
        ...prod,
      },
    });
    mapaProductos.set(prod.nombre, { id: registro.id, nombre: registro.nombre });
  }

  console.log(`Productos cargados: ${mapaProductos.size}`);

  // Helper determinista para vincular exactamente cada ingrediente a su producto comestible
  function ing(
    nombreProducto: string,
    cantidadRequerida: number,
    unidad: UnidadMedida,
  ) {
    const prod = mapaProductos.get(nombreProducto);
    if (!prod) {
      throw new Error(`Producto no encontrado en el seed: ${nombreProducto}`);
    }
    return {
      productoId: prod.id,
      nombreIngrediente: normalizarNombre(prod.nombre),
      cantidadRequerida,
      unidad,
    };
  }

  // 3. 5 recetas clásicas reales vinculadas exactamente a los productos comestibles del seed
  const recetasBase: Array<{
    id: string;
    nombre: string;
    descripcion: string;
    dificultad: DificultadReceta;
    epoca: EpocaReceta;
    porcionesBase: number;
    pasos: string[];
    ingredientes: ReturnType<typeof ing>[];
  }> = [
    {
      id: '00000000-0000-0000-0000-000000000101',
      nombre: 'Pasta con carne molida',
      descripcion:
        'Clásico almuerzo venezolano de pasta larga o corta con salsa casera de carne molida, tomate y cebolla, terminada con queso rallado.',
      dificultad: DificultadReceta.INTERMEDIA,
      epoca: EpocaReceta.DIARIO,
      porcionesBase: 4,
      pasos: [
        'Pica finamente la cebolla y los tomates (o licúa los tomates con un poco de agua para hacer salsa).',
        'Calienta el aceite en un caldero y sofríe la cebolla hasta que esté transparente.',
        'Agrega la carne molida, desmenuza con cuchara de madera, añade sal y cocina hasta dorar.',
        'Incorpora el tomate, tapa y cocina a fuego medio durante 15 a 20 minutos hasta espesar la salsa.',
        'Hierve abundante agua con sal, cocina la pasta al dente y escúrrela.',
        'Sirve la pasta caliente bañada con la carne molida y corona con queso rallado.',
      ],
      ingredientes: [
        ing('Pasta', 500, UnidadMedida.G),
        ing('Carne molida', 500, UnidadMedida.G),
        ing('Tomate', 400, UnidadMedida.G),
        ing('Cebolla', 150, UnidadMedida.G),
        ing('Aceite', 30, UnidadMedida.ML),
        ing('Queso', 100, UnidadMedida.G),
        ing('Sal', 10, UnidadMedida.G),
      ],
    },
    {
      id: '00000000-0000-0000-0000-000000000102',
      nombre: 'Arepas con huevo y queso',
      descripcion:
        'Desayuno o cena tradicional venezolana de arepas asadas rellenas con huevo revuelto o frito y queso blanco.',
      dificultad: DificultadReceta.BASICA,
      epoca: EpocaReceta.DIARIO,
      porcionesBase: 2,
      pasos: [
        'Mezcla agua tibia con sal en un bol y agrega poco a poco la Harina PAN amasando hasta lograr una masa suave sin grumos.',
        'Forma las arepas y cocínalas en un budare o sartén ligeramente engrasado con aceite, unos 6 minutos por cada lado hasta que suenen huecas.',
        'En otra sartén con un chorrito de aceite, cocina los huevos al gusto (revueltos o fritos) con una pizca de sal.',
        'Abre las arepas calientes por el borde, rellénalas con el huevo y abundante queso.',
      ],
      ingredientes: [
        ing('Harina PAN', 200, UnidadMedida.G),
        ing('Huevos', 2, UnidadMedida.UNIDAD),
        ing('Queso', 100, UnidadMedida.G),
        ing('Aceite', 15, UnidadMedida.ML),
        ing('Sal', 5, UnidadMedida.G),
      ],
    },
    {
      id: '00000000-0000-0000-0000-000000000103',
      nombre: 'Pollo guisado con arroz',
      descripcion:
        'Pollo tierno cocido lentamente en guiso casero de tomate y cebolla, acompañado de arroz blanco suelto.',
      dificultad: DificultadReceta.INTERMEDIA,
      epoca: EpocaReceta.FAMILIAR,
      porcionesBase: 4,
      pasos: [
        'Sazona las presas de pollo con sal y dóralas en un caldero con aceite caliente.',
        'Agrega la cebolla y el tomate picados en cubos pequeños y sofríe por 5 minutos.',
        'Añade un poco de agua, tapa el caldero y cocina a fuego medio-bajo durante 30 a 35 minutos hasta que el pollo esté tierno y la salsa espese.',
        'Aparte, sofríe el arroz con un toque de aceite, agrega el doble de agua y sal, y cocina tapado a fuego bajo hasta que seque.',
        'Sirve el arroz blanco acompañado del pollo y su salsa.',
      ],
      ingredientes: [
        ing('Pollo', 1, UnidadMedida.KG),
        ing('Arroz', 400, UnidadMedida.G),
        ing('Tomate', 300, UnidadMedida.G),
        ing('Cebolla', 200, UnidadMedida.G),
        ing('Aceite', 30, UnidadMedida.ML),
        ing('Sal', 10, UnidadMedida.G),
      ],
    },
    {
      id: '00000000-0000-0000-0000-000000000104',
      nombre: 'Arepas con perico venezolano',
      descripcion:
        'Arepas recién hechas rellenas con perico criollo de huevos revueltos sofritos con tomate, cebolla y queso.',
      dificultad: DificultadReceta.BASICA,
      epoca: EpocaReceta.DIARIO,
      porcionesBase: 2,
      pasos: [
        'Prepara la masa con Harina PAN, agua y sal; forma las arepas y ásalas en budare o sartén hasta dorar por ambos lados.',
        'Pica finamente el tomate y la cebolla y sofríelos en una sartén con aceite a fuego medio hasta que ablanden.',
        'Bate ligeramente los huevos con sal, agrégalos al sofrito y revuelve constantemente hasta que cuajen jugosos.',
        'Abre las arepas calientes y rellena con el perico y queso rallado.',
      ],
      ingredientes: [
        ing('Harina PAN', 200, UnidadMedida.G),
        ing('Huevos', 4, UnidadMedida.UNIDAD),
        ing('Tomate', 150, UnidadMedida.G),
        ing('Cebolla', 100, UnidadMedida.G),
        ing('Aceite', 20, UnidadMedida.ML),
        ing('Queso', 80, UnidadMedida.G),
        ing('Sal', 5, UnidadMedida.G),
      ],
    },
    {
      id: '00000000-0000-0000-0000-000000000105',
      nombre: 'Arroz con carne molida guisada',
      descripcion:
        'Plato rendidor del día a día: arroz blanco suelto acompañado de carne molida guisada con tomate y cebolla.',
      dificultad: DificultadReceta.BASICA,
      epoca: EpocaReceta.DIARIO,
      porcionesBase: 4,
      pasos: [
        'Lava el arroz y cocínalo con agua, sal y un chorrito de aceite hasta que quede suelto.',
        'En un sartén o caldero, sofríe la cebolla picada en aceite hasta dorar ligeramente.',
        'Agrega la carne molida y la sal, cocinando hasta que pierda el color rosado.',
        'Incorpora el tomate picado, tapa y deja guisar a fuego medio por 15 minutos.',
        'Sirve la carne molida guisada sobre una porción de arroz blanco caliente.',
      ],
      ingredientes: [
        ing('Arroz', 400, UnidadMedida.G),
        ing('Carne molida', 500, UnidadMedida.G),
        ing('Tomate', 250, UnidadMedida.G),
        ing('Cebolla', 150, UnidadMedida.G),
        ing('Aceite', 25, UnidadMedida.ML),
        ing('Sal', 10, UnidadMedida.G),
      ],
    },
  ];

  for (const rec of recetasBase) {
    await prisma.receta.upsert({
      where: { id: rec.id },
      update: {
        nombre: rec.nombre,
        descripcion: rec.descripcion,
        dificultad: rec.dificultad,
        epoca: rec.epoca,
        porcionesBase: rec.porcionesBase,
        pasos: rec.pasos,
        ingredientes: {
          deleteMany: {},
          create: rec.ingredientes,
        },
      },
      create: {
        id: rec.id,
        hogarId: hogar.id,
        nombre: rec.nombre,
        descripcion: rec.descripcion,
        dificultad: rec.dificultad,
        epoca: rec.epoca,
        porcionesBase: rec.porcionesBase,
        pasos: rec.pasos,
        ingredientes: {
          create: rec.ingredientes,
        },
      },
    });
  }

  console.log(`Recetas cargadas: ${recetasBase.length}`);
  console.log('Seed completado exitosamente.');
}

main()
  .catch((error) => {
    console.error('Error ejecutando seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
