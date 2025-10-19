import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Platform,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Building2, Check } from 'lucide-react-native';
import { useBooking } from '@/contexts/BookingContext';
import { ROOM_CATEGORIES, HOTEL_CONFIG } from '@/constants/hotel';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Room, RoomStatus } from '@/types/hotel';

const { width } = Dimensions.get('window');
const ROOM_SIZE = (width - 80) / 12;

export default function RoomsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { selectedCategory, getRoomsByFloor, setRoom } = useBooking();
  const [selectedFloor, setSelectedFloor] = useState(1);
  const [selectedRoomData, setSelectedRoomData] = useState<Room | null>(null);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const category = ROOM_CATEGORIES.find(c => c.id === selectedCategory);

  if (!category) {
    router.back();
    return null;
  }

  const handleRoomSelect = (room: Room) => {
    if (room.status === 'available') {
      setSelectedRoomData(room);
    }
  };

  const handleConfirm = () => {
    if (selectedRoomData) {
      setRoom(selectedRoomData);
      router.push('/(app)/guest-info' as any);
    }
  };

  const floorRooms = getRoomsByFloor(selectedFloor, selectedCategory || undefined);
  const availableCount = floorRooms.filter(r => r.status === 'available').length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.gradient}
      >
        <Animated.View
          style={[
            styles.header,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>

          <View style={styles.headerContent}>
            <Text style={styles.title}>{category.nameRu}</Text>
            <Text style={styles.subtitle}>Выберите номер на этаже</Text>
          </View>
        </Animated.View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.floorSelector}>
            {Array.from({ length: HOTEL_CONFIG.floors }, (_, i) => i + 1).map(floor => {
              const floorAvailable = getRoomsByFloor(floor, selectedCategory || undefined).filter(
                r => r.status === 'available'
              ).length;
              
              return (
                <TouchableOpacity
                  key={floor}
                  style={[
                    styles.floorButton,
                    selectedFloor === floor && styles.floorButtonActive,
                  ]}
                  onPress={() => setSelectedFloor(floor)}
                >
                  <Building2
                    size={20}
                    color={selectedFloor === floor ? '#fff' : 'rgba(255, 255, 255, 0.5)'}
                  />
                  <Text
                    style={[
                      styles.floorText,
                      selectedFloor === floor && styles.floorTextActive,
                    ]}
                  >
                    {floor} этаж
                  </Text>
                  <Text
                    style={[
                      styles.floorAvailable,
                      selectedFloor === floor && styles.floorAvailableActive,
                    ]}
                  >
                    {floorAvailable} свободно
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.floorPlan}>
            <View style={styles.floorHeader}>
              <Text style={styles.floorTitle}>Этаж {selectedFloor}</Text>
              <Text style={styles.floorStats}>
                {availableCount} из {floorRooms.length} номеров доступно
              </Text>
            </View>

            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#4ade80' }]} />
                <Text style={styles.legendText}>Свободно</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
                <Text style={styles.legendText}>Занято</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
                <Text style={styles.legendText}>Обслуживание</Text>
              </View>
            </View>

            <View style={styles.roomsGrid}>
              {floorRooms.map((room, index) => (
                <RoomCell
                  key={room.id}
                  room={room}
                  isSelected={selectedRoomData?.id === room.id}
                  onPress={() => handleRoomSelect(room)}
                  delay={index * 10}
                />
              ))}
            </View>
          </View>
        </ScrollView>

        {selectedRoomData && (
          <Animated.View
            style={[
              styles.bottomBar,
              { paddingBottom: insets.bottom + 20, opacity: fadeAnim },
            ]}
          >
            <LinearGradient
              colors={['rgba(26, 26, 46, 0.95)', 'rgba(22, 33, 62, 0.95)']}
              style={styles.bottomBarGradient}
            >
              <View style={styles.selectedRoomInfo}>
                <View>
                  <Text style={styles.selectedRoomNumber}>
                    Номер {selectedRoomData.number}
                  </Text>
                  <Text style={styles.selectedRoomDetails}>
                    {category.nameRu} • Этаж {selectedRoomData.floor}
                  </Text>
                </View>
                <Text style={styles.selectedRoomPrice}>
                  {selectedRoomData.pricePerNight.toLocaleString('ru-KZ')} ₸/ночь
                </Text>
              </View>

              <TouchableOpacity
                style={styles.confirmButton}
                onPress={handleConfirm}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={category.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.confirmButtonGradient}
                >
                  <Check size={20} color="#fff" />
                  <Text style={styles.confirmButtonText}>Выбрать номер</Text>
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>
          </Animated.View>
        )}
      </LinearGradient>
    </View>
  );
}

interface RoomCellProps {
  room: Room;
  isSelected: boolean;
  onPress: () => void;
  delay: number;
}

function RoomCell({ room, isSelected, onPress, delay }: RoomCellProps) {
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    setTimeout(() => {
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }).start();
    }, delay);
  }, [delay, scaleAnim]);

  const getStatusColor = (status: RoomStatus) => {
    switch (status) {
      case 'available':
        return '#4ade80';
      case 'occupied':
        return '#ef4444';
      case 'maintenance':
        return '#f59e0b';
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[
          styles.roomCell,
          { backgroundColor: getStatusColor(room.status) },
          isSelected && styles.roomCellSelected,
          room.status !== 'available' && styles.roomCellDisabled,
        ]}
        onPress={onPress}
        disabled={room.status !== 'available'}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.roomNumber,
            room.status !== 'available' && styles.roomNumberDisabled,
          ]}
        >
          {room.number}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 4,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
  },
  floorSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  floorButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  floorButtonActive: {
    backgroundColor: 'rgba(102, 126, 234, 0.3)',
    borderColor: '#667eea',
  },
  floorText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    marginTop: 4,
    fontWeight: '600' as const,
  },
  floorTextActive: {
    color: '#fff',
  },
  floorAvailable: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.4)',
    marginTop: 2,
  },
  floorAvailableActive: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  floorPlan: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  floorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  floorTitle: {
    fontSize: 20,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  floorStats: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  legend: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  roomsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  roomCell: {
    width: ROOM_SIZE,
    height: ROOM_SIZE,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
      web: {
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.2)',
      },
    }),
  },
  roomCellSelected: {
    borderWidth: 3,
    borderColor: '#fff',
  },
  roomCellDisabled: {
    opacity: 0.5,
  },
  roomNumber: {
    fontSize: 9,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  roomNumberDisabled: {
    color: 'rgba(255, 255, 255, 0.7)',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 16,
      },
      web: {
        boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.3)',
      },
    }),
  },
  bottomBarGradient: {
    paddingTop: 20,
    paddingHorizontal: 24,
  },
  selectedRoomInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  selectedRoomNumber: {
    fontSize: 18,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  selectedRoomDetails: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 2,
  },
  selectedRoomPrice: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  confirmButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  confirmButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
});
