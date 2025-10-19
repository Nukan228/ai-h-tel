import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, CreditCard, Smartphone, Check, Clock, MapPin } from 'lucide-react-native';
import { useBooking } from '@/contexts/BookingContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ROOM_CATEGORIES } from '@/constants/hotel';

type PaymentMethod = 'kaspi' | 'alaqan';

export default function PaymentScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { selectedRoom, guests, numberOfGuests, createBooking, checkInDate, checkOutDate } = useBooking();
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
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

  if (!selectedRoom) {
    router.back();
    return null;
  }

  const category = ROOM_CATEGORIES.find(c => c.id === selectedRoom.category);
  const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
  const totalPrice = selectedRoom.pricePerNight * nights;

  const handlePayment = async () => {
    if (!selectedPayment) {
      return;
    }

    setIsProcessing(true);

    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      await createBooking(selectedPayment);
      
      router.push('/(app)/key-cards' as any);
    } catch (error) {
      console.error('Payment failed:', error);
    } finally {
      setIsProcessing(false);
    }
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
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>

          <View style={styles.headerContent}>
            <Text style={styles.title}>Оплата</Text>
            <Text style={styles.subtitle}>Выберите способ оплаты</Text>
          </View>
        </Animated.View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 140 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.summaryCard}>
            <LinearGradient
              colors={category?.gradient || ['#667eea', '#764ba2']}
              style={styles.summaryGradient}
            >
              <View style={styles.summaryHeader}>
                <View>
                  <Text style={styles.summaryLabel}>Номер</Text>
                  <Text style={styles.summaryValue}>{selectedRoom.number}</Text>
                </View>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>{category?.nameRu}</Text>
                </View>
              </View>

              <View style={styles.summaryDetails}>
                <View style={styles.detailRow}>
                  <MapPin size={16} color="rgba(255, 255, 255, 0.8)" />
                  <Text style={styles.detailText}>Этаж {selectedRoom.floor}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Clock size={16} color="rgba(255, 255, 255, 0.8)" />
                  <Text style={styles.detailText}>{nights} {nights === 1 ? 'ночь' : 'ночей'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Check size={16} color="rgba(255, 255, 255, 0.8)" />
                  <Text style={styles.detailText}>{numberOfGuests} {numberOfGuests === 1 ? 'гость' : 'гостей'}</Text>
                </View>
              </View>

              <View style={styles.priceBreakdown}>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>
                    {selectedRoom.pricePerNight.toLocaleString('ru-KZ')} ₸ × {nights} {nights === 1 ? 'ночь' : 'ночей'}
                  </Text>
                  <Text style={styles.priceValue}>
                    {totalPrice.toLocaleString('ru-KZ')} ₸
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.priceRow}>
                  <Text style={styles.totalLabel}>Итого к оплате</Text>
                  <Text style={styles.totalValue}>
                    {totalPrice.toLocaleString('ru-KZ')} ₸
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </View>

          <View style={styles.guestsInfo}>
            <Text style={styles.sectionTitle}>Гости ({guests.length})</Text>
            {guests.map((guest, index) => (
              <View key={index} style={styles.guestItem}>
                <View style={styles.guestNumber}>
                  <Text style={styles.guestNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.guestDetails}>
                  <Text style={styles.guestName}>{guest.fullName}</Text>
                  <Text style={styles.guestPhone}>{guest.phoneNumber}</Text>
                </View>
                <Check size={20} color="#4ade80" />
              </View>
            ))}
          </View>

          <View style={styles.paymentMethods}>
            <Text style={styles.sectionTitle}>Способ оплаты</Text>
            
            <PaymentMethodCard
              icon={<CreditCard size={32} color="#FF6B35" />}
              title="Kaspi.kz"
              description="Оплата через Kaspi QR или приложение"
              color="#FF6B35"
              isSelected={selectedPayment === 'kaspi'}
              onPress={() => setSelectedPayment('kaspi')}
            />

            <PaymentMethodCard
              icon={<Smartphone size={32} color="#00A8E8" />}
              title="Alaqan"
              description="Быстрая оплата через Alaqan"
              color="#00A8E8"
              isSelected={selectedPayment === 'alaqan'}
              onPress={() => setSelectedPayment('alaqan')}
            />
          </View>
        </ScrollView>

        {selectedPayment && (
          <Animated.View
            style={[
              styles.bottomBar,
              { paddingBottom: insets.bottom + 20, opacity: fadeAnim },
            ]}
          >
            <TouchableOpacity
              style={styles.payButton}
              onPress={handlePayment}
              activeOpacity={0.9}
              disabled={isProcessing}
            >
              <LinearGradient
                colors={['#4ade80', '#22c55e']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.payButtonGradient}
              >
                {isProcessing ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Check size={20} color="#fff" />
                    <Text style={styles.payButtonText}>
                      Оплатить {totalPrice.toLocaleString('ru-KZ')} ₸
                    </Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        )}
      </LinearGradient>
    </View>
  );
}

interface PaymentMethodCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
  isSelected: boolean;
  onPress: () => void;
}

function PaymentMethodCard({
  icon,
  title,
  description,
  color,
  isSelected,
  onPress,
}: PaymentMethodCardProps) {
  return (
    <TouchableOpacity
      style={[
        styles.paymentCard,
        isSelected && styles.paymentCardSelected,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.paymentIcon, { backgroundColor: `${color}20` }]}>
        <View>{icon}</View>
      </View>
      <View style={styles.paymentInfo}>
        <Text style={styles.paymentTitle}>{title}</Text>
        <Text style={styles.paymentDescription}>{description}</Text>
      </View>
      <View
        style={[
          styles.radioButton,
          isSelected && [styles.radioButtonSelected, { borderColor: color }],
        ]}
      >
        {isSelected && <View style={[styles.radioButtonInner, { backgroundColor: color }]} />}
      </View>
    </TouchableOpacity>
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
  summaryCard: {
    marginBottom: 24,
    borderRadius: 20,
    overflow: 'hidden',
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
  summaryGradient: {
    padding: 24,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  summaryLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  summaryValue: {
    fontSize: 32,
    fontWeight: 'bold' as const,
    color: '#fff',
    marginTop: 4,
  },
  categoryBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#fff',
  },
  summaryDetails: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  priceBreakdown: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 12,
    padding: 16,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginVertical: 12,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  totalValue: {
    fontSize: 24,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  guestsInfo: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold' as const,
    color: '#fff',
    marginBottom: 16,
  },
  guestItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  guestNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(102, 126, 234, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestNumberText: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  guestDetails: {
    flex: 1,
  },
  guestName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
  },
  guestPhone: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 2,
  },
  paymentMethods: {
    marginBottom: 20,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    gap: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  paymentCardSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  paymentIcon: {
    width: 60,
    height: 60,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentInfo: {
    flex: 1,
  },
  paymentTitle: {
    fontSize: 18,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  paymentDescription: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 4,
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioButtonSelected: {
    borderWidth: 2,
  },
  radioButtonInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    paddingTop: 20,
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
  payButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  payButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  payButtonText: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
});
