import { CatalogAdminUseCases } from '../src/application/use-cases/catalog-admin.use-cases';
import { CatalogInternalUseCases } from '../src/application/use-cases/catalog-internal.use-cases';
import {
  AddonEntity,
  BusinessScheduleEntity,
  BusinessSettingsEntity,
  CategoryEntity,
  PresentationEntity,
  ProductEntity,
} from '../src/domain/entities/catalog.entities';
import {
  CatalogRepositoryPort,
  CreateCategoryInput,
  CreateProductInput,
  PublicMenuFilter,
  UpdateProductInput,
} from '../src/domain/ports/catalog.ports';

class InMemoryCatalogRepo implements CatalogRepositoryPort {
  public categories: CategoryEntity[] = [
    { id: 'cat-1', nombre: 'Pizzas', slug: 'pizzas', orden: 1, activo: true },
  ];
  public products: ProductEntity[] = [
    {
      id: 'prod-1',
      categoryId: 'cat-1',
      nombre: 'La Julita',
      slug: 'la-julita',
      descripcion: 'Pasta de tomate, queso mozzarella, cabanossi, pepperoni y aceituna.',
      imagenUrl: null,
      destacado: true,
      disponible: true,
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
  ];
  public addons: AddonEntity[] = [
    {
      id: 'add-1',
      nombre: 'Extra Queso Mozzarella',
      precio: 5,
      disponible: true,
      categoryIds: ['cat-1'],
    },
  ];

  async findPublicCategories() {
    return this.categories.filter((c) => c.activo);
  }
  async findAllCategories() {
    return this.categories;
  }
  async findCategoryById(id: string) {
    return this.categories.find((c) => c.id === id) ?? null;
  }
  async countActiveProductsByCategory(categoryId: string) {
    return this.products.filter((p) => p.categoryId === categoryId && p.disponible).length;
  }
  async createCategory(input: CreateCategoryInput) {
    const cat = { id: `cat-${this.categories.length + 1}`, ...input, activo: true };
    this.categories.push(cat);
    return cat;
  }
  async updateCategory(id: string, data: { nombre?: string; orden?: number; activo?: boolean }) {
    const idx = this.categories.findIndex((c) => c.id === id);
    this.categories[idx] = { ...this.categories[idx], ...data };
    return this.categories[idx];
  }
  async findPublicProducts(_filter: PublicMenuFilter) {
    return this.products;
  }
  async findAllProducts() {
    return this.products;
  }
  async findProductById(id: string) {
    return this.products.find((p) => p.id === id) ?? null;
  }
  async createProduct(input: CreateProductInput) {
    const prod: ProductEntity = {
      id: `prod-${this.products.length + 1}`,
      categoryId: input.categoryId,
      nombre: input.nombre,
      slug: input.slug,
      descripcion: input.descripcion ?? null,
      imagenUrl: input.imagenUrl ?? null,
      destacado: input.destacado ?? false,
      disponible: true,
      presentations: input.presentations.map((p, idx) => ({
        id: `pres-new-${idx}`,
        productId: `prod-${this.products.length + 1}`,
        ...p,
        disponible: true,
      })),
    };
    this.products.push(prod);
    return prod;
  }
  async updateProduct(id: string, input: UpdateProductInput) {
    const idx = this.products.findIndex((p) => p.id === id);
    this.products[idx] = {
      ...this.products[idx],
      ...(input.nombre ? { nombre: input.nombre } : {}),
    };
    return this.products[idx];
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
  async findAddonsByIds(ids: string[]) {
    return this.addons.filter((a) => ids.includes(a.id));
  }
  async findAllAddons() {
    return this.addons;
  }
  async createAddon(input: { nombre: string; precio: number; categoryIds: string[] }) {
    const addon = { id: `add-${this.addons.length + 1}`, ...input, disponible: true };
    this.addons.push(addon);
    return addon;
  }
  async updateAddon(id: string, data: { nombre?: string; precio?: number; disponible?: boolean }) {
    const idx = this.addons.findIndex((a) => a.id === id);
    this.addons[idx] = { ...this.addons[idx], ...data };
    return this.addons[idx];
  }
  async getBusinessSettings(): Promise<BusinessSettingsEntity | null> {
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
    return [];
  }
  async updateBusinessSettings(): Promise<BusinessSettingsEntity> {
    return (await this.getBusinessSettings())!;
  }
}

describe('ms-catalogo UseCases', () => {
  let repo: InMemoryCatalogRepo;
  let internalUseCases: CatalogInternalUseCases;
  let adminUseCases: CatalogAdminUseCases;

  beforeEach(() => {
    repo = new InMemoryCatalogRepo();
    internalUseCases = new CatalogInternalUseCases(repo);
    adminUseCases = new CatalogAdminUseCases(repo);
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

  it('blocks deactivating a category with active products', async () => {
    await expect(
      adminUseCases.updateCategory('cat-1', { activo: false }),
    ).rejects.toMatchObject({ kind: 'CONFLICT' });
  });
});
