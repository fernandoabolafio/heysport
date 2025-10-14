import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  ViewStyle,
} from 'react-native';

interface HoldToTalkButtonProps {
  onStartRecording: () => void;
  onStopRecording: () => void;
  isRecording: boolean;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;
const SWIPE_THRESHOLD = -80; // Swipe up 80px to lock

export const HoldToTalkButton: React.FC<HoldToTalkButtonProps> = ({
  onStartRecording,
  onStopRecording,
  isRecording,
}) => {
  const [isLocked, setIsLocked] = useState(false);
  const pan = useRef(new Animated.ValueXY()).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const lockOpacity = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulsing animation when recording
  React.useEffect(() => {
    if (isRecording) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 800,
            useNativeDriver: false,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: false,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isRecording, pulseAnim]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !isLocked,
      onMoveShouldSetPanResponder: () => !isLocked,
      
      onPanResponderGrant: () => {
        // User started holding
        Animated.spring(scaleAnim, {
          toValue: 1.2,
          useNativeDriver: false,
        }).start();
        
        Animated.timing(lockOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: false,
        }).start();
        
        onStartRecording();
      },
      
      onPanResponderMove: (_, gestureState) => {
        // Only track upward movement
        if (gestureState.dy < 0) {
          pan.setValue({ x: 0, y: gestureState.dy });
          
          // Show lock icon more as user swipes up
          const lockAlpha = Math.min(1, Math.abs(gestureState.dy) / 80);
          lockOpacity.setValue(lockAlpha);
        }
      },
      
      onPanResponderRelease: (_, gestureState) => {
        // Check if swiped up enough to lock
        if (gestureState.dy < SWIPE_THRESHOLD) {
          // Lock mode activated
          setIsLocked(true);
          
          Animated.parallel([
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: false,
            }),
            Animated.spring(scaleAnim, {
              toValue: 1,
              useNativeDriver: false,
            }),
            Animated.timing(lockOpacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: false,
            }),
          ]).start();
        } else {
          // Released without locking - stop recording
          Animated.parallel([
            Animated.spring(pan, {
              toValue: { x: 0, y: 0 },
              useNativeDriver: false,
            }),
            Animated.spring(scaleAnim, {
              toValue: 1,
              useNativeDriver: false,
            }),
            Animated.timing(lockOpacity, {
              toValue: 0,
              duration: 200,
              useNativeDriver: false,
            }),
          ]).start(() => {
            onStopRecording();
          });
        }
      },
    })
  ).current;

  const handleLockedPress = () => {
    if (isLocked) {
      setIsLocked(false);
      onStopRecording();
    }
  };

  const buttonStyle: Animated.AnimatedProps<ViewStyle> = {
    transform: [
      { translateY: pan.y },
      { scale: isRecording ? pulseAnim : scaleAnim },
    ],
  };

  const lockIndicatorStyle: Animated.AnimatedProps<ViewStyle> = {
    opacity: lockOpacity,
    transform: [
      {
        translateY: lockOpacity.interpolate({
          inputRange: [0, 1],
          outputRange: [20, -100],
        }),
      },
    ],
  };

  return (
    <View style={styles.container}>
      {/* Lock indicator - shows when swiping up */}
      <Animated.View style={[styles.lockIndicator, lockIndicatorStyle]}>
        <View style={styles.lockIconContainer}>
          <Text style={styles.lockIcon}>🔓</Text>
          <Text style={styles.lockText}>Swipe up to lock</Text>
        </View>
      </Animated.View>

      {/* Recording duration indicator */}
      {isRecording && (
        <View style={styles.recordingIndicator}>
          <View style={styles.recordingDot} />
          <Text style={styles.recordingText}>
            {isLocked ? 'Recording... (Tap to finish)' : 'Hold to record'}
          </Text>
        </View>
      )}

      {/* Main button */}
      <Animated.View
        style={[styles.buttonContainer, buttonStyle]}
        {...(isLocked ? {} : panResponder.panHandlers)}
      >
        <View
          style={[
            styles.button,
            isRecording && styles.buttonRecording,
            isLocked && styles.buttonLocked,
          ]}
          onTouchEnd={isLocked ? handleLockedPress : undefined}
        >
          <Text style={styles.buttonIcon}>
            {isLocked ? '⏹' : isRecording ? '🎤' : '🎤'}
          </Text>
          <Text style={styles.buttonText}>
            {isLocked
              ? 'Tap to finish'
              : isRecording
              ? 'Release to send'
              : 'Hold to talk'}
          </Text>
        </View>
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
  lockIndicator: {
    position: 'absolute',
    top: -80,
    alignItems: 'center',
  },
  lockIconContainer: {
    backgroundColor: 'rgba(202, 220, 252, 0.2)',
    borderRadius: 30,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
  lockIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  lockText: {
    color: '#CADCFC',
    fontSize: 12,
    fontWeight: '600',
  },
  recordingIndicator: {
    position: 'absolute',
    top: -60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recordingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ff4444',
  },
  recordingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#CADCFC',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#CADCFC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  buttonRecording: {
    backgroundColor: '#ff6b6b',
    shadowColor: '#ff6b6b',
  },
  buttonLocked: {
    backgroundColor: '#4CAF50',
    shadowColor: '#4CAF50',
  },
  buttonIcon: {
    fontSize: 40,
    marginBottom: 4,
  },
  buttonText: {
    color: '#000',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 4,
  },
  instructionText: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
  },
});

