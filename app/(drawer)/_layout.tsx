import React, { useState } from 'react';
import { Drawer } from 'expo-router/drawer';
import { TouchableOpacity, View, Platform, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { DrawerActions } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { router } from 'expo-router';
import ConversationList from '@/components/chat/ConversationList';

// Initialize gesture handler for mobile platforms only
if (Platform.OS !== 'web') {
  try {
    require('react-native-gesture-handler');
  } catch (error) {
    console.warn('Gesture handler not available on this platform');
  }
}

// Custom drawer icon component
function DrawerIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={24} {...props} />;
}

// Custom drawer content component that auto-closes
function CustomDrawerContent(props: any) {
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  
  const drawerItems = [
    { name: '/(drawer)/chat', label: 'Chat', icon: 'comment' },
    { name: '/(drawer)/pillars', label: 'Pillars', icon: 'th-large' },
    { name: '/(drawer)/nutrition', label: 'Nutrition', icon: 'cutlery' },
    { name: '/(drawer)/workout', label: 'Workout', icon: 'trophy' },
    { name: '/(drawer)/sleep', label: 'Sleep', icon: 'moon-o' },
    { name: '/(drawer)/bio-optimization', label: 'Bio Optimization', icon: 'heartbeat' },
    { name: '/(drawer)/settings', label: 'Settings', icon: 'cog' },
  ];

  const handleItemPress = (routeName: string) => {
    // Navigate to the selected route
    router.push(routeName as any);
    // Close drawer only on mobile platforms (not web since it's permanent)
    if (Platform.OS !== 'web' && props.navigation) {
      props.navigation.closeDrawer();
    }
  };

  const handleConversationSelect = (conversationId: string) => {
    // Navigate to chat with the selected conversation ID as a parameter
    router.push(`/(drawer)/chat?conversationId=${conversationId}` as any);
    
    // Close drawer only on mobile platforms
    if (Platform.OS !== 'web' && props.navigation) {
      props.navigation.closeDrawer();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors[colorScheme ?? 'light'].background }}>
      {/* Navigation Items - Fixed at top with iOS safe area */}
      <View style={{ 
        paddingTop: Platform.OS === 'ios' ? Math.max(insets.top, 20) + 8 : 8 
      }}>
        {drawerItems.map((item) => (
          <DrawerItem
            key={item.name}
            label={item.label}
            icon={({ color }) => <DrawerIcon name={item.icon as any} color={color} />}
            onPress={() => handleItemPress(item.name)}
            activeTintColor={Colors[colorScheme ?? 'light'].tint}
            inactiveTintColor={Colors[colorScheme ?? 'light'].tabIconDefault}
          />
        ))}
      </View>
      
      {/* Conversation List - Always visible and scrollable */}
      <View style={{ flex: 1, marginTop: 16 }}>
        <ConversationList
          onConversationSelect={handleConversationSelect}
          activeConversationId={null} // TODO: Pass current conversation ID
        />
      </View>
    </View>
  );
}

// Custom hamburger menu button - clean design
function HamburgerButton() {
  const navigation = useNavigation();
  const colorScheme = useColorScheme();
  
  const handlePress = () => {
    try {
      navigation.dispatch(DrawerActions.toggleDrawer());
    } catch (error) {
      console.log('Drawer toggle not available on this platform');
    }
  };
  
  return (
    <TouchableOpacity
      onPress={handlePress}
      style={{
        paddingHorizontal: 16,
        paddingVertical: 12,
        marginLeft: 4,
        borderRadius: 8,
        backgroundColor: 'rgba(0,122,255,0.1)',
        minWidth: 44,
        minHeight: 44,
        justifyContent: 'center',
        alignItems: 'center',
      }}
      activeOpacity={0.7}
      accessible={true}
      accessibilityLabel="Open navigation menu"
      accessibilityRole="button"
    >
      <FontAwesome 
        name="bars" 
        size={20} 
        color={Colors[colorScheme ?? 'light'].tint} 
      />
    </TouchableOpacity>
  );
}


