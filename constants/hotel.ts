import { CategoryInfo, Room, RoomStatus } from '@/types/hotel';

export const HOTEL_CONFIG = {
  floors: 5,
  roomsPerFloor: 120,
  totalRooms: 600,
} as const;

export const ROOM_CATEGORIES: CategoryInfo[] = [
  {
    id: 'economy',
    name: 'Economy',
    nameKz: 'Эконом',
    nameRu: 'Эконом',
    description: 'Уютный номер с базовыми удобствами',
    pricePerNight: 15000,
    capacity: 2,
    amenities: ['Wi-Fi', 'ТВ', 'Кондиционер', 'Душ'],
    color: '#3B82F6',
    gradient: ['#3B82F6', '#2563EB'],
  },
  {
    id: 'comfort',
    name: 'Comfort',
    nameKz: 'Комфорт',
    nameRu: 'Комфорт',
    description: 'Комфортабельный номер с дополнительными удобствами',
    pricePerNight: 25000,
    capacity: 3,
    amenities: ['Wi-Fi', 'ТВ', 'Кондиционер', 'Ванна', 'Мини-бар', 'Сейф'],
    color: '#10B981',
    gradient: ['#10B981', '#059669'],
  },
  {
    id: 'business',
    name: 'Business',
    nameKz: 'Бизнес',
    nameRu: 'Бизнес',
    description: 'Премиум номер для деловых людей',
    pricePerNight: 40000,
    capacity: 2,
    amenities: ['Wi-Fi', 'ТВ', 'Кондиционер', 'Ванна', 'Мини-бар', 'Сейф', 'Рабочая зона', 'Кофемашина'],
    color: '#8B5CF6',
    gradient: ['#8B5CF6', '#7C3AED'],
  },
  {
    id: 'luxury',
    name: 'Luxury',
    nameKz: 'Люкс',
    nameRu: 'Люкс',
    description: 'Роскошный номер с панорамным видом',
    pricePerNight: 75000,
    capacity: 4,
    amenities: ['Wi-Fi', 'ТВ', 'Кондиционер', 'Джакузи', 'Мини-бар', 'Сейф', 'Рабочая зона', 'Кофемашина', 'Балкон', 'Гостиная'],
    color: '#F59E0B',
    gradient: ['#F59E0B', '#D97706'],
  },
  {
    id: 'presidential',
    name: 'Presidential',
    nameKz: 'Президентский',
    nameRu: 'Президентский',
    description: 'Эксклюзивный люкс с VIP обслуживанием',
    pricePerNight: 150000,
    capacity: 6,
    amenities: ['Wi-Fi', 'ТВ', 'Кондиционер', 'Джакузи', 'Мини-бар', 'Сейф', 'Рабочая зона', 'Кофемашина', 'Балкон', 'Гостиная', 'Кухня', '2 спальни', 'VIP обслуживание'],
    color: '#EF4444',
    gradient: ['#EF4444', '#DC2626'],
  },
];

export function generateHotelRooms(): Room[] {
  const rooms: Room[] = [];

  for (let floor = 1; floor <= HOTEL_CONFIG.floors; floor++) {
    for (let roomNum = 1; roomNum <= HOTEL_CONFIG.roomsPerFloor; roomNum++) {
      const categoryIndex = Math.floor((roomNum - 1) / (HOTEL_CONFIG.roomsPerFloor / 5));
      const category = ROOM_CATEGORIES[categoryIndex];
      
      const statuses: RoomStatus[] = ['available', 'occupied', 'maintenance'];
      const randomStatus = statuses[Math.floor(Math.random() * 10)] || 'available';
      
      rooms.push({
        id: `room-${floor}-${roomNum}`,
        floor,
        number: floor * 100 + roomNum,
        category: category.id,
        status: randomStatus,
        capacity: category.capacity,
        pricePerNight: category.pricePerNight,
      });
    }
  }

  return rooms;
}
