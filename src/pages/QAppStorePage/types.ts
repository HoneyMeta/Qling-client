// QApp Store 类型定义

export interface StoreApp {
  id: string;
  appId: string;
  name: string;
  icon: string;
  description: string;
  tags: string[];
  downloads: number;
  rating: number;
  version: string;
  htmlContent?: string;
  author?: {
    id: string;
    username: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface StoreTag {
  id: string;
  name: () => string;
  icon: string;
}

export interface StorePagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export type SortBy = 'downloads' | 'rating' | 'createdAt' | 'updatedAt';
