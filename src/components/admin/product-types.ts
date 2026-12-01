export type Category = { id: string; name: string };

export type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  barcode: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  imageUrl: string | null;
  description: string | null;
  isActive: boolean;
  isFeatured: boolean;
  isOffer: boolean;
  category: { id: string; name: string };
};

export type ProductDraft = {
  name: string;
  barcode: string;
  categoryId: string;
  price: string;
  stock: string;
  compareAtPrice: string;
  description: string;
  imageUrl: string;
  isFeatured: boolean;
  isOffer: boolean;
};

export const emptyProductDraft: ProductDraft = {
  name: "",
  barcode: "",
  categoryId: "",
  price: "",
  stock: "0",
  compareAtPrice: "",
  description: "",
  imageUrl: "",
  isFeatured: false,
  isOffer: false,
};

export function draftFromProduct(product: AdminProduct): ProductDraft {
  return {
    name: product.name,
    barcode: product.barcode ?? "",
    categoryId: product.category.id,
    price: String(product.price / 100),
    stock: String(product.stock),
    compareAtPrice: product.compareAtPrice !== null ? String(product.compareAtPrice / 100) : "",
    description: product.description ?? "",
    imageUrl: product.imageUrl ?? "",
    isFeatured: product.isFeatured,
    isOffer: product.isOffer,
  };
}

export type BarcodeSuggestion = { name: string; brand: string | null };

export type BarcodeLookup =
  | { found: true; product: AdminProduct }
  | { found: false; barcode: string; suggestion: BarcodeSuggestion | null };

export type ImportResult = {
  created: number;
  updated: number;
  skipped: number;
  errors: { line: number; message: string }[];
};
