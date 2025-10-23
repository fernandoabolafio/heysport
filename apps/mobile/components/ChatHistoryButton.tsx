import React from 'react';
import {
  View,
  StyleSheet,
  Pressable,
} from 'react-native';

interface ChatHistoryButtonProps {
  onPress: () => void;
}

export const ChatHistoryButton: React.FC<ChatHistoryButtonProps> = ({
  onPress,
}) => {
  // Render chat history icon (three horizontal lines)
  const renderHistoryIcon = () => (
    <View style={styles.historyIcon}>
      <View style={styles.line} />
      <View style={styles.line} />
      <View style={styles.line} />
    </View>
  );

  return (
    <View style={styles.container}>
      <Pressable
        style={styles.button}
        onPress={onPress}
      >
        {renderHistoryIcon()}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: 60,
    right: 20,
  },
  
  // Button
  button: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  // Icon
  historyIcon: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  line: {
    width: 28,
    height: 2,
    backgroundColor: '#000000',
    borderRadius: 1,
  },
});
