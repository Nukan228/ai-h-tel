import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Mic, MicOff, Send, Bot, Camera } from 'lucide-react-native';
import { Audio } from 'expo-av';
import { useRorkAgent, createRorkTool } from '@rork/toolkit-sdk';
import { z } from 'zod';
import { useBooking } from '@/contexts/BookingContext';

import { ROOM_CATEGORIES } from '@/constants/hotel';
import { CameraView, useCameraPermissions } from 'expo-camera';

export default function AIAssistantScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);
  const [input, setInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);

  const [showCamera, setShowCamera] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  
  const {
    setCategory,
    setNumberOfGuests,
    selectedCategory,
    numberOfGuests,
    getAvailableRooms,
  } = useBooking();

  const { messages, error, sendMessage } = useRorkAgent({
    tools: {
      selectCategory: createRorkTool({
        description: 'Select room category when guest mentions they want economy, comfort, business, luxury or presidential room',
        zodSchema: z.object({
          category: z.enum(['economy', 'comfort', 'business', 'luxury', 'presidential']).describe('Room category'),
        }),
        execute(input) {
          console.log('AI selecting category:', input.category);
          setCategory(input.category);
          return 'Категория выбрана';
        },
      }),
      setGuestCount: createRorkTool({
        description: 'Set number of guests when they mention how many people will stay',
        zodSchema: z.object({
          count: z.number().min(1).max(10).describe('Number of guests'),
        }),
        execute(input) {
          console.log('AI setting guest count:', input.count);
          setNumberOfGuests(input.count);
          return 'Количество гостей установлено';
        },
      }),
      showAvailableRooms: createRorkTool({
        description: 'Check and show available rooms count for selected category',
        zodSchema: z.object({
          category: z.enum(['economy', 'comfort', 'business', 'luxury', 'presidential']).optional().describe('Room category to filter'),
        }),
        execute(input) {
          console.log('AI showing available rooms for:', input.category);
          const rooms = getAvailableRooms(input.category);
          const categoryName = input.category 
            ? ROOM_CATEGORIES.find(c => c.id === input.category)?.nameRu 
            : 'всех категорий';
          return `Категория ${categoryName}: доступно ${rooms.length} номеров`;
        },
      }),
      proceedToRoomSelection: createRorkTool({
        description: 'Proceed to room selection screen after category is chosen and guest count is set',
        zodSchema: z.object({
          ready: z.boolean().describe('Whether user is ready to see rooms'),
        }),
        execute(input) {
          if (input.ready && selectedCategory) {
            console.log('AI proceeding to room selection');
            setTimeout(() => {
              router.push('/(app)/rooms' as any);
            }, 1500);
            return 'Переход к выбору номера. Сейчас покажу вам доступные номера.';
          }
          if (!selectedCategory) {
            return 'Сначала нужно выбрать категорию номера.';
          }
          return 'Подготовка к переходу...';
        },
      }),
      skipToCategories: createRorkTool({
        description: 'Skip AI chat and go directly to categories screen when user wants to see all categories or browse manually',
        zodSchema: z.object({
          skip: z.boolean().describe('Skip to categories screen'),
        }),
        execute(input) {
          if (input.skip) {
            console.log('Skipping to categories screen');
            setTimeout(() => {
              router.push('/(app)/categories' as any);
            }, 800);
            return 'Показываю все категории номеров.';
          }
          return 'Остаюсь в чате.';
        },
      }),
    },
  });

  useEffect(() => {
    const hour = new Date().getHours();
    let greeting = 'Добрый день';
    if (hour < 12) greeting = 'Доброе утро';
    else if (hour >= 18) greeting = 'Добрый вечер';

    const timer = setTimeout(() => {
      try {
        sendMessage(`${greeting}! Я AI-ассистент отеля Grand Hotel. Рад вас приветствовать! Чем могу помочь? Хотите забронировать номер?`);
      } catch (err) {
        console.error('Failed to send greeting:', err);
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      if (recording) {
        recording.stopAndUnloadAsync().catch((err) => console.error('Failed to stop recording:', err));
      }
      if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
      }
    };
  }, []);

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const startRecording = async () => {
    try {
      if (Platform.OS === 'web') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];

        recorder.ondataavailable = (e: BlobEvent) => {
          if (e.data.size > 0) {
            chunks.push(e.data);
          }
        };

        recorder.onstop = async () => {
          const audioBlob = new Blob(chunks, { type: 'audio/webm' });
          await transcribeAudio(audioBlob);
          stream.getTracks().forEach((track) => track.stop());
        };

        recorder.start();
        setMediaRecorder(recorder);
        setIsRecording(true);
      } else {
        await Audio.requestPermissionsAsync();
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: true,
          playsInSilentModeIOS: true,
        });

        const { recording: newRecording } = await Audio.Recording.createAsync({
          android: {
            extension: '.m4a',
            outputFormat: Audio.AndroidOutputFormat.MPEG_4,
            audioEncoder: Audio.AndroidAudioEncoder.AAC,
            sampleRate: 44100,
            numberOfChannels: 2,
            bitRate: 128000,
          },
          ios: {
            extension: '.wav',
            outputFormat: Audio.IOSOutputFormat.LINEARPCM,
            audioQuality: Audio.IOSAudioQuality.HIGH,
            sampleRate: 44100,
            numberOfChannels: 2,
            bitRate: 128000,
            linearPCMBitDepth: 16,
            linearPCMIsBigEndian: false,
            linearPCMIsFloat: false,
          },
          web: {
            mimeType: 'audio/webm',
            bitsPerSecond: 128000,
          },
        });

        setRecording(newRecording);
        setIsRecording(true);
      }
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  };

  const stopRecording = async () => {
    try {
      setIsRecording(false);
      setIsProcessingAudio(true);

      if (Platform.OS === 'web') {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
          mediaRecorder.stop();
        }
      } else {
        if (recording) {
          await recording.stopAndUnloadAsync();
          await Audio.setAudioModeAsync({
            allowsRecordingIOS: false,
          });

          const uri = recording.getURI();
          if (uri) {
            const uriParts = uri.split('.');
            const fileType = uriParts[uriParts.length - 1];

            const formData = new FormData();
            const audioFile = {
              uri,
              name: 'recording.' + fileType,
              type: 'audio/' + fileType,
            } as any;

            formData.append('audio', audioFile);

            const response = await fetch('https://toolkit.rork.com/stt/transcribe/', {
              method: 'POST',
              body: formData,
            });

            if (!response.ok) {
              throw new Error(`STT API error: ${response.status}`);
            }

            const text = await response.text();
            const data = JSON.parse(text);
            if (data.text) {
              setInput(data.text);
              await sendMessage(data.text);
            }
          }
          setRecording(null);
        }
      }
    } catch (err) {
      console.error('Failed to stop recording', err);
    } finally {
      setIsProcessingAudio(false);
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');

      const response = await fetch('https://toolkit.rork.com/stt/transcribe/', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`STT API error: ${response.status}`);
      }

      const text = await response.text();
      const data = JSON.parse(text);
      if (data.text) {
        setInput(data.text);
        await sendMessage(data.text);
      }
    } catch (err) {
      console.error('Failed to transcribe audio', err);
    }
  };

  const handleSend = async () => {
    if (input.trim()) {
      const message = input.trim();
      setInput('');
      await sendMessage(message);
    }
  };

  const handleCameraToggle = async () => {
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (result.granted) {
        setShowCamera(true);
      }
    } else {
      setShowCamera(!showCamera);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#0f0f1e', '#1a1a2e']} style={styles.gradient}>
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <View style={styles.headerContent}>
            <View style={styles.aiIndicator}>
              <Bot size={20} color="#667eea" />
              <Text style={styles.aiText}>AI Ассистент</Text>
            </View>
            <TouchableOpacity onPress={handleCameraToggle} style={styles.cameraButton}>
              <Camera size={18} color="#fff" />
            </TouchableOpacity>
          </View>
          {selectedCategory && (
            <View style={styles.statusBar}>
              <Text style={styles.statusText}>
                {ROOM_CATEGORIES.find((c) => c.id === selectedCategory)?.nameRu}
              </Text>
              {numberOfGuests > 1 && (
                <Text style={styles.statusText}>• {numberOfGuests} гостей</Text>
              )}
            </View>
          )}
        </View>

        {showCamera && cameraPermission?.granted && (
          <View style={styles.cameraContainer}>
            <CameraView style={styles.camera} facing="front" />
            <TouchableOpacity style={styles.cameraClose} onPress={() => setShowCamera(false)}>
              <Text style={styles.cameraCloseText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.content}
          keyboardVerticalOffset={100}
        >
          <ScrollView
            ref={scrollViewRef}
            style={styles.messagesContainer}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((m) => (
              <View key={m.id} style={styles.messageGroup}>
                {m.parts.map((part, i) => {
                  if (part.type === 'text') {
                    return (
                      <View
                        key={`${m.id}-${i}`}
                        style={[
                          styles.messageBubble,
                          m.role === 'user' ? styles.userBubble : styles.aiBubble,
                        ]}
                      >
                        <Text style={styles.messageText}>{part.text}</Text>
                      </View>
                    );
                  } else if (part.type === 'tool') {
                    if (part.state === 'input-streaming' || part.state === 'input-available') {
                      return (
                        <View key={`${m.id}-${i}`} style={styles.toolBubble}>
                          <ActivityIndicator size="small" color="#667eea" />
                          <Text style={styles.toolText}>Обработка...</Text>
                        </View>
                      );
                    } else if (part.state === 'output-available') {
                      return null;
                    }
                  }
                  return null;
                })}
              </View>
            ))}

            {isProcessingAudio && (
              <View style={styles.processingContainer}>
                <ActivityIndicator size="small" color="#667eea" />
                <Text style={styles.processingText}>Обработка голоса...</Text>
              </View>
            )}

            {error && (
              <View style={styles.errorBubble}>
                <Text style={styles.errorText}>Ошибка: {error.message}</Text>
              </View>
            )}
          </ScrollView>

          <View style={[styles.inputContainer, { paddingBottom: insets.bottom + 10 }]}>
            <View style={styles.inputWrapper}>
              <TextInput
                style={styles.input}
                value={input}
                onChangeText={setInput}
                placeholder="Напишите сообщение..."
                placeholderTextColor="rgba(255, 255, 255, 0.5)"
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                onPress={handleSend}
                style={[styles.sendButton, !input.trim() && styles.sendButtonDisabled]}
                disabled={!input.trim()}
              >
                <Send size={20} color={input.trim() ? '#667eea' : 'rgba(255, 255, 255, 0.3)'} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={isRecording ? stopRecording : startRecording}
              style={[styles.micButton, isRecording && styles.micButtonActive]}
              disabled={isProcessingAudio}
            >
              <LinearGradient
                colors={isRecording ? ['#EF4444', '#DC2626'] : ['#667eea', '#764ba2']}
                style={styles.micGradient}
              >
                {isProcessingAudio ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : isRecording ? (
                  <MicOff size={24} color="#fff" />
                ) : (
                  <Mic size={24} color="#fff" />
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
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
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aiIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(102, 126, 234, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  aiText: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#667eea',
  },
  cameraButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  statusText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  cameraContainer: {
    height: 200,
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  cameraClose: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCloseText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold' as const,
  },
  content: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 20,
    paddingBottom: 10,
  },
  messageGroup: {
    marginBottom: 16,
  },
  messageBubble: {
    maxWidth: '80%',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#667eea',
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 24,
  },
  toolBubble: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(102, 126, 234, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginVertical: 4,
  },
  toolText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  errorBubble: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
  },
  processingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(102, 126, 234, 0.1)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 16,
  },
  processingText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
  },
  inputContainer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    gap: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 28,
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 10,
  },
  input: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    maxHeight: 100,
    paddingVertical: 6,
  },
  sendButton: {
    padding: 8,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  micButton: {
    alignSelf: 'center',
    borderRadius: 32,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
      web: {
        boxShadow: '0 4px 16px rgba(102, 126, 234, 0.3)',
      },
    }),
  },
  micButtonActive: {
    ...Platform.select({
      ios: {
        shadowColor: '#EF4444',
        shadowOpacity: 0.5,
      },
      web: {
        boxShadow: '0 4px 16px rgba(239, 68, 68, 0.5)',
      },
    }),
  },
  micGradient: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
