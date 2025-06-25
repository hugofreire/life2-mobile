import { useState, useEffect } from 'react';
import { Platform } from 'react-native';

// Conditional import for iOS only
let AppleHealthKit: any;
let HealthKitPermissions: any;

if (Platform.OS === 'ios') {
  try {
    const RNHealthModule = require('react-native-health');
    console.log('RNHealthModule structure:', Object.keys(RNHealthModule));
    console.log('RNHealthModule.default:', Object.keys(RNHealthModule.default || {}));
    console.log('RNHealthModule itself:', typeof RNHealthModule);
    
    // Try different import patterns
    AppleHealthKit = RNHealthModule.default || RNHealthModule.AppleHealthKit || RNHealthModule;
    HealthKitPermissions = RNHealthModule.HealthKitPermissions;
    
    console.log('react-native-health imported successfully');
    console.log('AppleHealthKit available:', !!AppleHealthKit);
    console.log('AppleHealthKit type:', typeof AppleHealthKit);
    console.log('AppleHealthKit methods:', AppleHealthKit ? Object.keys(AppleHealthKit).slice(0, 10) : 'none');
    
    // Check if we can access specific methods
    console.log('Has isAvailable?:', typeof AppleHealthKit?.isAvailable);
    console.log('Has initHealthKit?:', typeof AppleHealthKit?.initHealthKit);
    console.log('Has Constants?:', typeof AppleHealthKit?.Constants);
  } catch (error) {
    console.warn('react-native-health not available:', error);
  }
}

export interface SleepEntry {
  id: string;
  date: string;
  bedtime: string;
  wakeTime: string;
  duration: number;
  isSelected?: boolean;
}

