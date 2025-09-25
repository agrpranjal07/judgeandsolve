export interface IBaseRepository<T, ID = string> {
  findById(id: ID): Promise<T | null>;
  findAll(options?: FindAllOptions<T>): Promise<T[]>;
  findAndCountAll(options?: FindAllOptions<T>): Promise<PaginatedResult<T>>;
  create(data: Partial<T>): Promise<T>;
  update(id: ID, data: Partial<T>): Promise<T>;
  delete(id: ID): Promise<void>;
  exists(id: ID): Promise<boolean>;
}

export interface FindAllOptions<T> {
  where?: any;
  limit?: number;
  offset?: number;
  order?: Array<[keyof T, 'ASC' | 'DESC']>;
  include?: any[];
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export class PaginatedResultImpl<T> implements PaginatedResult<T> {
  constructor(
    public data: T[],
    public total: number,
    public page: number,
    public limit: number
  ) {}

  get totalPages(): number {
    return Math.ceil(this.total / this.limit);
  }

  get hasNext(): boolean {
    return this.page < this.totalPages;
  }

  get hasPrev(): boolean {
    return this.page > 1;
  }

  getPaginationInfo() {
    return {
      currentPage: this.page,
      totalPages: this.totalPages,
      totalItems: this.total,
      itemsPerPage: this.limit,
      hasNext: this.hasNext,
      hasPrev: this.hasPrev
    };
  }
}
