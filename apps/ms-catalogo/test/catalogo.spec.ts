import { CatalogAdminUseCases } from '../src/application/use-cases/catalog-admin.use-cases';
import { CatalogInternalUseCases } from '../src/application/use-cases/catalog-internal.use-cases';
import { CatalogPublicUseCases } from '../src/application/use-cases/catalog-public.use-cases';
import {
  AddonEntity,
  BusinessScheduleEntity,
  BusinessSettingsEntity,
  CategoryEntity,
  PresentationEntity,
  ProductEntity,
} from '../src/domain/entities/catalog.entities';
import {
  AddonRepositoryPort,
  CreateAddonData,
  UpdateAddonData,
} from '../src/domain/ports/addon.repository.port';
import {
  BusinessRepositoryPort,
  UpdateBusinessSettingsData,
} from '../src/domain/ports/business.repository.port';
import {
  CategoryRepositoryPort,
  CreateCategoryData,
  UpdateCategoryData,
} from '../src/domain/ports/category.repository.port';
import {
  CreateProductData,
  ProductRepositoryPort,
  PublicProductsFilter,
  UpdateProductData,
} from '../src/domain/ports/product.repository.port';
import { normalizeTextForSearch } from '../src/domain/services/catalog-domain.service';

class InMemoryCategoriesRepo implements CategoryRepositoryPort {
  public categories: CategoryEntity[] = [
    { id: 'cat-pizzas', nombre: 'Pizzas', slug: 'pizzas', orden: 1, activo: true },
    { id: 'cat-bebidas', nombre: 'Bebidas', slug: 'bebidas', orden: 4, activo: true },
  ];

  constructor(private readonly getProducts: () => ProductEntity[]) {}

  async findActive() {
    return this.categories.filter((c) => c.activo);
  }
  async findAll() {
    return this.categories;
  }
  async findById(id: string) {
    return this.categories.find((c) => c.id === id) ?? null;
  }
  async findBySlug(slug: string) {
    return this.categories.find((c) => c.slug === slug) ?? null;
  }
  async countAvailableProducts(categoryId: string) {
    return this.getProducts().filter(
      (p) => p.categoryId === categoryId && p.disponible && !p.eliminado,
    ).length;
  }
  async create(data: CreateCategoryData) {
    const cat = { id: `cat-${this.categories.length + 1}`, ...data, activo: true };
    this.categories.push(cat);
    return cat;
  }
  async update(id: string, data: UpdateCategoryData) {
    const idx = this.categories.findIndex((c) => c.id === id);
    this.categories[idx] = { ...this.categories[idx], ...data };
    return this.categories[idx];
  }
}

class InMemoryProductsRepo implements ProductRepositoryPort {
  public products: ProductEntity[] = [
    {
      id: 'prod-1',
      categoryId: 'cat-pizzas',
      nombre: 'La Julita',
      slug: 'la-julita',
      descripcion: 'Pasta de tomate, queso mozzarella, cabanossi, pepperoni y aceituna.',
      imagenUrl: null,
      destacado: true,
      disponible: true,
      eliminado: false,
      presentations: [
        {
          id: 'pres-1',
          productId: 'prod-1',
          nombre: 'Familiar (40cm)',
          precio: 44,
          orden: 3,
          disponible: true,
        },
        {
          id: 'pres-2',
          productId: 'prod-1',
          nombre: 'Chica (20cm)',
          precio: 20,
          orden: 1,
          disponible: false,
        },
      ],
    },
    {
      id: 'prod-2',
      categoryId: 'cat-bebidas',
      nombre: 'Maracuyá',
      slug: 'maracuya',
      descripcion: 'Refresco natural de maracuyá (1L).',
      imagenUrl: null,
      destacado: false,
      disponible: true,
      eliminado: false,
      presentations: [
        {
          id: 'pres-beb-1',
          productId: 'prod-2',
          nombre: 'Única',
          precio: 10,
          orden: 1,
          disponible: true,
        },
      ],
    },
  ];

