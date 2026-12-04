import 'dotenv/config';
import { PrismaClient } from '.prisma/client-catalogo';

const prisma = new PrismaClient();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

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
    destacado?: boolean;
    precios: [number, number, number];
  }> = [
    {
      nombre: 'Americana',
      descripcion: 'Pasta de tomate, queso mozzarella y jamón.',
      destacado: true,
      precios: [16, 26, 36],
    },
    {
      nombre: 'Hawaiana',
      descripcion: 'Pasta de tomate, queso mozzarella, jamón y piña.',
      destacado: true,
      precios: [18, 28, 38],
    },
    {
      nombre: 'Pepperoni',
      descripcion: 'Pasta de tomate, queso mozzarella y pepperoni.',
      destacado: true,
      precios: [18, 30, 40],
    },
    {
      nombre: 'Tocino',
      descripcion: 'Pasta de tomate, queso mozzarella y tocino.',
      precios: [20, 30, 40],
    },
    {
      nombre: 'Chorizo',
      descripcion: 'Pasta de tomate, queso mozzarella y chorizo.',
      precios: [18, 28, 38],
    },
    {
      nombre: 'Champiñones',
      descripcion: 'Pasta de tomate, queso mozzarella, jamón y champiñones.',
      precios: [20, 30, 40],
    },
    {
      nombre: 'Cabanossi',
      descripcion: 'Pasta de tomate, queso mozzarella y cabanossi.',
      precios: [18, 28, 38],
    },
    {
      nombre: 'Aceituna',
      descripcion: 'Pasta de tomate, queso mozzarella, aceitunas y jamón.',
      precios: [18, 28, 38],
    },
    {
      nombre: 'La Julita',
      descripcion: 'Pasta de tomate, queso mozzarella, cabanossi, pepperoni y aceituna.',
      destacado: true,
      precios: [20, 34, 44],
    },
    {
      nombre: 'Súper Suprema',
      descripcion:
        'Pasta de tomate, queso mozzarella, tocino, chorizo, champiñones, jamón, pimiento y cebolla.',
      destacado: true,
      precios: [22, 36, 46],
    },
    {
      nombre: 'Africana',
      descripcion: 'Pasta de tomate, queso mozzarella, tocino, chorizo y cebolla.',
      precios: [20, 34, 44],
    },
    {
      nombre: 'Continental',
      descripcion: 'Pasta de tomate, queso mozzarella, jamón, pimiento y cebolla.',
      precios: [20, 30, 40],
    },
    {
      nombre: 'Alemana',
      descripcion: 'Pasta de tomate, queso mozzarella, chorizo, cabanossi y cebolla.',
      precios: [20, 32, 42],
    },
    {
      nombre: 'Extravagante',
      descripcion: 'Pasta de tomate, queso mozzarella, jamón, pepperoni, tocino y cebolla.',
      precios: [22, 35, 45],
    },
    {
      nombre: 'Deli Julita',
      descripcion:
        'Pasta de tomate, queso mozzarella, piña, durazno, jamón y tocino.',
      precios: [22, 36, 46],
    },
    {
      nombre: '4 Quesos',
      descripcion:
        'Pasta de tomate, queso mozzarella, queso paria, queso edam y queso gouda.',
      precios: [20, 34, 44],
    },
    {
      nombre: 'Vegetariana',
      descripcion:
        'Pasta de tomate, queso mozzarella, champiñones, cebolla, pimiento y aceituna.',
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
        destacado: Boolean(pizza.destacado),
        disponible: true,
        categoryId: categories['pizzas'],
      },
      create: {
        categoryId: categories['pizzas'],
        nombre: pizza.nombre,
        slug,
        descripcion: pizza.descripcion,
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
    precio: number;
    destacado?: boolean;
  }> = [
    {
      categorySlug: 'pastas',
      nombre: 'Lasaña',
      descripcion: 'Lasaña artesanal horneada con salsa bolognesa y queso mozzarella gratinado.',
      precio: 34,
      destacado: true,
    },
    {
      categorySlug: 'entradas',
      nombre: 'Pan al Ajo',
      descripcion: 'Porción de pan artesanal horneado con mantequilla de ajo y orégano.',
      precio: 6,
    },
    {
      categorySlug: 'entradas',
      nombre: 'Pan al Ajo Especial',
      descripcion: 'Pan artesanal horneado con mantequilla de ajo y queso mozzarella gratinado.',
      precio: 9,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Maracumango',
      descripcion: 'Refrescante bebida frozen de maracuyá y mango (1L).',
      precio: 14,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Chicha Frozen',
      descripcion: 'Chicha morada artesanal en presentación frozen (1L).',
      precio: 14,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Mango Frozen',
      descripcion: 'Bebida frozen natural de mango (1L).',
      precio: 14,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Limonada Frozen',
      descripcion: 'Limonada frozen recién preparada (1L).',
      precio: 14,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Cocona',
      descripcion: 'Refresco natural de cocona (1L).',
      precio: 10,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Durazno',
      descripcion: 'Refresco natural de durazno (1L).',
      precio: 10,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Maracuyá',
      descripcion: 'Refresco natural de maracuyá (1L).',
      precio: 10,
    },
    {
      categorySlug: 'bebidas',
      nombre: 'Limonada',
      descripcion: 'Limonada clásica natural (1L).',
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
        destacado: Boolean(item.destacado),
        disponible: true,
        categoryId: categories[item.categorySlug],
      },
      create: {
        categoryId: categories[item.categorySlug],
        nombre: item.nombre,
        slug,
        descripcion: item.descripcion,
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

  await prisma.businessSettings.upsert({
    where: { id: 'default' },
    update: {
      nombreComercial: 'Pizzería La Julita',
      direccion: 'Calle Artemio Molina 110, Chincha Alta 11701, Perú',
      telefono: '+51 950 167 906',
      whatsappNumero: '+51950167906',
      correo: 'pizzeriadelgado@gmail.com',
      yapeNumero: '950 167 906',
      yapeTitular: 'Pizzería La Julita — Delgado',
      yapeQrUrl: 'assets/yape-qr-julita.png',
      deliveryFee: 5.0,
      tiempoEstimadoMin: 35,
    },
    create: {
      id: 'default',
      nombreComercial: 'Pizzería La Julita',
      direccion: 'Calle Artemio Molina 110, Chincha Alta 11701, Perú',
      telefono: '+51 950 167 906',
      whatsappNumero: '+51950167906',
      correo: 'pizzeriadelgado@gmail.com',
      yapeNumero: '950 167 906',
      yapeTitular: 'Pizzería La Julita — Delgado',
      yapeQrUrl: 'assets/yape-qr-julita.png',
      deliveryFee: 5.0,
      tiempoEstimadoMin: 35,
    },
  });

  for (let dia = 0; dia <= 6; dia++) {
    await prisma.businessSchedule.upsert({
      where: { diaSemana: dia },
      update: { abierto: true, horaInicio: '17:00', horaFin: '23:30' },
      create: { diaSemana: dia, abierto: true, horaInicio: '17:00', horaFin: '23:30' },
    });
  }

  console.log('Seed ms-catalogo completado: 4 categorías, 28 productos, 11 addons.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