export const useHealthKit = () => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [sleepData, setSleepData] = useState<SleepEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Define HealthKit permissions (with fallback for web/simulator)
  const permissions: any = {
    permissions: {
      read: AppleHealthKit?.Constants?.Permissions?.SleepAnalysis ? [AppleHealthKit.Constants.Permissions.SleepAnalysis] : [],
      write: [],
    },
  };

  useEffect(() => {
    checkHealthKitAvailability();
  }, []);

  const checkHealthKitAvailability = async () => {
    if (Platform.OS !== 'ios' || !AppleHealthKit) {
      console.log('HealthKit not available - not iOS or module not loaded');
      setIsAvailable(false);
      return;
    }

    try {
      // Check if HealthKit methods are available
      if (!AppleHealthKit.isAvailable) {
        console.log('HealthKit methods not available - development environment');
        setIsAvailable(false);
        return;
      }

      // react-native-health requires a callback for isAvailable
      AppleHealthKit.isAvailable((error: any, isAvailable: boolean) => {
        console.log('HealthKit device availability:', isAvailable, error ? `Error: ${error}` : '');
        
        if (error || !isAvailable) {
          console.log('HealthKit not available on this device:', error);
          setIsAvailable(false);
          return;
        }

        // HealthKit is available, now initialize
        console.log('Initializing HealthKit with permissions:', permissions);
        AppleHealthKit.initHealthKit(permissions, (initError: string) => {
          if (initError) {
            console.log('HealthKit init error:', initError);
            setError('HealthKit initialization failed: ' + initError);
            setIsAvailable(false);
          } else {
            console.log('HealthKit initialized successfully');
            setIsAvailable(true);
            checkAuthorizationStatus();
          }
        });
      });
    } catch (err) {
      console.error('HealthKit availability check failed:', err);
      setError('Failed to check HealthKit availability: ' + err);
      setIsAvailable(false);
    }
  };

  const checkAuthorizationStatus = () => {
    if (Platform.OS !== 'ios' || !AppleHealthKit) return;

    AppleHealthKit.getAuthStatus(permissions, (err: string, results: any) => {
      if (err) {
        console.log('HealthKit auth status error:', err);
        setIsAuthorized(false);
      } else {
        console.log('HealthKit auth status:', results);
        // If SleepAnalysis permission is granted
        const sleepPermission = AppleHealthKit?.Constants?.Permissions?.SleepAnalysis;
        setIsAuthorized(sleepPermission && results[sleepPermission] === 2);
      }
    });
  };

  const requestPermissions = async () => {
    if (Platform.OS !== 'ios' || !isAvailable || !AppleHealthKit) {
      return false;
    }

    return new Promise<boolean>((resolve) => {
      setLoading(true);
      
      AppleHealthKit.initHealthKit(permissions, (error: string) => {
        setLoading(false);
        
        if (error) {
          console.log('HealthKit permission request error:', error);
          setError('Failed to request HealthKit permissions');
          resolve(false);
        } else {
          console.log('HealthKit permissions granted');
          setIsAuthorized(true);
          resolve(true);
        }
      });
    });
  };

  const fetchSleepData = async (days: number = 7): Promise<SleepEntry[]> => {
    if (Platform.OS !== 'ios' || !isAvailable || !isAuthorized || !AppleHealthKit) {
      return [];
    }

    return new Promise((resolve) => {
      setLoading(true);
      setError(null);

      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);

      const options = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      };

      AppleHealthKit.getSleepSamples(options, (err: string, results: any[]) => {
        setLoading(false);
        
        if (err) {
          console.error('Failed to fetch sleep data:', err);
          setError('Failed to fetch sleep data from HealthKit');
          resolve([]);
        } else {
          console.log('Sleep data fetched:', results);
          const sleepSessions = processSleepSamples(results);
          setSleepData(sleepSessions);
          resolve(sleepSessions);
        }
      });
    });
  };

  const processSleepSamples = (samples: any[]): SleepEntry[] => {
    if (!samples || samples.length === 0) return [];

    // Group samples by date (focusing on in-bed or asleep samples)
    const sessionsByDate = new Map<string, any[]>();
    
    samples.forEach(sample => {
      // Only process "inBed" or "asleep" samples, ignore "awake" during sleep
      if (sample.value === 'ASLEEP' || sample.value === 'INBED') {
        const date = new Date(sample.startDate).toDateString();
        if (!sessionsByDate.has(date)) {
          sessionsByDate.set(date, []);
        }
        sessionsByDate.get(date)!.push(sample);
      }
    });

    // Convert to SleepEntry format
    const sleepEntries: SleepEntry[] = [];
    
    sessionsByDate.forEach((sessions, dateString) => {
      if (sessions.length === 0) return;
      
      // Find the longest sleep session for the day
      const mainSession = sessions.reduce((longest, current) => {
        const currentDuration = new Date(current.endDate).getTime() - new Date(current.startDate).getTime();
        const longestDuration = new Date(longest.endDate).getTime() - new Date(longest.startDate).getTime();
        return currentDuration > longestDuration ? current : longest;
      });

      const startTime = new Date(mainSession.startDate);
      const endTime = new Date(mainSession.endDate);
      const duration = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60); // hours

      const entry: SleepEntry = {
        id: `healthkit-${startTime.getTime()}`,
        date: formatDateString(startTime),
        bedtime: formatTime(startTime),
        wakeTime: formatTime(endTime),
        duration: Math.round(duration * 100) / 100, // Round to 2 decimal places
        isSelected: sleepEntries.length === 0, // Mark first (most recent) as selected
      };

      sleepEntries.unshift(entry); // Add to beginning for most recent first
    });

    return sleepEntries.slice(0, 7); // Return last 7 days
  };

  const formatDateString = (date: Date): string => {
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'short', 
      day: 'numeric', 
      month: 'short' 
    };
    return date.toLocaleDateString('en-US', options);
  };

  const formatTime = (date: Date): string => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  return {
    isAvailable: isAvailable && Platform.OS === 'ios',
    isAuthorized,
    sleepData,
    loading,
    error,
    requestPermissions,
    fetchSleepData,
  };
};