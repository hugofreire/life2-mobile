import { StyleSheet, ScrollView, TouchableOpacity, Dimensions, Platform, Alert } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useHealthKit, SleepEntry, SleepStageData } from '@/hooks/useHealthKit';
import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

// Debug logging control - set to false to disable verbose logs
const ENABLE_VERBOSE_LOGS = false;


const mockSleepData: SleepEntry[] = [
  { 
    id: '1', 
    date: 'Tue 17 Jun', 
    bedtime: '23:14', 
    wakeTime: '06:46', 
    duration: 7.53, 
    isSelected: true,
    stages: { deep: 1.2, rem: 1.8, core: 3.5, awake: 0.5 }
  },
  { 
    id: '2', 
    date: 'Mon 16 Jun', 
    bedtime: '22:56', 
    wakeTime: '06:27', 
    duration: 7.52,
    stages: { deep: 1.5, rem: 1.5, core: 3.8, awake: 0.3 }
  },
  { 
    id: '3', 
    date: 'Sun 15 Jun', 
    bedtime: '23:34', 
    wakeTime: '07:18', 
    duration: 7.73,
    stages: { deep: 1.3, rem: 2.0, core: 3.9, awake: 0.2 }
  },
  { 
    id: '4', 
    date: 'Sat 14 Jun', 
    bedtime: '23:11', 
    wakeTime: '06:35', 
    duration: 7.4,
    stages: { deep: 1.1, rem: 1.7, core: 3.6, awake: 0.4 }
  },
  { 
    id: '5', 
    date: 'Fri 13 Jun', 
    bedtime: '23:45', 
    wakeTime: '06:15', 
    duration: 6.5,
    stages: { deep: 0.9, rem: 1.4, core: 3.2, awake: 0.5 }
  },
  { 
    id: '6', 
    date: 'Thu 12 Jun', 
    bedtime: '00:10', 
    wakeTime: '06:30', 
    duration: 6.33,
    stages: { deep: 0.8, rem: 1.3, core: 3.1, awake: 0.6 }
  },
  { 
    id: '7', 
    date: 'Wed 11 Jun', 
    bedtime: '23:30', 
    wakeTime: '07:00', 
    duration: 7.5,
    stages: { deep: 1.4, rem: 1.9, core: 3.5, awake: 0.3 }
  },
];

const targetHours = 7;

