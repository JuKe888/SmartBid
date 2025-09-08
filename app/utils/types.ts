// types.ts
export type Product = {
  id: string;
  name: string;
  price: number | string;
  cancelledPrice?: string | number; // Make consistent - always string
  description?: string;
  image: string | { uri: string };
  category?: string;
  subcategory?: string;
  badge?: string;
  source?: 'listing' | 'bid';
  // new seller info
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
  sellerContact: string | number;
  sellerProfilePic: string;
};

