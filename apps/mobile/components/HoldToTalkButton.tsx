import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  Dimensions,
  ViewStyle,
} from 'react-native';

interface HoldToTalkButtonProps {
  onStartRecording: () => void;
  onStopRecording: () => void;
  isRecording: boolean;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;
const SWIPE_THRESHOLD = -60; // Swipe up 60px to lock
const VELOCITY_THRESHOLD = 0.5; // Minimum velocity to be considered a swipe

type GestureState = 'idle' | 'pressing' | 'swiping' | 'locked';

export const HoldToTalkButton: React.FC<HoldToTalkButtonProps> = ({
  onStartRecording,
  onStopRecording,
  isRecording,
}) => {
  const [gestureState, setGestureState] = useState<GestureState>('idle');
  const [isLocked, setIsLocked] = useState(false);
  
  // Animation values
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const translateYAnim = useRef(new Animated.Value(0)).current;
  const lockOpacity = useRef(new Animated.Value(0)).current;
  
  // Gesture tracking
  const pressStartTime = useRef<number>(0);
  const pressStartY = useRef<number>(0);
  const currentY = useRef<number>(0);
  
  // Reset all animations to initial state
  const resetAnimations = useCallback(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
      Animated.spring(translateYAnim, {
        toValue: 0,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
      Animated.timing(lockOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: false,
      }),
    ]).start();
  }, [scaleAnim, translateYAnim, lockOpacity]);

  const handlePressIn = useCallback((event: any) => {
    if (isLocked) return;
    
    const { pageY } = event.nativeEvent;
    pressStartTime.current = Date.now();
    pressStartY.current = pageY;
    currentY.current = pageY;
    
    setGestureState('pressing');
    
    // Start recording immediately
    onStartRecording();
    
    // Button press feedback
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1.1,
        useNativeDriver: false,
        tension: 100,
        friction: 8,
      }),
      Animated.timing(lockOpacity, {
        toValue: 0.7,
        duration: 300,
        useNativeDriver: false,
      }),
    ]).start();
  }, [isLocked, onStartRecording, scaleAnim, lockOpacity]);

  const handlePressOut = useCallback((event: any) => {
    if (isLocked) return;
    
    const { pageY } = event.nativeEvent;
    const deltaY = pageY - pressStartY.current;
    const pressDuration = Date.now() - pressStartTime.current;
    const velocity = Math.abs(deltaY) / pressDuration; // pixels per ms
    
    // Determine if this was a swipe up to lock
    const isSwipeToLock = deltaY < SWIPE_THRESHOLD && velocity > VELOCITY_THRESHOLD;
    
    if (isSwipeToLock) {
      // Lock the recording
      setGestureState('locked');
      setIsLocked(true);
      
      // Animate to locked state
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: false,
          tension: 100,
          friction: 8,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          useNativeDriver: false,
          tension: 100,
          friction: 8,
        }),
        Animated.timing(lockOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: false,
        }),
      ]).start();
    } else {
      // Regular release - stop recording
      setGestureState('idle');
      onStopRecording();
      resetAnimations();
    }
  }, [isLocked, onStopRecording, resetAnimations, scaleAnim, translateYAnim, lockOpacity]);

  const handleMove = useCallback((event: any) => {
    if (isLocked || gestureState !== 'pressing') return;
    
    const { pageY } = event.nativeEvent;
    currentY.current = pageY;
    const deltaY = pageY - pressStartY.current;
    
    // Only track upward movement
    if (deltaY < 0) {
      setGestureState('swiping');
      
      // Update button position and lock indicator
      const clampedDelta = Math.max(deltaY, -100); // Limit upward movement
      translateYAnim.setValue(clampedDelta);
      
      // Show lock indicator based on swipe progress
      const progress = Math.min(1, Math.abs(deltaY) / 80);
      lockOpacity.setValue(0.3 + (progress * 0.7));
    }
  }, [isLocked, gestureState, translateYAnim, lockOpacity]);

  const handleLockedPress = useCallback(() => {
    if (!isLocked) return;
    
    setGestureState('idle');
    setIsLocked(false);
    onStopRecording();
    resetAnimations();
  }, [isLocked, onStopRecording, resetAnimations]);

  // Render microphone icon
  const renderMicIcon = () => (
    <View style={styles.micIcon}>
      <View style={[styles.micBody, isRecording && styles.micBodyActive]} />
      <View style={[styles.micBase, isRecording && styles.micBaseActive]} />
    </View>
  );

  // Render stop icon
  const renderStopIcon = () => (
    <View style={[styles.stopIcon, styles.stopIconActive]} />
  );

  return (
    <View style={styles.container}>
      {/* Lock indicator */}
      <Animated.View style={[styles.lockIndicator, { opacity: lockOpacity }]}>
        <View style={styles.lockArrow} />
        <Text style={styles.lockText}>Release to lock</Text>
      </Animated.View>

      {/* Recording status */}
      {isRecording && (
        <View style={styles.recordingStatus}>
          <View style={styles.recordingDot} />
          <Text style={styles.recordingText}>
            {isLocked ? 'Recording locked' : 'Recording...'}
          </Text>
        </View>
      )}

      {/* Main button */}
      <Animated.View
        style={[
          styles.buttonContainer,
          {
            transform: [
              { translateY: translateYAnim },
              { scale: scaleAnim },
            ],
          },
        ]}
      >
        <Pressable
          style={[
            styles.button,
            isRecording && styles.buttonRecording,
            isLocked && styles.buttonLocked,
          ]}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onTouchMove={handleMove}
          onPress={isLocked ? handleLockedPress : undefined}
          disabled={false}
        >
          {isLocked ? renderStopIcon() : renderMicIcon()}
        </Pressable>
      </Animated.View>

      {/* Instruction text */}
      {!isRecording && (
        <Text style={styles.instructionText}>
          Hold to record • Swipe up to lock
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    position: 'relative',
  },
  
  // Lock indicator
  lockIndicator: {
    position: 'absolute',
    top: -80,
    alignItems: 'center',
  },
  lockArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 12,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#ffffff',
    marginBottom: 8,
  },
  lockText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '500',
  },
  
  // Recording status
  recordingStatus: {
    position: 'absolute',
    top: -50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ffffff',
  },
  recordingText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  
  // Button
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonRecording: {
    backgroundColor: '#ffffff',
  },
  buttonLocked: {
    backgroundColor: '#666666',
  },
  
  // Icons
  micIcon: {
    alignItems: 'center',
  },
  micBody: {
    width: 16,
    height: 24,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: 'transparent',
    marginBottom: 4,
  },
  micBodyActive: {
    backgroundColor: '#000000',
  },
  micBase: {
    width: 24,
    height: 2,
    backgroundColor: '#000000',
    borderRadius: 1,
  },
  micBaseActive: {
    backgroundColor: '#000000',
  },
  
  stopIcon: {
    width: 20,
    height: 20,
    borderRadius: 2,
    backgroundColor: '#000000',
  },
  stopIconActive: {
    backgroundColor: '#ffffff',
  },
  
  // Instructions
  instructionText: {
    color: '#666666',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '400',
  },
});