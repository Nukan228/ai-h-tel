import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Animated,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Camera, User, Mail, Phone, CreditCard, Check, Plus, X } from 'lucide-react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useBooking } from '@/contexts/BookingContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Guest } from '@/types/hotel';
import { Image } from 'expo-image';

export default function GuestInfoScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { numberOfGuests, setNumberOfGuests, updateGuest, guests } = useBooking();
  const [currentGuestIndex, setCurrentGuestIndex] = useState(0);
  const [permission, requestPermission] = useCameraPermissions();
  const [showCamera, setShowCamera] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  
  const cameraRef = useRef<CameraView>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const [formData, setFormData] = useState<Guest>({
    fullName: guests[currentGuestIndex]?.fullName || '',
    phoneNumber: guests[currentGuestIndex]?.phoneNumber || '',
    email: guests[currentGuestIndex]?.email || '',
    nationalId: guests[currentGuestIndex]?.nationalId || '',
    photoUri: guests[currentGuestIndex]?.photoUri || undefined,
  });

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  useEffect(() => {
    if (guests[currentGuestIndex]) {
      setFormData(guests[currentGuestIndex]);
      setCapturedPhoto(guests[currentGuestIndex].photoUri || null);
    }
  }, [currentGuestIndex, guests]);

  const handleTakePhoto = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert('Доступ запрещен', 'Для фотографирования гостей необходим доступ к камере');
        return;
      }
    }
    setShowCamera(true);
  };

  const handleCapturePhoto = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
        });
        if (photo) {
          setCapturedPhoto(photo.uri);
          setFormData(prev => ({ ...prev, photoUri: photo.uri }));
          setShowCamera(false);
        }
      } catch (error) {
        console.error('Error taking photo:', error);
        Alert.alert('Ошибка', 'Не удалось сделать фото');
      }
    }
  };

  const handleSaveGuest = () => {
    if (!formData.fullName.trim()) {
      Alert.alert('Ошибка', 'Пожалуйста, введите ФИО гостя');
      return;
    }
    if (!formData.phoneNumber.trim()) {
      Alert.alert('Ошибка', 'Пожалуйста, введите номер телефона');
      return;
    }
    if (!formData.nationalId.trim()) {
      Alert.alert('Ошибка', 'Пожалуйста, введите номер удостоверения личности');
      return;
    }

    updateGuest(currentGuestIndex, formData);

    if (currentGuestIndex < numberOfGuests - 1) {
      setCurrentGuestIndex(currentGuestIndex + 1);
      setFormData({
        fullName: '',
        phoneNumber: '',
        email: '',
        nationalId: '',
        photoUri: undefined,
      });
      setCapturedPhoto(null);
    } else {
      router.push('/(app)/payment' as any);
    }
  };

  const handleAddGuest = () => {
    setNumberOfGuests(numberOfGuests + 1);
  };

  const handleRemoveGuest = () => {
    if (numberOfGuests > 1) {
      setNumberOfGuests(numberOfGuests - 1);
      if (currentGuestIndex >= numberOfGuests - 1) {
        setCurrentGuestIndex(numberOfGuests - 2);
      }
    }
  };

  if (showCamera) {
    return (
      <View style={styles.cameraFullScreen}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="front"
        />
        <View style={[styles.cameraControls, { paddingBottom: insets.bottom + 20 }]}>
          <TouchableOpacity
            style={styles.cameraCancelButton}
            onPress={() => setShowCamera(false)}
          >
            <X size={24} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.captureButton}
            onPress={handleCapturePhoto}
          >
            <View style={styles.captureButtonInner} />
          </TouchableOpacity>
          
          <View style={styles.cameraPlaceholder} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient
        colors={['#1a1a2e', '#16213e', '#0f3460']}
        style={styles.gradient}
      >
        <Animated.View style={[styles.header, { opacity: fadeAnim }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>

          <View style={styles.headerContent}>
            <Text style={styles.title}>Данные гостей</Text>
            <Text style={styles.subtitle}>
              Гость {currentGuestIndex + 1} из {numberOfGuests}
            </Text>
          </View>
        </Animated.View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.guestCounter}>
            <TouchableOpacity
              style={[styles.counterButton, numberOfGuests <= 1 && styles.counterButtonDisabled]}
              onPress={handleRemoveGuest}
              disabled={numberOfGuests <= 1}
            >
              <X size={20} color={numberOfGuests <= 1 ? 'rgba(255, 255, 255, 0.3)' : '#fff'} />
            </TouchableOpacity>
            
            <View style={styles.counterDisplay}>
              <Text style={styles.counterLabel}>Количество гостей</Text>
              <Text style={styles.counterValue}>{numberOfGuests}</Text>
            </View>
            
            <TouchableOpacity
              style={styles.counterButton}
              onPress={handleAddGuest}
            >
              <Plus size={20} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={styles.photoSection}>
            <Text style={styles.sectionTitle}>Фото гостя</Text>
            {capturedPhoto ? (
              <View style={styles.photoPreview}>
                <Image
                  source={{ uri: capturedPhoto }}
                  style={styles.photoImage}
                  contentFit="cover"
                />
                <TouchableOpacity
                  style={styles.retakeButton}
                  onPress={handleTakePhoto}
                >
                  <Camera size={20} color="#fff" />
                  <Text style={styles.retakeText}>Переснять</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.takePhotoButton}
                onPress={handleTakePhoto}
              >
                <Camera size={32} color="#667eea" />
                <Text style={styles.takePhotoText}>Сделать фото</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}>
                <User size={20} color="#667eea" />
              </View>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>ФИО</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Иванов Иван Иванович"
                  placeholderTextColor="rgba(255, 255, 255, 0.4)"
                  value={formData.fullName}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, fullName: text }))}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}>
                <Phone size={20} color="#667eea" />
              </View>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Телефон</Text>
                <TextInput
                  style={styles.input}
                  placeholder="+7 (777) 123-45-67"
                  placeholderTextColor="rgba(255, 255, 255, 0.4)"
                  value={formData.phoneNumber}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, phoneNumber: text }))}
                  keyboardType="phone-pad"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}>
                <Mail size={20} color="#667eea" />
              </View>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Email (опционально)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="example@mail.com"
                  placeholderTextColor="rgba(255, 255, 255, 0.4)"
                  value={formData.email}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, email: text }))}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.inputIcon}>
                <CreditCard size={20} color="#667eea" />
              </View>
              <View style={styles.inputWrapper}>
                <Text style={styles.inputLabel}>Удостоверение личности</Text>
                <TextInput
                  style={styles.input}
                  placeholder="123456789012"
                  placeholderTextColor="rgba(255, 255, 255, 0.4)"
                  value={formData.nationalId}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, nationalId: text }))}
                />
              </View>
            </View>
          </View>
        </ScrollView>

        <Animated.View
          style={[
            styles.bottomBar,
            { paddingBottom: insets.bottom + 20, opacity: fadeAnim },
          ]}
        >
          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveGuest}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={['#667eea', '#764ba2']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveButtonGradient}
            >
              <Check size={20} color="#fff" />
              <Text style={styles.saveButtonText}>
                {currentGuestIndex < numberOfGuests - 1 ? 'Следующий гость' : 'Продолжить к оплате'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </LinearGradient>
    </View>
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
  guestCounter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    gap: 16,
  },
  counterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(102, 126, 234, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterButtonDisabled: {
    opacity: 0.3,
  },
  counterDisplay: {
    flex: 1,
    alignItems: 'center',
  },
  counterLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  counterValue: {
    fontSize: 28,
    fontWeight: 'bold' as const,
    color: '#fff',
    marginTop: 4,
  },
  photoSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#fff',
    marginBottom: 12,
  },
  takePhotoButton: {
    backgroundColor: 'rgba(102, 126, 234, 0.1)',
    borderWidth: 2,
    borderColor: '#667eea',
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    gap: 12,
  },
  takePhotoText: {
    fontSize: 16,
    color: '#667eea',
    fontWeight: '600' as const,
  },
  photoPreview: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
  },
  photoImage: {
    width: '100%',
    height: 300,
    borderRadius: 16,
  },
  retakeButton: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 8,
  },
  retakeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600' as const,
  },
  form: {
    gap: 16,
  },
  inputGroup: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  inputIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(102, 126, 234, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrapper: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 4,
  },
  input: {
    fontSize: 16,
    color: '#fff',
    padding: 0,
  },
  cameraFullScreen: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
    paddingTop: 20,
  },
  cameraCancelButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
  },
  cameraPlaceholder: {
    width: 60,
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
  saveButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#fff',
  },
});
