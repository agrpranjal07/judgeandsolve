import { FindAllOptions, IBaseRepository, PaginatedResult, PaginatedResultImpl } from './interfaces/IBaseRepository.js';

export abstract class BaseRepository<T, ID = string> implements IBaseRepository<T, ID> {
  protected model: any;

  constructor(model: any) {
    this.model = model;
  }

  async findById(id: ID): Promise<T | null> {
    try {
      const result = await this.model.findByPk(id);
      return result ? result.toJSON() : null;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find entity by id ${id}: ${errorMessage}`);
    }
  }

  async findAll(options?: FindAllOptions<T>): Promise<T[]> {
    try {
      const results = await this.model.findAll(this.mapOptions(options));
      return results.map((result: any) => result.toJSON());
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find all entities: ${errorMessage}`);
    }
  }

  async findAndCountAll(options?: FindAllOptions<T>): Promise<PaginatedResult<T>> {
    try {
      const { rows, count } = await this.model.findAndCountAll(this.mapOptions(options));
      const data = rows.map((row: any) => row.toJSON());
      
      const page = options?.offset ? Math.floor(options.offset / (options.limit || 20)) + 1 : 1;
      const limit = options?.limit || 20;

      return new PaginatedResultImpl(data, count, page, limit);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to find and count entities: ${errorMessage}`);
    }
  }

  async create(data: Partial<T>): Promise<T> {
    try {
      const result = await this.model.create(data);
      return result.toJSON();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to create entity: ${errorMessage}`);
    }
  }

  async update(id: ID, data: Partial<T>): Promise<T> {
    try {
      const [, [updatedResult]] = await this.model.update(data, {
        where: { id },
        returning: true
      });
      
      if (!updatedResult) {
        throw new Error(`Entity with id ${id} not found`);
      }
      
      return updatedResult.toJSON();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to update entity with id ${id}: ${errorMessage}`);
    }
  }

  async delete(id: ID): Promise<void> {
    try {
      const deletedCount = await this.model.destroy({
        where: { id }
      });
      
      if (deletedCount === 0) {
        throw new Error(`Entity with id ${id} not found`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to delete entity with id ${id}: ${errorMessage}`);
    }
  }

  async exists(id: ID): Promise<boolean> {
    try {
      const result = await this.model.findByPk(id, {
        attributes: ['id']
      });
      return !!result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to check if entity exists with id ${id}: ${errorMessage}`);
    }
  }

  protected mapOptions(options?: FindAllOptions<T>): any {
    if (!options) return {};

    return {
      where: options.where,
      limit: options.limit,
      offset: options.offset,
      order: options.order,
      include: options.include
    };
  }
}
