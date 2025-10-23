import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Alert, Platform } from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { BarVisualizer, AgentState } from './components/BarVisualizer';
import { HoldToTalkButton } from './components/HoldToTalkButton';
import { ChatHistoryButton } from './components/ChatHistoryButton';
import { useAudioRecorder, useAudioRecorderState, RecordingPresets, AudioModule, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

// API Configuration - Update this for production
// For physical devices, use your computer's local IP address
// For simulators/emulators, use localhost or emulator-specific address
// const LOCAL_IP = '10.0.0.104'; // Your computer's IP on local network
const LOCAL_IP = '10.0.0.172'; // Your computer's IP on local network
// const LOCAL_IP = 'localhost'; // Using localhost for local development

const API_URL = Platform.select({
  ios: __DEV__ ? `http://${LOCAL_IP}:3001` : 'http://localhost:3001',
  android: 'http://10.0.2.2:3001', // Android emulator localhost
  default: `http://${LOCAL_IP}:3001`,
});

export default function App() {
  const [agentState, setAgentState] = useState<AgentState | undefined>(undefined);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(audioRecorder);
  const audioPlayer = useAudioPlayer();
  const playerStatus = useAudioPlayerStatus(audioPlayer);
  const prevPlayingRef = useRef<boolean>(false);

  // Request permissions and configure audio mode on mount
  useEffect(() => {
    (async () => {
      const status = await AudioModule.requestRecordingPermissionsAsync();
      if (!status.granted) {
        Alert.alert('Permission Required', 'Microphone permission is required to record audio.');
      }

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
    })();
  }, []);

  // Monitor audio player status and update agent state
  useEffect(() => {
    // Detect when audio finishes playing (transition from true → false)
    if (prevPlayingRef.current === true && playerStatus.playing === false && agentState === 'speaking') {
      console.log('✅ Audio playback finished');
      setAgentState(undefined);
    }
    
    // Update the ref with current playing state
    prevPlayingRef.current = playerStatus.playing;
  }, [playerStatus.playing, agentState]);

  // Start recording
  const startRecording = async () => {
    try {
      // Web doesn't support recording in expo-audio
      if (Platform.OS === 'web') {
        console.log('Audio recording is not supported on web platform (demo mode only)');
        return;
      }

      console.log('Starting recording...');
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setAgentState('listening');
      console.log('Recording started');
    } catch (err) {
      console.error('Failed to start recording', err);
      Alert.alert('Error', 'Failed to start recording: ' + (err as Error).message);
    }
  };

  // Transcribe recording using server
  const transcribeRecording = async (fileUri: string, fileName: string) => {
    try {
      console.log('Transcribing recording...');
      console.log('File URI:', fileUri);

      // Create form data
      const formData = new FormData();
      
      // @ts-ignore - React Native FormData handles files differently
      formData.append('audio', {
        uri: fileUri,
        type: 'audio/m4a',
        name: fileName,
      });

      // Send to transcription endpoint
      const response = await fetch(`${API_URL}/api/audio/transcribe`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const result = await response.json();

      if (result.success) {
        console.log('✅ Transcription successful:', result.data.transcript);
        console.log('✅ AI Response:', result.data.aiResponse);
        
        // Show the transcript and AI response to the user
        // Alert.alert(
        //   'You said',
        //   result.data.transcript,
        //   [{ text: 'OK' }]
        // );
        
        // Play the AI response audio
        if (result.data.audioBase64) {
          console.log('🔊 Playing AI response audio...');
          
          try {
            // Convert base64 to data URI
            const audioUri = `data:${result.data.audioMimeType};base64,${result.data.audioBase64}`;
            
            // Replace the audio source and play
            audioPlayer.replace(audioUri);
            audioPlayer.play();
            
            // Set to speaking state (useEffect will handle returning to idle)
            setAgentState('speaking');
          } catch (playError) {
            console.error('Failed to play audio:', playError);
            setAgentState(undefined);
          }
        } else {
          // No audio, just return to idle
          setAgentState(undefined);
        }
      } else {
        throw new Error(result.message || 'Transcription failed');
      }
    } catch (error) {
      console.error('Transcription error:', error);
      Alert.alert('Transcription Failed', 'Could not transcribe recording: ' + (error as Error).message);
      setAgentState(undefined);
    }
  };

  // Stop recording and save to file
  const stopRecording = async () => {
    if (!recorderState.isRecording) {
      console.log('No recording to stop');
      return;
    }

    try {
      console.log('Stopping recording...');
      setAgentState('thinking');
      
      await audioRecorder.stop();

      const uri = audioRecorder.uri;
      console.log('Recording stopped and stored at:', uri);

      if (uri) {
        // On native platforms, upload the recording directly
        if (Platform.OS !== 'web') {
          try {
            // Generate filename
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const fileName = `recording-${timestamp}.m4a`;

            console.log('Transcribing recording with filename:', fileName);
            
            // Transcribe the recording
            await transcribeRecording(uri, fileName);
          } catch (error) {
            console.error('Failed to process recording:', error);
            Alert.alert('Warning', 'Recording captured but could not be processed: ' + (error as Error).message);
            setAgentState(undefined);
          }
        }
      } else {
        setAgentState(undefined);
      }
    } catch (err) {
      console.error('Failed to stop recording', err);
      Alert.alert('Error', 'Failed to stop recording: ' + (err as Error).message);
      setAgentState(undefined);
    }
  };

  // Handle chat history button press
  const handleChatHistoryPress = () => {
    console.log('Chat history pressed');
    Alert.alert('Chat History', 'Chat history feature coming soon!');
  };

  return (
    <View style={styles.container}>
      <ChatHistoryButton onPress={handleChatHistoryPress} />
      
      <BarVisualizer
        state={agentState}
        barCount={15}
        demo={true}
        centerAlign={false}
      />

      <HoldToTalkButton
        onStartRecording={startRecording}
        onStopRecording={stopRecording}
        isRecording={recorderState.isRecording}
      />

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 80,
    paddingBottom: 60,
  },
});