export default function SleepScreen() {
  const backgroundColor = useThemeColor({}, 'background');
  const { isAvailable, isAuthorized, sleepData, loading, error, hasRequestedPermissions, requestPermissions, fetchSleepData } = useHealthKit();
  const [displayData, setDisplayData] = useState<SleepEntry[]>(mockSleepData);
  const [showPermissionPrompt, setShowPermissionPrompt] = useState(false);

  useEffect(() => {
    if (ENABLE_VERBOSE_LOGS) {
      console.log('Sleep screen - Platform:', Platform.OS, 'isAvailable:', isAvailable, 'isAuthorized:', isAuthorized, 'hasRequestedPermissions:', hasRequestedPermissions);
    }
    
    if (Platform.OS === 'ios' && isAvailable) {
      if (isAuthorized) {
        if (ENABLE_VERBOSE_LOGS) {
          console.log('Fetching HealthKit sleep data...');
        }
        setShowPermissionPrompt(false);
        fetchSleepData().then(data => {
          if (ENABLE_VERBOSE_LOGS) {
            console.log('HealthKit data received:', data.length, 'entries');
            console.log('🛏️ HealthKit Sleep Data JSON:', JSON.stringify(data, null, 2));
          }
          if (data.length > 0) {
            setDisplayData(data);
          }
        });
      } else if (!hasRequestedPermissions) {
        if (ENABLE_VERBOSE_LOGS) {
          console.log('HealthKit not authorized and no permissions requested yet, showing permission prompt');
        }
        setShowPermissionPrompt(true);
      } else {
        if (ENABLE_VERBOSE_LOGS) {
          console.log('HealthKit permissions were requested but denied, hiding prompt');
        }
        setShowPermissionPrompt(false);
      }
    } else {
      if (ENABLE_VERBOSE_LOGS) {
        console.log('HealthKit not available - using mock data');
      }
      setShowPermissionPrompt(false);
    }
  }, [isAvailable, isAuthorized, hasRequestedPermissions]);

  useEffect(() => {
    if (sleepData.length > 0) {
      if (ENABLE_VERBOSE_LOGS) {
        console.log('🛏️ Sleep Data JSON:', JSON.stringify(sleepData, null, 2));
      }
      setDisplayData(sleepData);
    }
  }, [sleepData]);

  const handleRequestPermissions = () => {
    // Hide the prompt immediately and start the permission request.
    // The `useEffect` above will automatically handle the result when the `isAuthorized` state changes.
    setShowPermissionPrompt(false);
    requestPermissions();
  };

  const currentSleep = displayData[0];
  const hours = Math.floor(currentSleep.duration);
  const minutes = Math.round((currentSleep.duration - hours) * 60);
  const vsTarget = currentSleep.duration - targetHours;
  const vsTargetMinutes = Math.round(Math.abs(vsTarget) * 60);

  // Generate separate arrays for bar graph and list to avoid mutation
  const chartDataForBars = displayData.slice(0, 7).reverse(); // Oldest to newest for bar graph
  const listData = displayData.slice(0, 4); // Newest to oldest for list

  // Function to serialize current sleep context for AI chat
  const createSleepContextJSON = () => {
    const last7Days = chartDataForBars.slice(-7);
    const averageDuration = last7Days.reduce((sum, entry) => sum + entry.duration, 0) / last7Days.length;
    const hasStageData = displayData.some(entry => entry.stages);
    
    const sleepContext = {
      metadata: {
        timestamp: new Date().toISOString(),
        dataSource: Platform.OS === 'ios' && isAvailable && isAuthorized ? 'HealthKit' : 'Sample Data',
        targetSleepHours: targetHours,
        hasStageData: hasStageData
      },
      currentNight: {
        date: currentSleep.date,
        duration: {
          hours: hours,
          minutes: minutes,
          total: currentSleep.duration
        },
        schedule: {
          bedtime: currentSleep.bedtime,
          wakeTime: currentSleep.wakeTime
        },
        vsTarget: {
          difference: vsTarget,
          differenceMinutes: vsTargetMinutes,
          status: vsTarget >= 0 ? 'above' : 'below'
        },
        stages: currentSleep.stages ? {
          deep: `${currentSleep.stages.deep}h`,
          rem: `${currentSleep.stages.rem}h`,
          core: `${currentSleep.stages.core}h`,
          awake: `${currentSleep.stages.awake}h`
        } : null
      },
      weeklyPattern: {
        averageDuration: Math.round(averageDuration * 100) / 100,
        last7Days: last7Days.map(entry => ({
          date: entry.date,
          duration: entry.duration,
          bedtime: entry.bedtime,
          wakeTime: entry.wakeTime,
          stages: entry.stages ? {
            deep: entry.stages.deep,
            rem: entry.stages.rem,
            core: entry.stages.core,
            awake: entry.stages.awake
          } : null
        })),
        trend: {
          consistentBedtime: last7Days.every(entry => 
            Math.abs(new Date(`2000-01-01 ${entry.bedtime}`).getHours() - 
                    new Date(`2000-01-01 ${last7Days[0].bedtime}`).getHours()) <= 1
          ),
          meetingTarget: last7Days.filter(entry => entry.duration >= targetHours).length,
          totalNights: last7Days.length
        }
      },
      insights: {
        message: `Here's my current sleep data for analysis. I'm ${vsTarget >= 0 ? 'meeting' : 'missing'} my ${targetHours}h target by ${vsTargetMinutes} minutes. Please analyze my sleep patterns and provide personalized insights.`
      }
    };
    
    return sleepContext;
  };

  // Function to navigate to chat with sleep context
  const handleChatAboutSleep = async () => {
    try {
      const sleepContext = createSleepContextJSON();
      
      // Always log the sleep context structure for debugging
      console.log('🗣️ Sleep Context for Chat:', JSON.stringify(sleepContext, null, 2));
      
      const contextMessage = `Here's my current sleep data for analysis:\n\n\`\`\`json\n${JSON.stringify(sleepContext, null, 2)}\n\`\`\`\n\n${sleepContext.insights.message}`;
      
      console.log('💬 Storing pending chat message and navigating to chat...');
      
      // Store the initial message to be sent when chat loads
      await AsyncStorage.setItem('pendingChatMessage', contextMessage);
      
      // Add a flag to force fresh conversation creation
      await AsyncStorage.setItem('forceFreshConversation', 'true');
      
      console.log('💬 AsyncStorage set complete, navigating to chat...');
      
      // Navigate to chat with a timestamp to force fresh navigation
      const timestamp = Date.now();
      router.push(`/(drawer)/chat?fresh=${timestamp}`);
    } catch (error) {
      console.error('Error creating sleep context:', error);
      Alert.alert('Error', 'Failed to prepare sleep data for chat');
    }
  };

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
            {chartDataForBars.map((entry, index) => {
              const barHeight = (entry.duration / 9) * 120;
              const isActive = index === chartDataForBars.length - 1; // Last item is the newest
              
              return (
                <View key={index} style={styles.barWrapper}>
                  <View
                    style={[
                      styles.bar,
                      { height: barHeight },
                      isActive && styles.activeBar
                    ]}
                  >
                    {entry.stages && (
                      <>
                        {entry.stages.deep > 0 && (
                          <View 
                            style={[styles.stageSegment, styles.deepStage, { 
                              height: `${(entry.stages.deep / entry.duration) * 100}%` 
                            }]} 
                          />
                        )}
                        {entry.stages.rem > 0 && (
                          <View 
                            style={[styles.stageSegment, styles.remStage, { 
                              height: `${(entry.stages.rem / entry.duration) * 100}%` 
                            }]} 
                          />
                        )}
                        {entry.stages.core > 0 && (
                          <View 
                            style={[styles.stageSegment, styles.coreStage, { 
                              height: `${(entry.stages.core / entry.duration) * 100}%` 
                            }]} 
                          />
                        )}
                      </>
                    )}
                  </View>
                  <Text style={styles.barLabel}>{Math.floor(entry.duration)}</Text>
                  <Text style={styles.dateLabel}>{entry.date.split(' ').slice(1, 3).join(' ')}</Text>
                </View>
              );
            })}
            <View style={[styles.targetLine, { bottom: (targetHours / 9) * 120 + 30 }]} />
          </View>
          
          {/* Sleep Stage Legend */}
          {displayData.some(d => d.stages) && (
            <View style={styles.stageLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, styles.deepStage]} />
                <Text style={styles.legendText}>Deep</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, styles.remStage]} />
                <Text style={styles.legendText}>REM</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, styles.coreStage]} />
                <Text style={styles.legendText}>Core</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#E3F2FD' }]} />
                <Text style={styles.legendText}>Light</Text>
              </View>
            </View>
          )}
        </View>

        <View style={styles.sleepLogSection}>
          <Text style={styles.sectionTitle}>Sleep Log</Text>
          {listData.map((entry) => (
            <TouchableOpacity
              key={entry.id}
              style={[
                styles.sleepEntry, 
                entry.isSelected && [styles.selectedEntry, { backgroundColor: backgroundColor === '#000' ? '#2c2c2e' : '#E3F2FD' }]
              ]}
            >
              <View style={styles.entryContent}>
                <View style={styles.entryLeft}>
                  {entry.isSelected && <FontAwesome name="calendar" size={16} color="#5B9BD5" style={styles.calendarIcon} />}
                  <Text style={styles.entryDate}>{entry.date}</Text>
                </View>
                <Text style={styles.entryTime}>{entry.bedtime} → {entry.wakeTime}</Text>
              </View>
              {entry.stages && (
                <View style={styles.entryStagesBar}>
                  {entry.stages.deep > 0 && (
                    <View 
                      style={[styles.entryStageSegment, styles.deepStage, { 
                        width: `${(entry.stages.deep / entry.duration) * 100}%` 
                      }]} 
                    />
                  )}
                  {entry.stages.rem > 0 && (
                    <View 
                      style={[styles.entryStageSegment, styles.remStage, { 
                        width: `${(entry.stages.rem / entry.duration) * 100}%` 
                      }]} 
                    />
                  )}
                  {entry.stages.core > 0 && (
                    <View 
                      style={[styles.entryStageSegment, styles.coreStage, { 
                        width: `${(entry.stages.core / entry.duration) * 100}%` 
                      }]} 
                    />
                  )}
                  <View 
                    style={[styles.entryStageSegment, { 
                      backgroundColor: '#E3F2FD',
                      flex: 1
                    }]} 
                  />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.addButton} onPress={handleChatAboutSleep}>
          <FontAwesome name="comments" size={20} color="white" />
          <Text style={styles.addButtonText}>Chat about this</Text>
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
    overflow: 'hidden',
    flexDirection: 'column-reverse',
  },
  activeBar: {
    backgroundColor: '#5B9BD5',
  },
  stageSegment: {
    width: '100%',
    position: 'relative',
  },
  deepStage: {
    backgroundColor: '#4A148C', // Deep purple for deep sleep
  },
  remStage: {
    backgroundColor: '#7B1FA2', // Purple for REM sleep
  },
  coreStage: {
    backgroundColor: '#9C27B0', // Light purple for core sleep
  },
  stageLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 15,
    gap: 15,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
  barLabel: {
    fontSize: 12,
    color: '#666',
  },
  dateLabel: {
    fontSize: 10,
    color: '#999',
    marginTop: 2,
    textAlign: 'center',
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
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginBottom: 5,
    borderRadius: 10,
  },
  selectedEntry: {
    // backgroundColor handled dynamically
  },
  entryContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  entryStagesBar: {
    flexDirection: 'row',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 8,
    backgroundColor: '#F5F5F5',
  },
  entryStageSegment: {
    height: '100%',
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