export default function DrawerLayout() {
  const colorScheme = useColorScheme();
  const drawerWidth = 280;
  
  return (
    <View style={{ flex: 1 }}>
      <Drawer
        drawerContent={(props) => <CustomDrawerContent {...props} />}
        screenOptions={{
          drawerActiveTintColor: Colors[colorScheme ?? 'light'].tint,
          drawerInactiveTintColor: Colors[colorScheme ?? 'light'].tabIconDefault,
          drawerStyle: {
            backgroundColor: Colors[colorScheme ?? 'light'].background,
            width: drawerWidth,
          },
          sceneContainerStyle: Platform.OS === 'web' ? {
            marginLeft: drawerWidth,
            overflow: 'visible',
          } : undefined,
          headerStyle: {
            backgroundColor: Colors[colorScheme ?? 'light'].background,
          },
          headerTintColor: Colors[colorScheme ?? 'light'].text,
          headerTitleStyle: {
            fontWeight: '600',
            fontSize: 18,
          },
          swipeEnabled: true,
          drawerHideStatusBarOnOpen: false,
          drawerType: Platform.OS === 'web' ? 'permanent' : 'slide',
          overlayColor: Platform.OS === 'web' ? 'transparent' : 'rgba(0,0,0,0.5)',
        }}
      >
        <Drawer.Screen
          name="chat"
          options={{
            title: 'Chat',
            drawerIcon: ({ color }) => <DrawerIcon name="comment" color={color} />,
            headerTitle: 'Life² Chat',
            headerLeft: () => <HamburgerButton />,
          }}
        />
        <Drawer.Screen
          name="pillars"
          options={{
            title: 'Pillars',
            drawerIcon: ({ color }) => <DrawerIcon name="th-large" color={color} />,
            headerTitle: 'Life Pillars',
            headerLeft: () => <HamburgerButton />,
          }}
        />
        <Drawer.Screen
          name="nutrition"
          options={{
            title: 'Nutrition',
            drawerIcon: ({ color }) => <DrawerIcon name="cutlery" color={color} />,
            headerTitle: 'Nutrition Tracker',
            headerLeft: () => <HamburgerButton />,
          }}
        />
        <Drawer.Screen
          name="workout"
          options={{
            title: 'Workout',
            drawerIcon: ({ color }) => <DrawerIcon name="trophy" color={color} />,
            headerTitle: 'Workout Center',
            headerLeft: () => <HamburgerButton />,
          }}
        />
        <Drawer.Screen
          name="sleep"
          options={{
            title: 'Sleep',
            drawerIcon: ({ color }) => <DrawerIcon name="moon-o" color={color} />,
            headerTitle: 'Sleep Tracking',
            headerLeft: () => <HamburgerButton />,
          }}
        />
        <Drawer.Screen
          name="bio-optimization"
          options={{
            title: 'Bio Optimization',
            drawerIcon: ({ color }) => <DrawerIcon name="heartbeat" color={color} />,
            headerTitle: 'Bio Optimization',
            headerLeft: () => <HamburgerButton />,
          }}
        />
        <Drawer.Screen
          name="tests"
          options={{
            title: 'Tests',
            drawerIcon: ({ color }) => <DrawerIcon name="flask" color={color} />,
            headerTitle: 'Test Suite',
            headerLeft: () => <HamburgerButton />,
          }}
        />
        <Drawer.Screen
          name="settings"
          options={{
            title: 'Settings',
            drawerIcon: ({ color }) => <DrawerIcon name="cog" color={color} />,
            headerTitle: 'App Settings',
            headerLeft: () => <HamburgerButton />,
          }}
        />
        <Drawer.Screen
          name="photogallery"
          options={{
            title: 'Photo Gallery',
            drawerIcon: ({ color }) => <DrawerIcon name="photo" color={color} />,
            headerTitle: 'Photo Gallery',
            headerLeft: () => <HamburgerButton />,
          }}
        />
      </Drawer>
    </View>
  );
}