  async findPublic(filter: PublicProductsFilter) {
    return this.products.filter((p) => {
      if (!p.disponible || p.eliminado) return false;
      if (!filter.search) return true;
      const q = normalizeTextForSearch(filter.search);
      return (
        normalizeTextForSearch(p.nombre).includes(q) ||
        normalizeTextForSearch(p.descripcion ?? '').includes(q)
      );
    });
  }
  async findManageAll() {
    return this.products.filter((p) => !p.eliminado);
  }
  async findById(id: string) {
    return this.products.find((p) => p.id === id) ?? null;
  }
  async findBySlug(slug: string) {
    return this.products.find((p) => p.slug === slug) ?? null;
  }
  async create(data: CreateProductData) {
    const id = `prod-${this.products.length + 1}`;
    const prod: ProductEntity = {
      id,
      categoryId: data.categoryId,
      nombre: data.nombre,
      slug: data.slug,
      descripcion: data.descripcion ?? null,
      imagenUrl: data.imagenUrl ?? null,
      destacado: data.destacado ?? false,
      disponible: true,
      eliminado: false,
      presentations: data.presentations.map((p, idx) => ({
        id: `pres-new-${idx}`,
        productId: id,
        ...p,
        disponible: true,
      })),
    };
    this.products.push(prod);
    return prod;
  }
  async update(id: string, data: UpdateProductData) {
    const idx = this.products.findIndex((p) => p.id === id);
    this.products[idx] = {
      ...this.products[idx],
      ...(data.nombre ? { nombre: data.nombre } : {}),
    };
    return this.products[idx];
  }
  async updateAvailability(id: string, disponible: boolean) {
    const idx = this.products.findIndex((p) => p.id === id);
    this.products[idx] = { ...this.products[idx], disponible };
    return this.products[idx];
  }
  async softDelete(id: string) {
    const idx = this.products.findIndex((p) => p.id === id);
    this.products[idx] = { ...this.products[idx], eliminado: true, disponible: false };
  }
  async findPresentationWithProduct(
    presentationId: string,
  ): Promise<{ presentation: PresentationEntity; product: ProductEntity } | null> {
    for (const product of this.products) {
      const presentation = product.presentations.find((p) => p.id === presentationId);
      if (presentation) return { presentation, product };
    }
    return null;
  }
  async updatePresentationAvailability(presentationId: string, disponible: boolean) {
    for (const product of this.products) {
      const p = product.presentations.find((x) => x.id === presentationId);
      if (p) {
        p.disponible = disponible;
        return p;
      }
    }
    throw new Error('Not found');
  }
}

class InMemoryAddonsRepo implements AddonRepositoryPort {
  public addons: AddonEntity[] = [
    {
      id: 'add-1',
      nombre: 'Extra Queso Mozzarella',
      precio: 5,
      disponible: true,
      categoryIds: ['cat-pizzas'],
    },
  ];

  async findAll() {
    return this.addons;
  }
  async findById(id: string) {
    return this.addons.find((a) => a.id === id) ?? null;
  }
  async findByIds(ids: string[]) {
    return this.addons.filter((a) => ids.includes(a.id));
  }
  async findByCategory(categoryId: string) {
    return this.addons.filter((a) => a.categoryIds.includes(categoryId));
  }
  async create(data: CreateAddonData) {
    const addon = { id: `add-${this.addons.length + 1}`, ...data, disponible: true };
    this.addons.push(addon);
    return addon;
  }
  async update(id: string, data: UpdateAddonData) {
    const idx = this.addons.findIndex((a) => a.id === id);
    this.addons[idx] = { ...this.addons[idx], ...data };
    return this.addons[idx];
  }
  async updateAvailability(id: string, disponible: boolean) {
    return this.update(id, { disponible });
  }
}

