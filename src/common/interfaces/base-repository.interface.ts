export interface IBaseRepository<T> {
  findOne(id: string): Promise<T | null>;
  findAll(): Promise<T[]>;
  create(data: Partial<T>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
  findByIds(ids: string[]): Promise<T[]>;
}

export interface IReadRepository<T> {
  findOne(id: string): Promise<T | null>;
  findAll(): Promise<T[]>;
  findByIds(ids: string[]): Promise<T[]>;
}

export interface IWriteRepository<T> {
  create(data: Partial<T>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
}

export interface IPaginatedRepository<T> extends IReadRepository<T> {
  findWithPagination(page: number, limit: number): Promise<{
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
} 