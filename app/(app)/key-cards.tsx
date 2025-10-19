import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { CreditCard, Check, Home, Download } from 'lucide-react-native';
import { useBooking } from '@/contexts/BookingContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ROOM_CATEGORIES } from '@/constants/hotel';

export default function KeyCardsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { selectedRoom, numberOfGuests, guests, resetBooking } = useBooking();
  const [issuedCards, setIssuedCards] = useState(0);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const successAnim = useRef(new Animated.Value(0)).current;
  const cardAnims = useRef(
    Array.from({ length: numberOfGuests }, () => new Animated.Value(0))
  ).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(successAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    cardAnims.forEach((anim, index) => {
      setTimeout(() => {
        Animated.sequence([
          Animated.spring(anim, {
            toValue: 1,
            friction: 8,
            tension: 40,
            useNativeDriver: true,
          }),
          Animated.delay(300),
        ]).start(() => {
          setIssuedCards(prev => prev + 1);
        });
      }, index * 800);
    });
  }, [fadeAnim, successAnim, cardAnims]);

  if (!selectedRoom) {
    router.back();
    return null;
  }

  const category = ROOM_CATEGORIES.find(c => c.id === selectedRoom.category);
  const allCardsIssued = issuedCards === numberOfGuests;

  const handleFinish = () => {
    resetBooking();
    router.push('/');
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.gradient}
      >
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <Animated.View
            style={[
              styles.successIcon,
              {
                opacity: successAnim,
                transform: [
                  {
                    scale: successAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            <LinearGradient
              colors={['#4ade80', '#22c55e']}
              style={styles.successIconGradient}
            >
              <Check size={64} color="#fff" strokeWidth={3} />
            </LinearGradient>
          </Animated.View>

          <Text style={styles.title}>Оплата успешна!</Text>
          <Text style={styles.subtitle}>
            Выдаются ключ-карты для номера {selectedRoom.number}
          </Text>

          <View style={styles.roomInfo}>
            <LinearGradient
              colors={category?.gradient || ['#667eea', '#764ba2']}
              style={styles.roomInfoGradient}
            >
              <View style={styles.roomInfoRow}>
                <Text style={styles.roomInfoLabel}>Номер</Text>
                <Text style={styles.roomInfoValue}>{selectedRoom.number}</Text>
              </View>
              <View style={styles.roomInfoRow}>
                <Text style={styles.roomInfoLabel}>Категория</Text>
                <Text style={styles.roomInfoValue}>{category?.nameRu}</Text>
              </View>
              <View style={styles.roomInfoRow}>
                <Text style={styles.roomInfoLabel}>Этаж</Text>
                <Text style={styles.roomInfoValue}>{selectedRoom.floor}</Text>
              </View>
              <View style={styles.roomInfoRow}>
                <Text style={styles.roomInfoLabel}>Гостей</Text>
                <Text style={styles.roomInfoValue}>{numberOfGuests}</Text>
              </View>
            </LinearGradient>
          </View>

          <View style={styles.cardsContainer}>
            <View style={styles.cardsHeader}>
              <CreditCard size={24} color="#fff" />
              <Text style={styles.cardsTitle}>Ключ-карты</Text>
              <View style={styles.cardCounter}>
                <Text style={styles.cardCounterText}>
                  {issuedCards}/{numberOfGuests}
                </Text>
              </View>
            </View>

            <View style={styles.cardsList}>
              {Array.from({ length: numberOfGuests }, (_, index) => (
                <KeyCard
                  key={index}
                  index={index}
                  guest={guests[index]}
                  roomNumber={selectedRoom.number}
                  category={category}
                  animation={cardAnims[index]}
                  isIssued={issuedCards > index}
                />
              ))}
            </View>
          </View>

          {allCardsIssued && (
            <Animated.View
              style={[
                styles.instructions,
                {
                  opacity: fadeAnim,
                },
              ]}
            >
              <Download size={20} color="#4ade80" />
              <Text style={styles.instructionsText}>
                Пожалуйста, возьмите все карты из лотка снизу
              </Text>
            </Animated.View>
          )}
        </Animated.View>

        <Animated.View
          style={[
            styles.bottomBar,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          {allCardsIssued ? (
            <TouchableOpacity
              style={styles.finishButton}
              onPress={handleFinish}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={['#4ade80', '#22c55e']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.finishButtonGradient}
              >
                <Home size={20} color="#fff" />
                <Text style={styles.finishButtonText}>Завершить</Text>
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <View style={styles.processingContainer}>
              <Animated.View
                style={[
                  styles.processingDot,
                  {
                    opacity: fadeAnim,
                  },
                ]}
              />
              <Text style={styles.processingText}>
                Выдача ключ-карт...
              </Text>
            </View>
          )}
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

interface KeyCardProps {
  index: number;
  guest: any;
  roomNumber: number;
  category: any;
  animation: Animated.Value;
  isIssued: boolean;
}

function KeyCard({ index, guest, roomNumber, category, animation, isIssued }: KeyCardProps) {
  return (
    <Animated.View
      style={[
        styles.keyCard,
        {
          opacity: animation,
          transform: [
            {
              translateY: animation.interpolate({
                inputRange: [0, 1],
                outputRange: [50, 0],
              }),
            },
            {
              scale: animation,
            },
          ],
        },
      ]}
    >
      <LinearGradient
        colors={category?.gradient || ['#667eea', '#764ba2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.keyCardGradient}
      >
        <View style={styles.keyCardHeader}>
          <View>
            <Text style={styles.keyCardLabel}>GRAND HOTEL</Text>
            <Text style={styles.keyCardRoom}>Номер {roomNumber}</Text>
          </View>
          {isIssued && (
            <View style={styles.issuedBadge}>
              <Check size={16} color="#4ade80" />
              <Text style={styles.issuedText}>Выдана</Text>
            </View>
          )}
        </View>

        <View style={styles.keyCardChip}>
          <View style={styles.chipLine} />
          <View style={styles.chipLine} />
          <View style={styles.chipLine} />
        </View>

        <View style={styles.keyCardFooter}>
          <View>
            <Text style={styles.keyCardGuestLabel}>Гость {index + 1}</Text>
            <Text style={styles.keyCardGuestName}>{guest?.fullName || 'Гость'}</Text>
          </View>
          <Text style={styles.keyCardNumber}>#{index + 1}</Text>
        </View>
      </LinearGradient>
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
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },
  successIcon: {
    alignSelf: 'center',
    marginBottom: 32,
  },
  successIconGradient: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#4ade80',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.5,
        shadowRadius: 20,
      },
      android: {
        elevation: 10,
      },
      web: {
        boxShadow: '0 10px 40px rgba(74, 222, 128, 0.5)',
      },
    }),
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold' as const,
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 32,
  },
  roomInfo: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 32,
  },
  roomInfoGradient: {
    padding: 20,
  },
  roomInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  roomInfoLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  roomInfoValue: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  cardsContainer: {
    flex: 1,
  },
  cardsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  cardsTitle: {
    fontSize: 20,
    fontWeight: 'bold' as const,
    color: '#fff',
    flex: 1,
  },
  cardCounter: {
    backgroundColor: 'rgba(74, 222, 128, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  cardCounterText: {
    fontSize: 14,
    fontWeight: 'bold' as const,
    color: '#4ade80',
  },
  cardsList: {
    gap: 16,
  },
  keyCard: {
    borderRadius: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
      },
    }),
  },
  keyCardGradient: {
    padding: 20,
    minHeight: 140,
    justifyContent: 'space-between',
  },
  keyCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  keyCardLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    letterSpacing: 1,
  },
  keyCardRoom: {
    fontSize: 22,
    fontWeight: 'bold' as const,
    color: '#fff',
    marginTop: 4,
  },
  issuedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  issuedText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#4ade80',
  },
  keyCardChip: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 16,
  },
  chipLine: {
    width: 40,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
  },
  keyCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  keyCardGuestLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  keyCardGuestName: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#fff',
    marginTop: 2,
  },
  keyCardNumber: {
    fontSize: 20,
    fontWeight: 'bold' as const,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  instructions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(74, 222, 128, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    gap: 12,
  },
  instructionsText: {
    fontSize: 14,
    color: '#4ade80',
    fontWeight: '600' as const,
  },
  bottomBar: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 20,
  },
  finishButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  finishButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  finishButtonText: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
  processingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  processingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#667eea',
  },
  processingText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
  },
});
