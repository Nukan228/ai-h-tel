import createContextHook from '@nkzw/create-context-hook';
import { useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Room, Guest, Booking, RoomCategory } from '@/types/hotel';
import { generateHotelRooms } from '@/constants/hotel';

interface BookingState {
  rooms: Room[];
  selectedCategory: RoomCategory | null;
  selectedRoom: Room | null;
  guests: Guest[];
  numberOfGuests: number;
  checkInDate: Date;
  checkOutDate: Date;
  bookings: Booking[];
  isLoading: boolean;
}

export const [BookingProvider, useBooking] = createContextHook(() => {
  const [state, setState] = useState<BookingState>({
    rooms: generateHotelRooms(),
    selectedCategory: null,
    selectedRoom: null,
    guests: [],
    numberOfGuests: 1,
    checkInDate: new Date(),
    checkOutDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
    bookings: [],
    isLoading: true,
  });

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      const stored = await AsyncStorage.getItem('hotel-bookings');
      if (stored) {
        const bookings = JSON.parse(stored);
        setState(prev => ({ ...prev, bookings, isLoading: false }));
        
        const bookedRoomIds = new Set(bookings.map((b: Booking) => b.room.id));
        setState(prev => ({
          ...prev,
          rooms: prev.rooms.map(room => 
            bookedRoomIds.has(room.id) 
              ? { ...room, status: 'occupied' as const }
              : room
          ),
        }));
      } else {
        setState(prev => ({ ...prev, isLoading: false }));
      }
    } catch (error) {
      console.error('Failed to load bookings:', error);
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const saveBookings = async (bookings: Booking[]) => {
    try {
      await AsyncStorage.setItem('hotel-bookings', JSON.stringify(bookings));
    } catch (error) {
      console.error('Failed to save bookings:', error);
    }
  };

  const setCategory = useCallback((category: RoomCategory) => {
    console.log('Selected category:', category);
    setState(prev => ({ ...prev, selectedCategory: category, selectedRoom: null }));
  }, []);

  const setRoom = useCallback((room: Room) => {
    console.log('Selected room:', room);
    setState(prev => ({ ...prev, selectedRoom: room }));
  }, []);

  const setNumberOfGuests = useCallback((count: number) => {
    console.log('Number of guests:', count);
    setState(prev => ({ ...prev, numberOfGuests: count }));
  }, []);

  const addGuest = useCallback((guest: Guest) => {
    console.log('Adding guest:', guest);
    setState(prev => ({ ...prev, guests: [...prev.guests, guest] }));
  }, []);

  const updateGuest = useCallback((index: number, guest: Guest) => {
    console.log('Updating guest at index', index, guest);
    setState(prev => ({
      ...prev,
      guests: prev.guests.map((g, i) => (i === index ? guest : g)),
    }));
  }, []);

  const createBooking = useCallback(async (paymentMethod: 'kaspi' | 'alaqan'): Promise<Booking> => {
    if (!state.selectedRoom) {
      throw new Error('No room selected');
    }

    const nights = Math.ceil(
      (state.checkOutDate.getTime() - state.checkInDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    const totalPrice = state.selectedRoom.pricePerNight * nights;

    const booking: Booking = {
      id: `booking-${Date.now()}`,
      room: state.selectedRoom,
      guests: state.guests,
      checkInDate: state.checkInDate,
      checkOutDate: state.checkOutDate,
      numberOfGuests: state.numberOfGuests,
      totalPrice,
      paymentMethod,
      keyCards: state.numberOfGuests,
    };

    console.log('Creating booking:', booking);

    const updatedBookings = [...state.bookings, booking];
    await saveBookings(updatedBookings);

    setState(prev => ({
      ...prev,
      bookings: updatedBookings,
      rooms: prev.rooms.map(room =>
        room.id === state.selectedRoom?.id
          ? { ...room, status: 'occupied' as const }
          : room
      ),
    }));

    return booking;
  }, [state.selectedRoom, state.guests, state.checkInDate, state.checkOutDate, state.numberOfGuests, state.bookings, state.rooms]);

  const resetBooking = useCallback(() => {
    console.log('Resetting booking');
    setState(prev => ({
      ...prev,
      selectedCategory: null,
      selectedRoom: null,
      guests: [],
      numberOfGuests: 1,
      checkInDate: new Date(),
      checkOutDate: new Date(Date.now() + 24 * 60 * 60 * 1000),
    }));
  }, []);

  const getAvailableRooms = useCallback((category?: RoomCategory) => {
    return state.rooms.filter(
      room => room.status === 'available' && (!category || room.category === category)
    );
  }, [state.rooms]);

  const getRoomsByFloor = useCallback((floor: number, category?: RoomCategory) => {
    return state.rooms.filter(
      room => room.floor === floor && (!category || room.category === category)
    );
  }, [state.rooms]);

  return useMemo(() => ({
    ...state,
    setCategory,
    setRoom,
    setNumberOfGuests,
    addGuest,
    updateGuest,
    createBooking,
    resetBooking,
    getAvailableRooms,
    getRoomsByFloor,
  }), [
    state,
    setCategory,
    setRoom,
    setNumberOfGuests,
    addGuest,
    updateGuest,
    createBooking,
    resetBooking,
    getAvailableRooms,
    getRoomsByFloor,
  ]);
});
