export interface IBaseService<T> {
  findOne(id: string): Promise<T>;
  findAll(): Promise<T[]>;
  create(data: Partial<T> | any, ...args: any[]): Promise<T>;
  update(id: string, data: Partial<T> | any, ...args: any[]): Promise<T>;
  delete(id: string, ...args: any[]): Promise<void>;
}

export interface IReadService<T> {
  findOne(id: string): Promise<T>;
  findAll(): Promise<T[]>;
}

export interface IWriteService<T> {
  create(data: Partial<T> | any, ...args: any[]): Promise<T>;
  update(id: string, data: Partial<T> | any, ...args: any[]): Promise<T>;
  delete(id: string, ...args: any[]): Promise<void>;
}

export interface IPaginatedService<T> extends IReadService<T> {
  findWithPagination(page: number, limit: number): Promise<{
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>;
} 