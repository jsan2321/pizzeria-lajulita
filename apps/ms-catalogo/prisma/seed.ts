import 'dotenv/config';
import { ModoAperturaDb, PrismaClient } from '.prisma/client-catalogo';

const prisma = new PrismaClient();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const IMG = {
  julita: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=700&q=80',
  brasilena: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=700&q=80',
  hornito: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=700&q=80',
  amazonica: 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=700&q=80',
  carnivora: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=700&q=80',
  vegetariana: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=700&q=80',
  hawaiana: 'https://images.unsplash.com/photo-1590947132387-155cc02f3212?auto=format&fit=crop&w=700&q=80',
  diabla: 'https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?auto=format&fit=crop&w=700&q=80',
  clasica: 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=700&q=80',
  lasana: 'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=700&q=80',
  panAjo: 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=700&q=80',
  panEspecial: 'https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?auto=format&fit=crop&w=700&q=80',
  chicha: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=700&q=80',
  maracumango: 'https://images.unsplash.com/photo-1621263764928-df1444c5e859?auto=format&fit=crop&w=700&q=80',
  limonada: 'https://images.unsplash.com/photo-1556881286-fc6915169721?auto=format&fit=crop&w=700&q=80',
  frutal: 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=700&q=80',
};

async function main(): Promise<void> {
  const categoriesData = [
    { nombre: 'Pizzas', slug: 'pizzas', orden: 1 },
    { nombre: 'Pastas', slug: 'pastas', orden: 2 },
    { nombre: 'Entradas', slug: 'entradas', orden: 3 },
    { nombre: 'Bebidas', slug: 'bebidas', orden: 4 },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoriesData) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { nombre: cat.nombre, orden: cat.orden, activo: true },
      create: { nombre: cat.nombre, slug: cat.slug, orden: cat.orden, activo: true },
    });
    categories[cat.slug] = saved.id;
  }

  const pizzas: Array<{
    nombre: string;
    descripcion: string;
    imagenUrl: string;
    etiqueta?: string;
    destacado?: boolean;
    precios: [number, number, number];
  }> = [
    {
      nombre: 'Americana',
      descripcion: 'Pasta de tomate, queso mozzarella y jamón.',
      imagenUrl: IMG.clasica,
      etiqueta: 'Clásica',
      destacado: true,
      precios: [16, 26, 36],
    },
    {
      nombre: 'Hawaiana',
      descripcion: 'Pasta de tomate, queso mozzarella, jamón y piña.',
      imagenUrl: IMG.hawaiana,
      destacado: true,
      precios: [18, 28, 38],
    },
    {
      nombre: 'Pepperoni',
      descripcion: 'Pasta de tomate, queso mozzarella y pepperoni.',
      imagenUrl: IMG.diabla,
      destacado: true,
      precios: [18, 30, 40],
    },
    {
      nombre: 'Tocino',
      descripcion: 'Pasta de tomate, queso mozzarella y tocino.',
      imagenUrl: IMG.carnivora,
      precios: [20, 30, 40],
    },
    {
      nombre: 'Chorizo',
      descripcion: 'Pasta de tomate, queso mozzarella y chorizo.',
      imagenUrl: IMG.hornito,
      precios: [18, 28, 38],
    },
    {
      nombre: 'Champiñones',
      descripcion: 'Pasta de tomate, queso mozzarella, jamón y champiñones.',
      imagenUrl: IMG.vegetariana,
      precios: [20, 30, 40],
    },
    {
      nombre: 'Cabanossi',
      descripcion: 'Pasta de tomate, queso mozzarella y cabanossi.',
      imagenUrl: IMG.brasilena,
      precios: [18, 28, 38],
    },
    {
      nombre: 'Aceituna',
      descripcion: 'Pasta de tomate, queso mozzarella, aceitunas y jamón.',
      imagenUrl: IMG.clasica,
      precios: [18, 28, 38],
    },
    {
      nombre: 'La Julita',
      descripcion: 'Pasta de tomate, queso mozzarella, cabanossi, pepperoni y aceituna.',
      imagenUrl: IMG.julita,
      etiqueta: 'Especialidad de la Casa',
      destacado: true,
      precios: [20, 34, 44],
    },
    {
      nombre: 'Súper Suprema',
      descripcion:
        'Pasta de tomate, queso mozzarella, tocino, chorizo, champiñones, jamón, pimiento y cebolla.',
      imagenUrl: IMG.hornito,
      etiqueta: 'Full Ingredientes',
      destacado: true,
      precios: [22, 36, 46],
    },
    {
      nombre: 'Africana',
      descripcion: 'Pasta de tomate, queso mozzarella, tocino, chorizo y cebolla.',
      imagenUrl: IMG.carnivora,
      precios: [20, 34, 44],
    },
    {
      nombre: 'Continental',
      descripcion: 'Pasta de tomate, queso mozzarella, jamón, pimiento y cebolla.',
      imagenUrl: IMG.clasica,
      precios: [20, 30, 40],
    },
    {
      nombre: 'Alemana',
      descripcion: 'Pasta de tomate, queso mozzarella, chorizo, cabanossi y cebolla.',
      imagenUrl: IMG.amazonica,
      precios: [20, 32, 42],
    },
    {
      nombre: 'Extravagante',
      descripcion: 'Pasta de tomate, queso mozzarella, jamón, pepperoni, tocino y cebolla.',
      imagenUrl: IMG.carnivora,
      precios: [22, 35, 45],
    },
    {
      nombre: 'Deli Julita',
      descripcion:
        'Pasta de tomate, queso mozzarella, piña, durazno, jamón y tocino.',
      imagenUrl: IMG.hawaiana,
      precios: [22, 36, 46],
    },
    {
      nombre: '4 Quesos',
      descripcion:
        'Pasta de tomate, queso mozzarella, queso paria, queso edam y queso gouda.',
      imagenUrl: IMG.brasilena,
      precios: [20, 34, 44],
    },
    {
      nombre: 'Vegetariana',
      descripcion:
        'Pasta de tomate, queso mozzarella, champiñones, cebolla, pimiento y aceituna.',
      imagenUrl: IMG.vegetariana,
      precios: [18, 28, 38],
    },
  ];

  for (const pizza of pizzas) {
    const slug = slugify(pizza.nombre);
    const product = await prisma.product.upsert({
      where: { slug },
      update: {
        nombre: pizza.nombre,
        descripcion: pizza.descripcion,
        imagenUrl: pizza.imagenUrl,
        etiqueta: pizza.etiqueta ?? null,
        destacado: Boolean(pizza.destacado),
        disponible: true,
        categoryId: categories['pizzas'],
      },
      create: {
        categoryId: categories['pizzas'],
        nombre: pizza.nombre,
        slug,
        descripcion: pizza.descripcion,
        imagenUrl: pizza.imagenUrl,
        etiqueta: pizza.etiqueta ?? null,
        destacado: Boolean(pizza.destacado),
        disponible: true,
      },
    });

    await prisma.presentation.deleteMany({ where: { productId: product.id } });
    await prisma.presentation.createMany({
      data: [
        { productId: product.id, nombre: 'Chica (20cm)', precio: pizza.precios[0], orden: 1 },
        { productId: product.id, nombre: 'Mediana (30cm)', precio: pizza.precios[1], orden: 2 },
        { productId: product.id, nombre: 'Familiar (40cm)', precio: pizza.precios[2], orden: 3 },
      ],
    });
  }

  const singleItems: Array<{
    categorySlug: string;
    nombre: string;
    descripcion: string;
    imagenUrl: string;
    etiqueta?: string;
    precio: number;
    destacado?: boolean;
  }> = [
    {
      categorySlug: 'pastas',
      nombre: 'Lasaña',
      descripcion: 'Lasaña artesanal horneada con salsa bolognesa y queso mozzarella gratinado.',
      imagenUrl: IMG.lasana,
      etiqueta: 'Gratinada a la Leña',
      precio: 34,
      destacado: true,
    },
    {
      categorySlug: 'entradas',
      nombre: 'Pan al Ajo',
      descripcion: 'Porción de pan artesanal horneado con mantequilla de ajo y orégano.',
      imagenUrl: IMG.panAjo,
      precio: 6,
    },
    {
      categorySlug: 'entradas',
      nombre: 'Pan al Ajo Especial',
      descripcion: 'Pan artesanal horneado con mantequilla de ajo y queso mozzarella gratinado.',
      imagenUrl: IMG.panEspecial,
      precio: 9,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Maracumango',
      descripcion: 'Refrescante bebida frozen de maracuyá y mango (1L).',
      imagenUrl: IMG.maracumango,
      precio: 14,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Chicha Frozen',
      descripcion: 'Chicha morada artesanal en presentación frozen (1L).',
      imagenUrl: IMG.chicha,
      precio: 14,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Mango Frozen',
      descripcion: 'Bebida frozen natural de mango (1L).',
      imagenUrl: IMG.maracumango,
      precio: 14,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Limonada Frozen',
      descripcion: 'Limonada frozen recién preparada (1L).',
      imagenUrl: IMG.limonada,
      precio: 14,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Cocona',
      descripcion: 'Refresco natural de cocona (1L).',
      imagenUrl: IMG.frutal,
      precio: 10,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Durazno',
      descripcion: 'Refresco natural de durazno (1L).',
      imagenUrl: IMG.frutal,
      precio: 10,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Maracuyá',
      descripcion: 'Refresco natural de maracuyá (1L).',
      imagenUrl: IMG.maracumango,
      precio: 10,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Limonada',
      descripcion: 'Limonada clásica natural (1L).',
      imagenUrl: IMG.limonada,
      precio: 10,
    },
  ];

  for (const item of singleItems) {
    const slug = slugify(item.nombre);
    const product = await prisma.product.upsert({
      where: { slug },
      update: {
        nombre: item.nombre,
        descripcion: item.descripcion,
        imagenUrl: item.imagenUrl,
        etiqueta: item.etiqueta ?? null,
        destacado: Boolean(item.destacado),
        disponible: true,
        categoryId: categories[item.categorySlug],
      },
      create: {
        categoryId: categories[item.categorySlug],
        nombre: item.nombre,
        slug,
        descripcion: item.descripcion,
        imagenUrl: item.imagenUrl,
        etiqueta: item.etiqueta ?? null,
        destacado: Boolean(item.destacado),
        disponible: true,
      },
    });

    await prisma.presentation.deleteMany({ where: { productId: product.id } });
    await prisma.presentation.create({
      data: {
        productId: product.id,
        nombre: 'Única',
        precio: item.precio,
        orden: 1,
      },
    });
  }

  const addonsData = [
    { nombre: 'Extra Queso Mozzarella', precio: 5 },
    { nombre: 'Extra Pepperoni', precio: 6 },
    { nombre: 'Extra Tocino', precio: 6 },
    { nombre: 'Extra Jamón', precio: 4 },
    { nombre: 'Extra Champiñones', precio: 5 },
    { nombre: 'Extra Piña', precio: 4 },
    { nombre: 'Extra Aceituna', precio: 4 },
    { nombre: 'Borde de Queso', precio: 8 },
    { nombre: 'Sin Cebolla', precio: 0 },
    { nombre: 'Sin Pimiento', precio: 0 },
    { nombre: 'Orégano y Ají aparte', precio: 0 },
  ];

  await prisma.addonCategory.deleteMany();
  await prisma.addon.deleteMany();

  for (const addonItem of addonsData) {
    const addon = await prisma.addon.create({
      data: {
        nombre: addonItem.nombre,
        precio: addonItem.precio,
        disponible: true,
      },
    });
    await prisma.addonCategory.create({
      data: {
        addonId: addon.id,
        categoryId: categories['pizzas'],
      },
    });
  }

  const redes = {
    instagram: 'https://www.instagram.com/pizzerialajulita/',
    facebook: 'https://www.facebook.com/pizzerialajulita/?locale=es_LA',
    tiktok: 'https://www.tiktok.com/@la.julita.pizzas.chincha',
  };

  await prisma.businessSettings.upsert({
    where: { id: 'default' },
    update: {
      nombreComercial: 'Pizzería La Julita',
      direccion: 'Calle Artemio Molina 110, Chincha Alta 11701, Perú',
      googleMapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Calle+Artemio+Molina+110,+Chincha+Alta+11701,+Peru',
      telefono: '+51 950 167 906',
      whatsappNumero: '+51950167906',
      correo: 'pizzeriadelgado@gmail.com',
      redesSociales: redes,
      yapeNumero: '950 167 906',
      yapeTitular: 'Pizzería La Julita — Delgado',
      yapeQrUrl: '/assets/yape-qr-julita.png',
      deliveryFee: 5.0,
      tiempoEstimadoMin: 35,
      modoApertura: ModoAperturaDb.SEGUN_HORARIO,
    },
    create: {
      id: 'default',
      nombreComercial: 'Pizzería La Julita',
      direccion: 'Calle Artemio Molina 110, Chincha Alta 11701, Perú',
      googleMapsUrl:
        'https://www.google.com/maps/search/?api=1&query=Calle+Artemio+Molina+110,+Chincha+Alta+11701,+Peru',
      telefono: '+51 950 167 906',
      whatsappNumero: '+51950167906',
      correo: 'pizzeriadelgado@gmail.com',
      redesSociales: redes,
      yapeNumero: '950 167 906',
      yapeTitular: 'Pizzería La Julita — Delgado',
      yapeQrUrl: '/assets/yape-qr-julita.png',
      deliveryFee: 5.0,
      tiempoEstimadoMin: 35,
      modoApertura: ModoAperturaDb.SEGUN_HORARIO,
    },
  });

  for (let dia = 0; dia <= 6; dia++) {
    await prisma.businessSchedule.upsert({
      where: { diaSemana: dia },
      update: { abierto: true, horaInicio: '17:00', horaFin: '23:30' },
      create: { diaSemana: dia, abierto: true, horaInicio: '17:00', horaFin: '23:30' },
    });
  }

  console.log('Seed ms-catalogo completado: 4 categorías, 28 productos con fotos, 11 addons.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
