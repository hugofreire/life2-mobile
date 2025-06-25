import { StyleSheet, ScrollView, TouchableOpacity, Dimensions, Platform, Alert } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useHealthKit, SleepEntry } from '@/hooks/useHealthKit';
import { useEffect, useState } from 'react';

const { width } = Dimensions.get('window');


const mockSleepData: SleepEntry[] = [
  { id: '1', date: 'Tue 17 Jun', bedtime: '23:14', wakeTime: '06:46', duration: 7.53, isSelected: true },
  { id: '2', date: 'Mon 16 Jun', bedtime: '22:56', wakeTime: '06:27', duration: 7.52 },
  { id: '3', date: 'Sun 15 Jun', bedtime: '23:34', wakeTime: '07:18', duration: 7.73 },
  { id: '4', date: 'Sat 14 Jun', bedtime: '23:11', wakeTime: '06:35', duration: 7.4 },
  { id: '5', date: 'Fri 13 Jun', bedtime: '23:45', wakeTime: '06:15', duration: 6.5 },
  { id: '6', date: 'Thu 12 Jun', bedtime: '00:10', wakeTime: '06:30', duration: 6.33 },
  { id: '7', date: 'Wed 11 Jun', bedtime: '23:30', wakeTime: '07:00', duration: 7.5 },
];

const targetHours = 7;

export default function SleepScreen() {
  const backgroundColor = useThemeColor({}, 'background');
  const { isAvailable, isAuthorized, sleepData, loading, error, requestPermissions, fetchSleepData } = useHealthKit();
  const [displayData, setDisplayData] = useState<SleepEntry[]>(mockSleepData);
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);

  useEffect(() => {
    console.log('Sleep screen - Platform:', Platform.OS, 'isAvailable:', isAvailable, 'isAuthorized:', isAuthorized);
    
    if (Platform.OS === 'ios' && isAvailable) {
      if (isAuthorized) {
        console.log('Fetching HealthKit sleep data...');
        fetchSleepData().then(data => {
          console.log('HealthKit data received:', data.length, 'entries');
          if (data.length > 0) {
            setDisplayData(data);
          }
        });
      } else {
        console.log('HealthKit not authorized, showing permission prompt');
        setShowPermissionPrompt(true);
      }
    } else {
      console.log('HealthKit not available - using mock data');
    }
  }, [isAvailable, isAuthorized]);

  useEffect(() => {
    if (sleepData.length > 0) {
      setDisplayData(sleepData);
    }
  }, [sleepData]);

  const handleRequestPermissions = async () => {
    const granted = await requestPermissions();
    if (granted) {
      const data = await fetchSleepData();
      if (data.length > 0) {
        setDisplayData(data);
      }
      setShowPermissionPrompt(false);
    } else {
      Alert.alert(
        'HealthKit Permission',
        'Sleep data access was denied. You can enable it in Settings > Health > Data Access & Devices.',
        [{ text: 'OK' }]
      );
    }
  };

  const currentSleep = displayData[0];
  const hours = Math.floor(currentSleep.duration);
  const minutes = Math.round((currentSleep.duration - hours) * 60);
  const vsTarget = currentSleep.duration - targetHours;
  const vsTargetMinutes = Math.round(Math.abs(vsTarget) * 60);
  
  // Generate chart data from current display data
  const chartData = displayData.slice(0, 7).reverse().map(entry => entry.duration);

  return (
    <ScrollView style={[styles.container, { backgroundColor }]}>
      <View style={styles.content}>
        {/* HealthKit Permission Prompt for iOS */}
        {Platform.OS === 'ios' && isAvailable && showPermissionPrompt && (
          <View style={styles.permissionPrompt}>
            <Text style={styles.permissionTitle}>📱 Load Real Sleep Data</Text>
            <Text style={styles.permissionText}>
              Allow access to your HealthKit sleep data to see your actual sleep patterns
            </Text>
            <TouchableOpacity style={styles.permissionButton} onPress={handleRequestPermissions}>
              <Text style={styles.permissionButtonText}>Enable HealthKit</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Data Source Indicator */}
        <View style={styles.dataSourceIndicator}>
          <FontAwesome 
            name={Platform.OS === 'ios' && isAvailable && isAuthorized ? "heart" : "database"} 
            size={12} 
            color={Platform.OS === 'ios' && isAvailable && isAuthorized ? "#FF6B6B" : "#666"} 
          />
          <Text style={styles.dataSourceText}>
            {Platform.OS === 'ios' && isAvailable && isAuthorized ? "HealthKit Data" : 
             Platform.OS === 'ios' && isAvailable ? "Sample Data (Awaiting Permission)" :
             Platform.OS === 'ios' ? "Sample Data (HealthKit Unavailable)" :
             "Sample Data (Demo Mode)"}
          </Text>
          {loading && <Text style={styles.loadingText}> Loading...</Text>}
        </View>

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
          {displayData.slice(0, 4).map((entry) => (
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
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  permissionPrompt: {
    backgroundColor: '#E3F2FD',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#5B9BD5',
  },
  permissionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  permissionText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  permissionButton: {
    backgroundColor: '#5B9BD5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  permissionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  dataSourceIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    padding: 8,
  },
  dataSourceText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 6,
    fontWeight: '500',
  },
  loadingText: {
    fontSize: 12,
    color: '#5B9BD5',
    fontStyle: 'italic',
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