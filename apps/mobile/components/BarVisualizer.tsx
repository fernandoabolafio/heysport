import React, { useEffect, useMemo, useRef, useState } from "react"
import { View, StyleSheet, Animated, ViewStyle } from "react-native"

export type AgentState =
  | "connecting"
  | "initializing"
  | "listening"
  | "speaking"
  | "thinking"

export interface BarVisualizerProps {
  /** Voice assistant state */
  state?: AgentState
  /** Number of bars to display */
  barCount?: number
  /** Min/max height as percentage */
  minHeight?: number
  maxHeight?: number
  /** Enable demo mode with fake audio data */
  demo?: boolean
  /** Align bars from center instead of bottom */
  centerAlign?: boolean
  /** Custom style */
  style?: ViewStyle
}

const useBarAnimator = (
  state: AgentState | undefined,
  columns: number,
  interval: number
): number[] => {
  const indexRef = useRef(0)
  const [currentFrame, setCurrentFrame] = useState<number[]>([])
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Memoize sequence generation
  const sequence = useMemo(() => {
    if (state === "thinking") {
      return generateThinkingSequenceBar(columns)
    } else if (state === "listening") {
      return generateListeningSequenceBar(columns)
    } else if (state === "connecting" || state === "initializing") {
      return generateConnectingSequenceBar(columns)
    } else if (state === undefined || state === "speaking") {
      return [new Array(columns).fill(0).map((_, idx) => idx)]
    } else {
      return [[]]
    }
  }, [state, columns])

  useEffect(() => {
    indexRef.current = 0
    setCurrentFrame(sequence[0] || [])
  }, [sequence])

  useEffect(() => {
    const animate = () => {
      indexRef.current = (indexRef.current + 1) % sequence.length
      setCurrentFrame(sequence[indexRef.current] || [])
      timeoutRef.current = setTimeout(animate, interval)
    }

    timeoutRef.current = setTimeout(animate, interval)

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [interval, sequence])

  return currentFrame
}

const generateConnectingSequenceBar = (columns: number): number[][] => {
  const seq = []
  for (let x = 0; x < columns; x++) {
    seq.push([x, columns - 1 - x])
  }
  return seq
}

const generateListeningSequenceBar = (columns: number): number[][] => {
  const center = Math.floor(columns / 2)
  const noIndex = -1
  return [[center], [noIndex]]
}

const generateThinkingSequenceBar = (columns: number): number[][] => {
  const seq = []
  for (let x = 0; x < columns; x++) {
    seq.push([x])
  }
  return seq
}

export const BarVisualizer = React.memo<BarVisualizerProps>(
  ({
    state,
    barCount = 15,
    minHeight = 20,
    maxHeight = 100,
    demo = true,
    centerAlign = false,
    style,
  }) => {
    // Generate fake volume data for demo mode
    const fakeVolumeBandsRef = useRef<number[]>(new Array(barCount).fill(0.2))
    const [fakeVolumeBands, setFakeVolumeBands] = useState<number[]>(() =>
      new Array(barCount).fill(0.2)
    )
    const animationRef = useRef<NodeJS.Timeout | null>(null)

    // Animate fake volume bands for speaking and listening states
    useEffect(() => {
      if (!demo) return

      // Idle state: static, low bars for smooth pulse effect
      if (state === undefined) {
        const bands = new Array(barCount).fill(0.15)
        fakeVolumeBandsRef.current = bands
        setFakeVolumeBands(bands)
        return
      }

      // Other non-animated states
      if (state !== "speaking" && state !== "listening") {
        const bands = new Array(barCount).fill(0.2)
        fakeVolumeBandsRef.current = bands
        setFakeVolumeBands(bands)
        return
      }

      const startTime = Date.now() / 1000

      const updateFakeVolume = () => {
        const time = Date.now() / 1000 - startTime
        const newBands = new Array(barCount)

        for (let i = 0; i < barCount; i++) {
          const waveOffset = i * 0.5
          const baseVolume = Math.sin(time * 2 + waveOffset) * 0.3 + 0.5
          const randomNoise = Math.random() * 0.2
          newBands[i] = Math.max(0.1, Math.min(1, baseVolume + randomNoise))
        }

        // Only update if values changed significantly
        let hasChanged = false
        for (let i = 0; i < barCount; i++) {
          if (Math.abs(newBands[i] - fakeVolumeBandsRef.current[i]) > 0.05) {
            hasChanged = true
            break
          }
        }

        if (hasChanged) {
          fakeVolumeBandsRef.current = newBands
          setFakeVolumeBands(newBands)
        }

        animationRef.current = setTimeout(updateFakeVolume, 50)
      }

      animationRef.current = setTimeout(updateFakeVolume, 50)

      return () => {
        if (animationRef.current) {
          clearTimeout(animationRef.current)
        }
      }
    }, [demo, state, barCount])

    const volumeBands = fakeVolumeBands

    // Animation sequencing
    const highlightedIndices = useBarAnimator(
      state,
      barCount,
      state === "connecting"
        ? 2000 / barCount
        : state === "thinking"
          ? 400 // Slowed down even more for smooth transition
          : state === "listening"
            ? 800 // Slowed down listening pulse
            : 1000
    )

    return (
      <View
        style={[
          styles.container,
          centerAlign ? styles.centerAlign : styles.bottomAlign,
          style,
        ]}
      >
        {volumeBands.map((volume, index) => {
          const heightPct = Math.min(
            maxHeight,
            Math.max(minHeight, volume * 100 + 5)
          )
          const isHighlighted = highlightedIndices?.includes(index) ?? false

          return (
            <Bar
              key={index}
              heightPct={heightPct}
              isHighlighted={isHighlighted}
              state={state}
            />
          )
        })}
      </View>
    )
  }
)

const Bar = React.memo<{
  heightPct: number
  isHighlighted: boolean
  state?: AgentState
}>(({ heightPct, isHighlighted, state }) => {
  const animatedHeight = useRef(new Animated.Value(heightPct)).current
  const animatedOpacity = useRef(new Animated.Value(1)).current

  useEffect(() => {
    Animated.timing(animatedHeight, {
      toValue: heightPct,
      duration: 150,
      useNativeDriver: false,
    }).start()
  }, [heightPct, animatedHeight])

  // Smooth breathing pulse for idle, gentle fades for other states
  useEffect(() => {
    if (state === undefined) {
      // Idle state: really smooth, slow breathing pulse
      const breathe = () => {
        Animated.sequence([
          Animated.timing(animatedOpacity, {
            toValue: 0.5,
            duration: 2000, // 2 seconds to fade out
            useNativeDriver: false,
          }),
          Animated.timing(animatedOpacity, {
            toValue: 0.8,
            duration: 2000, // 2 seconds to fade in
            useNativeDriver: false,
          }),
        ]).start(() => breathe())
      }
      breathe()
      return () => {
        // Cleanup: stop the animation when state changes
        animatedOpacity.stopAnimation()
      }
    } else if (state === "thinking" && isHighlighted) {
      // Gentle fade in for the highlighted bar
      Animated.timing(animatedOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: false,
      }).start()
    } else if (state === "thinking" && !isHighlighted) {
      // Gentle fade for non-highlighted bars
      Animated.timing(animatedOpacity, {
        toValue: 0.4,
        duration: 300,
        useNativeDriver: false,
      }).start()
    } else {
      // Normal state - full opacity
      Animated.timing(animatedOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: false,
      }).start()
    }
  }, [state, isHighlighted, animatedOpacity])

  const backgroundColor =
    state === "speaking" || (state === "thinking" && isHighlighted) || isHighlighted ? "#CADCFC" : "#333"

  return (
    <Animated.View
      style={[
        styles.bar,
        {
          height: animatedHeight.interpolate({
            inputRange: [0, 100],
            outputRange: ["0%", "100%"],
          }),
          backgroundColor,
          opacity: animatedOpacity,
        },
      ]}
    />
  )
})

Bar.displayName = "Bar"
BarVisualizer.displayName = "BarVisualizer"

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    height: 128,
    width: "100%",
  },
  centerAlign: {
    alignItems: "center",
  },
  bottomAlign: {
    alignItems: "flex-end",
  },
  bar: {
    maxWidth: 12,
    minWidth: 8,
    flex: 1,
    borderRadius: 999,
  },
})

