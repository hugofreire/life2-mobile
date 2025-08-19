import { StyleSheet } from 'react-native';

// Chat-specific colors
export const ChatColors = {
  // Message bubbles
  userBubble: '#007AFF',
  userText: '#FFFFFF',
  aiBubble: '#F2F2F7',
  aiText: '#000000',
  
  // Input area
  inputBackground: '#F2F2F7',
  inputBorder: '#E5E5EA',
  inputText: '#000000',
  placeholder: '#999999',
  
  // Send button
  sendButtonActive: '#007AFF',
  sendButtonInactive: '#E5E5EA',
  sendButtonIcon: '#FFFFFF',
  sendButtonIconInactive: '#CCCCCC',
  
  // Typing indicator
  typingDots: '#999999',
  typingBackground: '#F2F2F7',
  
  // General
  background: '#FFFFFF',
  separator: '#E5E5EA',
  timestamp: '#666666',
  
  // Status indicators
  success: '#34C759',
  error: '#FF3B30',
  warning: '#FF9500',
  
  // Streaming cursor
  streamingCursor: '#007AFF',
} as const;

// Chat-specific dimensions
export const ChatDimensions = {
  // Message bubbles
  bubbleMaxWidth: '80%',
  bubbleBorderRadius: 20,
  bubbleCornerRadius: 4,
  bubblePadding: {
    horizontal: 16,
    vertical: 12,
  },
  bubbleMargin: {
    horizontal: 16,
    vertical: 4,
  },
  
  // Input area
  inputMinHeight: 48,
  inputMaxHeight: 120,
  inputBorderRadius: 24,
  inputPadding: {
    horizontal: 16,
    vertical: 8,
  },
  
  // Send button
  sendButtonSize: 32,
  sendButtonBorderRadius: 16,
  
  // Spacing
  messageSpacing: 8,
  sectionSpacing: 16,
  
  // Typography
  fontSize: {
    message: 16,
    timestamp: 12,
    input: 16,
  },
  lineHeight: {
    message: 20,
    timestamp: 16,
    input: 20,
  },
} as const;

// Animation configurations
export const ChatAnimations = {
  messageAppear: {
    duration: 300,
    delay: 0,
  },
  messageFade: {
    duration: 200,
  },
  streamingCursor: {
    duration: 800,
  },
  typingIndicator: {
    duration: 600,
    stagger: 200,
  },
  scrollToBottom: {
    duration: 250,
  },
  hapticFeedback: {
    impact: 'light' as const,
  },
} as const;

// Common chat styles
export const ChatStyles = StyleSheet.create({
  // Layout
  container: {
    flex: 1,
    backgroundColor: ChatColors.background,
  },
  messagesContainer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingVertical: ChatDimensions.sectionSpacing,
    // Remove flexGrow: 1 to prevent scrolling issues
  },
  
  // Message styles
  messageContainer: {
    marginVertical: ChatDimensions.bubbleMargin.vertical,
    marginHorizontal: ChatDimensions.bubbleMargin.horizontal,
  },
  userMessageContainer: {
    alignItems: 'flex-end',
  },
  aiMessageContainer: {
    alignItems: 'flex-start',
  },
  
  // Bubble styles
  bubble: {
    maxWidth: ChatDimensions.bubbleMaxWidth,
    paddingHorizontal: ChatDimensions.bubblePadding.horizontal,
    paddingVertical: ChatDimensions.bubblePadding.vertical,
    borderRadius: ChatDimensions.bubbleBorderRadius,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  userBubble: {
    backgroundColor: ChatColors.userBubble,
    borderBottomRightRadius: ChatDimensions.bubbleCornerRadius,
  },
  aiBubble: {
    backgroundColor: ChatColors.aiBubble,
    borderBottomLeftRadius: ChatDimensions.bubbleCornerRadius,
  },
  
  // Text styles
  messageText: {
    fontSize: ChatDimensions.fontSize.message,
    lineHeight: ChatDimensions.lineHeight.message,
    marginBottom: 4,
  },
  userText: {
    color: ChatColors.userText,
  },
  aiText: {
    color: ChatColors.aiText,
  },
  timestamp: {
    fontSize: ChatDimensions.fontSize.timestamp,
    lineHeight: ChatDimensions.lineHeight.timestamp,
    opacity: 0.6,
    alignSelf: 'flex-end',
    color: ChatColors.timestamp,
  },
  
  // Input styles
  inputContainer: {
    paddingHorizontal: ChatDimensions.bubbleMargin.horizontal,
    paddingVertical: ChatDimensions.bubbleMargin.vertical + 8,
    borderTopWidth: 1,
    borderTopColor: ChatColors.inputBorder,
    backgroundColor: ChatColors.background,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: ChatColors.inputBackground,
    borderRadius: ChatDimensions.inputBorderRadius,
    paddingHorizontal: ChatDimensions.inputPadding.horizontal,
    paddingVertical: ChatDimensions.inputPadding.vertical,
    minHeight: ChatDimensions.inputMinHeight,
  },
  textInput: {
    flex: 1,
    fontSize: ChatDimensions.fontSize.input,
    lineHeight: ChatDimensions.lineHeight.input,
    maxHeight: ChatDimensions.inputMaxHeight,
    paddingVertical: 8,
    paddingRight: 12,
    color: ChatColors.inputText,
  },
  
  // Button styles
  sendButton: {
    width: ChatDimensions.sendButtonSize,
    height: ChatDimensions.sendButtonSize,
    borderRadius: ChatDimensions.sendButtonBorderRadius,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendButtonActive: {
    backgroundColor: ChatColors.sendButtonActive,
  },
  sendButtonInactive: {
    backgroundColor: ChatColors.sendButtonInactive,
  },
  
  // Status indicators
  statusIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'center',
    marginVertical: 8,
  },
  successStatus: {
    backgroundColor: ChatColors.success,
  },
  errorStatus: {
    backgroundColor: ChatColors.error,
  },
  warningStatus: {
    backgroundColor: ChatColors.warning,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Loading states
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  
  // Streaming cursor
  streamingCursor: {
    opacity: 0.7,
    fontWeight: 'bold',
    color: ChatColors.streamingCursor,
  },
});