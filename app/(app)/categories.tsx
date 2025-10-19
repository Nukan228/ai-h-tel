import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Users, Check } from 'lucide-react-native';
import { useBooking } from '@/contexts/BookingContext';
import { ROOM_CATEGORIES } from '@/constants/hotel';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoomCategory } from '@/types/hotel';

export default function CategoriesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { setCategory, getAvailableRooms } = useBooking();
  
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

  const handleCategorySelect = (categoryId: RoomCategory) => {
    console.log('Selected category:', categoryId);
    setCategory(categoryId);
    router.push('/(app)/rooms' as any);
  };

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
          <Text style={styles.title}>Выберите категорию номера</Text>
          <Text style={styles.subtitle}>
            Какой уровень комфорта вы предпочитаете?
          </Text>
        </Animated.View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}
        >
          {ROOM_CATEGORIES.map((category, index) => {
            const available = getAvailableRooms(category.id).length;
            const animDelay = index * 100;
            
            return (
              <CategoryCard
                key={category.id}
                category={category}
                available={available}
                onPress={() => handleCategorySelect(category.id)}
                delay={animDelay}
              />
            );
          })}
        </ScrollView>
      </LinearGradient>
    </View>
  );
}

interface CategoryCardProps {
  category: typeof ROOM_CATEGORIES[0];
  available: number;
  onPress: () => void;
  delay: number;
}

function CategoryCard({ category, available, onPress, delay }: CategoryCardProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    }, delay);
  }, [delay, fadeAnim, scaleAnim]);

  return (
    <Animated.View
      style={[
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.card}
        onPress={onPress}
        activeOpacity={0.9}
        disabled={available === 0}
      >
        <LinearGradient
          colors={category.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardGradient}
        >
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.categoryName}>{category.nameRu}</Text>
              <Text style={styles.categoryEnglish}>{category.name}</Text>
            </View>
            <View style={styles.priceContainer}>
              <Text style={styles.price}>
                {category.pricePerNight.toLocaleString('ru-KZ')} ₸
              </Text>
              <Text style={styles.priceLabel}>за ночь</Text>
            </View>
          </View>

          <Text style={styles.description}>{category.description}</Text>

          <View style={styles.amenitiesContainer}>
            {category.amenities.slice(0, 4).map((amenity, index) => (
              <View key={index} style={styles.amenityItem}>
                <Check size={14} color="#fff" strokeWidth={3} />
                <Text style={styles.amenityText}>{amenity}</Text>
              </View>
            ))}
            {category.amenities.length > 4 && (
              <Text style={styles.moreAmenities}>
                +{category.amenities.length - 4} еще
              </Text>
            )}
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.capacityContainer}>
              <Users size={18} color="#fff" />
              <Text style={styles.capacityText}>
                До {category.capacity} {category.capacity === 1 ? 'человека' : 'человек'}
              </Text>
            </View>

            <View style={styles.availabilityContainer}>
              {available > 0 ? (
                <>
                  <View style={styles.availableDot} />
                  <Text style={styles.availableText}>
                    {available} {available === 1 ? 'номер' : 'номеров'} доступно
                  </Text>
                  <ArrowRight size={20} color="#fff" style={styles.arrow} />
                </>
              ) : (
                <Text style={styles.unavailableText}>Нет доступных номеров</Text>
              )}
            </View>
          </View>
        </LinearGradient>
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
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold' as const,
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    gap: 16,
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
      web: {
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.3)',
      },
    }),
  },
  cardGradient: {
    padding: 24,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  categoryName: {
    fontSize: 26,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  categoryEnglish: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: 22,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  priceLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  description: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 22,
    marginBottom: 16,
  },
  amenitiesContainer: {
    marginBottom: 20,
  },
  amenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  amenityText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  moreAmenities: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.7)',
    fontStyle: 'italic' as const,
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  capacityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  capacityText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  availabilityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  availableDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ade80',
  },
  availableText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600' as const,
  },
  unavailableText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  arrow: {
    marginLeft: 4,
  },
});
