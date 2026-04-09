export type Category = 'top' | 'bottom' | 'shoes' | 'outerwear' | 'accessory';
export type Style = 'casual' | 'formal' | 'sport' | 'business' | 'party';

export interface ClothingItem {
  id: string;
  userId: string;
  imageUrl: string;
  category: Category;
  color: string;
  style: Style;
  createdAt: string;
}

export interface Outfit {
  id: string;
  userId: string;
  name: string;
  itemIds: string[];
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  createdAt: string;
}
