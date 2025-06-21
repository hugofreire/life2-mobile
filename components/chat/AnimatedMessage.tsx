import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import MessageBubble from './MessageBubble';

interface AnimatedMessageProps {
  message: string;
  isUser: boolean;
  isStreaming?: boolean;
  timestamp: Date;
  animationDelay?: number;
}

export default function AnimatedMessage({
  message,
  isUser,
  isStreaming = false,
  timestamp,
  animationDelay = 0,
}: AnimatedMessageProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    const animationSequence = Animated.sequence([
      Animated.delay(animationDelay),
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 7,
          useNativeDriver: true,
        }),
      ]),
    ]);

    animationSequence.start();
  }, [fadeAnim, slideAnim, scaleAnim, animationDelay]);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [
            {
              translateY: slideAnim,
            },
            {
              scale: scaleAnim,
            },
          ],
        },
      ]}
    >
      <MessageBubble
        message={message}
        isUser={isUser}
        isStreaming={isStreaming}
        timestamp={timestamp}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    // The animation container should not add any visual styling
    // All visual styles are handled by MessageBubble
  },
});