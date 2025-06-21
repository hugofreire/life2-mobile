import { StyleSheet, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

interface SleepEntry {
  id: string;
  date: string;
  bedtime: string;
  wakeTime: string;
  duration: number;
  isSelected?: boolean;
}

const mockSleepData: SleepEntry[] = [
  { id: '1', date: 'Tue 17 Jun', bedtime: '23:14', wakeTime: '06:46', duration: 7.53, isSelected: true },
  { id: '2', date: 'Mon 16 Jun', bedtime: '22:56', wakeTime: '06:27', duration: 7.52 },
  { id: '3', date: 'Sun 15 Jun', bedtime: '23:34', wakeTime: '07:18', duration: 7.73 },
  { id: '4', date: 'Sat 14 Jun', bedtime: '23:11', wakeTime: '06:35', duration: 7.4 },
  { id: '5', date: 'Fri 13 Jun', bedtime: '23:45', wakeTime: '06:15', duration: 6.5 },
  { id: '6', date: 'Thu 12 Jun', bedtime: '00:10', wakeTime: '06:30', duration: 6.33 },
  { id: '7', date: 'Wed 11 Jun', bedtime: '23:30', wakeTime: '07:00', duration: 7.5 },
];

const chartData = [7.5, 6.33, 6.5, 7.4, 7.73, 7.52, 7.53];
const targetHours = 7;

export default function SleepScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  const currentSleep = mockSleepData[0];
  const hours = Math.floor(currentSleep.duration);
  const minutes = Math.round((currentSleep.duration - hours) * 60);
  const vsTarget = currentSleep.duration - targetHours;
  const vsTargetMinutes = Math.round(Math.abs(vsTarget) * 60);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome name="arrow-left" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Sleep Tracking</Text>
      </View>

      <View style={[styles.mainCard, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
        <View style={styles.durationSection}>
          <Text style={styles.durationText}>{hours} h {minutes} m</Text>
          <View style={[styles.targetBadge, vsTarget >= 0 ? styles.targetPositive : styles.targetNegative]}>
            <FontAwesome name={vsTarget >= 0 ? "arrow-up" : "arrow-down"} size={12} color="white" />
            <Text style={styles.targetText}>
              {vsTarget >= 0 ? '+' : '-'}{vsTargetMinutes} m vs target
            </Text>
          </View>
        </View>

        <View style={styles.chartSection}>
          <View style={styles.chartContainer}>
            {chartData.map((value, index) => {
              const barHeight = (value / 9) * 120;
              return (
                <View key={index} style={styles.barWrapper}>
                  <View
                    style={[
                      styles.bar,
                      { height: barHeight },
                      index === chartData.length - 1 && styles.activeBar
                    ]}
                  />
                  <Text style={styles.barLabel}>{Math.floor(value)}</Text>
                </View>
              );
            })}
            <View style={[styles.targetLine, { bottom: (targetHours / 9) * 120 + 30 }]} />
          </View>
        </View>

        <View style={styles.sleepLogSection}>
          <Text style={styles.sectionTitle}>Sleep Log</Text>
          {mockSleepData.slice(0, 4).map((entry) => (
            <TouchableOpacity
              key={entry.id}
              style={[
                styles.sleepEntry, 
                entry.isSelected && [styles.selectedEntry, { backgroundColor: backgroundColor === '#000' ? '#2c2c2e' : '#E3F2FD' }]
              ]}
            >
              <View style={styles.entryLeft}>
                {entry.isSelected && <FontAwesome name="calendar" size={16} color="#5B9BD5" style={styles.calendarIcon} />}
                <Text style={styles.entryDate}>{entry.date}</Text>
              </View>
              <Text style={styles.entryTime}>{entry.bedtime} → {entry.wakeTime}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.addButton}>
          <FontAwesome name="plus" size={20} color="white" />
          <Text style={styles.addButtonText}>Add Night</Text>
        </TouchableOpacity>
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: 'white',
  },
  backButton: {
    padding: 10,
    marginRight: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  mainCard: {
    margin: 20,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  durationSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  durationText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 10,
  },
  targetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  targetPositive: {
    backgroundColor: '#90C695',
  },
  targetNegative: {
    backgroundColor: '#FF6B6B',
  },
  targetText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  chartSection: {
    marginBottom: 30,
  },
  chartContainer: {
    height: 150,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    position: 'relative',
  },
  barWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  bar: {
    width: 30,
    backgroundColor: '#E3F2FD',
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    marginBottom: 5,
  },
  activeBar: {
    backgroundColor: '#5B9BD5',
  },
  barLabel: {
    fontSize: 12,
    color: '#666',
  },
  targetLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#90C695',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#90C695',
  },
  sleepLogSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 15,
  },
  sleepEntry: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginBottom: 5,
    borderRadius: 10,
  },
  selectedEntry: {
    // backgroundColor handled dynamically
  },
  entryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  calendarIcon: {
    marginRight: 8,
  },
  entryDate: {
    fontSize: 16,
    color: '#333',
  },
  entryTime: {
    fontSize: 14,
    color: '#666',
  },
  addButton: {
    backgroundColor: '#5B9BD5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 25,
    marginTop: 10,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 10,
  },
});