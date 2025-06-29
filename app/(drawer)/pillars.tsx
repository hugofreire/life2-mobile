import { StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { Text, View } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

interface Pillar {
  id: string;
  name: string;
  icon: string;
  color: string;
  isPremium: boolean;
  route: string;
}

const pillars: Pillar[] = [
  { id: '1', name: 'Sleep', icon: 'moon-o', color: '#5B9BD5', isPremium: false, route: '/sleep' },
  { id: '2', name: 'Exercise', icon: 'heartbeat', color: '#90C695', isPremium: false, route: '/exercise' },
  { id: '3', name: 'Nutrition', icon: 'cutlery', color: '#F4A460', isPremium: false, route: '/nutrition' },
  { id: '4', name: 'Emotional Health', icon: 'smile-o', color: '#9370DB', isPremium: true, route: '/emotional-health' },
  { id: '5', name: 'Bio-Optimization', icon: 'flask', color: '#FF6B6B', isPremium: true, route: '/bio-optimization' },
];

export default function PillarsScreen() {
  const router = useRouter();

  const handlePillarPress = (pillar: Pillar) => {
    if (pillar.route === '/sleep') {
      router.push('/sleep');
    } else if (pillar.route === '/exercise') {
      router.push('/workout-program');
    } else if (pillar.route === '/nutrition') {
      router.push('/nutrition');
    } else if (pillar.route === '/bio-optimization') {
      router.push('/bio-optimization');
    } else if (pillar.isPremium) {
      Alert.alert('Premium Feature', 'This feature is available for premium members only.');
    } else {
      Alert.alert('Coming Soon', `${pillar.name} feature will be available soon.`);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Life² Pillars</Text>
        <Text style={styles.subtitle}>Elevate Your Existence</Text>
      </View>

      <View style={styles.pillarsContainer}>
        {pillars.map((pillar) => (
          <TouchableOpacity
            key={pillar.id}
            style={[styles.pillarCard, { borderColor: pillar.color }]}
            onPress={() => handlePillarPress(pillar)}
            activeOpacity={0.8}
          >
            <View style={[styles.iconContainer, { backgroundColor: pillar.color + '20' }]}>
              <FontAwesome name={pillar.icon as any} size={32} color={pillar.color} />
            </View>
            <Text style={styles.pillarName}>{pillar.name}</Text>
            {pillar.isPremium && (
              <View style={styles.premiumBadge}>
                <FontAwesome name="star" size={12} color="#FFD700" />
                <Text style={styles.premiumText}>Premium</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
  },
  pillarsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  pillarCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  pillarName: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFD700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  premiumText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: 'white',
    marginLeft: 4,
  },
});
