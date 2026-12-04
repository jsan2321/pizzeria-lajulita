import { CatalogRepositoryPort, PublicMenuFilter } from '../../domain/ports/catalog.ports';

export class CatalogPublicUseCases {
  constructor(private readonly repo: CatalogRepositoryPort) {}

  async getPublicMenu(filter: PublicMenuFilter) {
    const [categories, products, addons] = await Promise.all([
      this.repo.findPublicCategories(),
      this.repo.findPublicProducts(filter),
      this.repo.findAllAddons(),
    ]);

    return {
      categories,
      products,
      addons: addons.filter((a) => a.disponible),
    };
  }

  async getBusinessInfo() {
    const [settings, schedules] = await Promise.all([
      this.repo.getBusinessSettings(),
      this.repo.getSchedules(),
    ]);

    return {
      settings,
      schedules,
    };
  }
}
