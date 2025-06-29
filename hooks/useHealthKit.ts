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
    
    if (AppleHealthKit?.Constants) {
      console.log('Constants structure:', Object.keys(AppleHealthKit.Constants));
      if (AppleHealthKit.Constants.Permissions) {
        console.log('Permissions:', Object.keys(AppleHealthKit.Constants.Permissions));
        console.log('SleepAnalysis value:', AppleHealthKit.Constants.Permissions.SleepAnalysis);
        
        // Look for sleep-related permissions
        const sleepPerms = Object.keys(AppleHealthKit.Constants.Permissions).filter(p => 
          p.toLowerCase().includes('sleep')
        );
        console.log('Sleep-related permissions found:', sleepPerms);
        
        sleepPerms.forEach(perm => {
          console.log(`${perm}:`, AppleHealthKit.Constants.Permissions[perm]);
        });
        
        // Test all permissions to see what's authorized
        console.log('\n=== TESTING ALL AVAILABLE PERMISSIONS ===');
        const testAllPerms = {
          permissions: {
            read: Object.values(AppleHealthKit.Constants.Permissions).slice(0, 10), // Test first 10
            write: [],
          },
        };
        
        AppleHealthKit.getAuthStatus(testAllPerms, (err: string, results: any) => {
          if (!err && results.permissions?.read) {
            console.log('Authorization status for first 10 permissions:', results.permissions.read);
            const authorizedCount = results.permissions.read.filter((status: number) => status === 2).length;
            console.log(`Found ${authorizedCount} authorized permissions out of 10 tested`);
          }
        });
      }
    }
  } catch (error) {
    console.warn('react-native-health not available:', error);
  }
}

export interface SleepStageData {
  deep: number;
  rem: number;
  core: number;
  awake: number;
}

export interface SleepEntry {
  id: string;
  date: string;
  bedtime: string;
  wakeTime: string;
  duration: number;
  isSelected?: boolean;
  stages?: SleepStageData;
}

export const useHealthKit = () => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [sleepData, setSleepData] = useState<SleepEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasRequestedPermissions, setHasRequestedPermissions] = useState(false);

  // Define HealthKit permissions (with fallback for web/simulator)
  const sleepPermConst = AppleHealthKit?.Constants?.Permissions?.SleepAnalysis;
  const permissions: any = {
    permissions: {
      read: sleepPermConst ? [sleepPermConst] : [],
      write: sleepPermConst ? [sleepPermConst] : [], // request write as well – some OS versions require both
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
        console.log('HealthKit auth status FULL:', JSON.stringify(results, null, 2));
        
        // Check if permissions.read array contains value 2 (authorized)
        // Value meanings: 0 = Not determined, 1 = Denied, 2 = Authorized, 3 = Sharing denied
        let isAuth = false;
        
        if (results.permissions?.read && Array.isArray(results.permissions.read)) {
          isAuth = results.permissions.read.includes(2);
          console.log('Permission array:', results.permissions.read, 'Contains 2 (authorized):', isAuth);
        }
        
        // Also try direct property check as fallback
        const sleepPermission = AppleHealthKit?.Constants?.Permissions?.SleepAnalysis;
        if (!isAuth && sleepPermission && results[sleepPermission]) {
          isAuth = results[sleepPermission] === 2;
          console.log('Direct property check:', sleepPermission, '=', results[sleepPermission]);
        }
        
        console.log('Final authorization status:', isAuth);
        setIsAuthorized(isAuth);
      }
    });
  };

  const requestPermissions = () => {
    if (Platform.OS !== 'ios' || !isAvailable || !AppleHealthKit) {
      return;
    }

    setHasRequestedPermissions(true);
    setLoading(true);

    AppleHealthKit.initHealthKit(permissions, (error: string) => {
      setLoading(false);

      if (error) {
        console.log('HealthKit permission request error:', error);
        setError('Failed to request HealthKit permissions');
      } else {
        console.log('HealthKit permission dialog finished. Checking status...');
        // Re-check authorization status. This will trigger a state update.
        checkAuthorizationStatus();
      }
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

    // Group samples by date
    const sessionsByDate = new Map<string, any[]>();
    
    samples.forEach(sample => {
      const date = new Date(sample.startDate).toDateString();
      if (!sessionsByDate.has(date)) {
        sessionsByDate.set(date, []);
      }
      sessionsByDate.get(date)!.push(sample);
    });

    // Convert to SleepEntry format with stage data
    const sleepEntries: SleepEntry[] = [];
    
    // Sort dates in descending order (newest first)
    const sortedDates = Array.from(sessionsByDate.keys()).sort((a, b) => 
      new Date(b).getTime() - new Date(a).getTime()
    );
    
    sortedDates.forEach(dateString => {
      const sessions = sessionsByDate.get(dateString)!;
      if (sessions.length === 0) return;
      
      // Filter to get main sleep period (exclude short naps)
      const sleepSessions = sessions.filter(s => 
        s.value === 'ASLEEP' || s.value === 'INBED' || 
        s.value === 'DEEP' || s.value === 'REM' || s.value === 'CORE'
      );
      
      if (sleepSessions.length === 0) return;
      
      // Find overall sleep period boundaries
      let earliestStart = new Date(sleepSessions[0].startDate);
      let latestEnd = new Date(sleepSessions[0].endDate);
      
      sleepSessions.forEach(session => {
        const start = new Date(session.startDate);
        const end = new Date(session.endDate);
        if (start < earliestStart) earliestStart = start;
        if (end > latestEnd) latestEnd = end;
      });
      
      // Calculate total duration and stage durations
      const totalDuration = (latestEnd.getTime() - earliestStart.getTime()) / (1000 * 60 * 60); // hours
      
      // Calculate stage durations
      const stages: SleepStageData = {
        deep: 0,
        rem: 0,
        core: 0,
        awake: 0
      };
      
      sessions.forEach(session => {
        const durationHours = (new Date(session.endDate).getTime() - new Date(session.startDate).getTime()) / (1000 * 60 * 60);
        switch (session.value) {
          case 'DEEP':
            stages.deep += durationHours;
            break;
          case 'REM':
            stages.rem += durationHours;
            break;
          case 'CORE':
            stages.core += durationHours;
            break;
          case 'AWAKE':
            stages.awake += durationHours;
            break;
        }
      });
      
      // Round stage values
      stages.deep = Math.round(stages.deep * 100) / 100;
      stages.rem = Math.round(stages.rem * 100) / 100;
      stages.core = Math.round(stages.core * 100) / 100;
      stages.awake = Math.round(stages.awake * 100) / 100;

      const entry: SleepEntry = {
        id: `healthkit-${earliestStart.getTime()}`,
        date: formatDateString(earliestStart),
        bedtime: formatTime(earliestStart),
        wakeTime: formatTime(latestEnd),
        duration: Math.round(totalDuration * 100) / 100,
        isSelected: sleepEntries.length === 0,
        stages: (stages.deep > 0 || stages.rem > 0 || stages.core > 0) ? stages : undefined
      };

      sleepEntries.push(entry); // Push since we're already processing in descending order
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
    hasRequestedPermissions,
    requestPermissions,
    fetchSleepData,
  };
};