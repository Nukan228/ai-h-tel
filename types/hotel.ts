export type RoomCategory = 'economy' | 'comfort' | 'business' | 'luxury' | 'presidential';

export type RoomStatus = 'available' | 'occupied' | 'maintenance';

export interface Room {
  id: string;
  floor: number;
  number: number;
  category: RoomCategory;
  status: RoomStatus;
  capacity: number;
  pricePerNight: number;
}

export interface Guest {
  fullName: string;
  phoneNumber: string;
  email: string;
  nationalId: string;
  photoUri?: string;
}

export interface Booking {
  id: string;
  room: Room;
  guests: Guest[];
  checkInDate: Date;
  checkOutDate: Date;
  numberOfGuests: number;
  totalPrice: number;
  paymentMethod: 'kaspi' | 'alaqan';
  keyCards: number;
}

export interface CategoryInfo {
  id: RoomCategory;
  name: string;
  nameKz: string;
  nameRu: string;
  description: string;
  pricePerNight: number;
  capacity: number;
  amenities: string[];
  color: string;
  gradient: [string, string];
}