class InMemoryBusinessRepo implements BusinessRepositoryPort {
  async getSettings(): Promise<BusinessSettingsEntity | null> {
    return {
      id: 'default',
      nombreComercial: 'Pizzería La Julita',
      direccion: 'Calle Artemio Molina 110, Chincha Alta',
      telefono: '+51 950 167 906',
      whatsappNumero: '+51950167906',
      correo: 'pizzeriadelgado@gmail.com',
      yapeNumero: '950 167 906',
      yapeTitular: 'Pizzería La Julita — Delgado',
      yapeQrUrl: 'assets/yape-qr-julita.png',
      deliveryFee: 5,
      tiempoEstimadoMin: 35,
    };
  }
  async getSchedules(): Promise<BusinessScheduleEntity[]> {
    return [
      { diaSemana: 0, abierto: true, horaInicio: '17:00', horaFin: '23:30' },
      { diaSemana: 1, abierto: true, horaInicio: '17:00', horaFin: '23:30' },
      { diaSemana: 2, abierto: true, horaInicio: '17:00', horaFin: '23:30' },
      { diaSemana: 3, abierto: true, horaInicio: '17:00', horaFin: '23:30' },
      { diaSemana: 4, abierto: true, horaInicio: '17:00', horaFin: '23:30' },
      { diaSemana: 5, abierto: true, horaInicio: '17:00', horaFin: '23:30' },
      { diaSemana: 6, abierto: true, horaInicio: '17:00', horaFin: '23:30' },
    ];
  }
  async updateSettings(data: UpdateBusinessSettingsData): Promise<BusinessSettingsEntity> {
    return { ...(await this.getSettings())!, ...data };
  }
  async upsertSchedules(schedules: BusinessScheduleEntity[]) {
    return schedules;
  }
}

describe('ms-catalogo UseCases', () => {
  let productsRepo: InMemoryProductsRepo;
  let categoriesRepo: InMemoryCategoriesRepo;
  let addonsRepo: InMemoryAddonsRepo;
  let businessRepo: InMemoryBusinessRepo;
  let internalUseCases: CatalogInternalUseCases;
  let adminUseCases: CatalogAdminUseCases;
  let publicUseCases: CatalogPublicUseCases;

  beforeEach(() => {
    productsRepo = new InMemoryProductsRepo();
    categoriesRepo = new InMemoryCategoriesRepo(() => productsRepo.products);
    addonsRepo = new InMemoryAddonsRepo();
    businessRepo = new InMemoryBusinessRepo();
    internalUseCases = new CatalogInternalUseCases(productsRepo, addonsRepo, businessRepo);
    adminUseCases = new CatalogAdminUseCases(
      categoriesRepo,
      productsRepo,
      addonsRepo,
      businessRepo,
    );
    publicUseCases = new CatalogPublicUseCases(
      categoriesRepo,
      productsRepo,
      addonsRepo,
      businessRepo,
    );
  });

  it('recalculates authoritative item subtotal including addons', async () => {
    const res = await internalUseCases.validateItems([
      { presentationId: 'pres-1', cantidad: 2, addonIds: ['add-1'] },
    ]);

    expect(res.subtotal).toBe(98);
    expect(res.deliveryFee).toBe(5);
    expect(res.items[0].precioUnitario).toBe(44);
  });

  it('rejects unavailable presentation', async () => {
    await expect(
      internalUseCases.validateItems([{ presentationId: 'pres-2', cantidad: 1 }]),
    ).rejects.toMatchObject({ kind: 'CONFLICT' });
  });

  it('rejects incompatible addon for product category', async () => {
    await expect(
      internalUseCases.validateItems([
        { presentationId: 'pres-beb-1', cantidad: 1, addonIds: ['add-1'] },
      ]),
    ).rejects.toMatchObject({ kind: 'BAD_REQUEST' });
  });

  it('blocks deactivating a category with available products', async () => {
    await expect(
      adminUseCases.updateCategory('cat-pizzas', { activo: false }),
    ).rejects.toMatchObject({ kind: 'CONFLICT' });
  });

  it('finds products ignoring accents and computes precioDesde', async () => {
    const list = await publicUseCases.listProducts({ search: 'maracuya' });
    expect(list).toHaveLength(1);
    expect(list[0].nombre).toBe('Maracuyá');
    expect(list[0].precioDesde).toBe(10);
  });
});
