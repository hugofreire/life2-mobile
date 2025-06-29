import { StyleSheet, ScrollView, TouchableOpacity, View as RNView, ActivityIndicator, Alert } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import CircularProgress from '@/components/CircularProgress';
import { supplementApi, Supplement } from '@/services/supplementApi';

// Keep the old interface for backward compatibility with mock data
interface MockSupplement {
  id: string;
  name: string;
  dosage: string;
  taken: boolean;
}

interface TimeSection {
  id: string;
  title: string;
  icon: string;
  iconColor: string;
  subtitle: string;
  supplements: MockSupplement[];
}

// MOCK DATA - This will be removed once real API integration is complete
const mockSupplementData: TimeSection[] = [
  {
    id: 'morning',
    title: 'Morning',
    icon: 'sun-o',
    iconColor: '#FFD700',
    subtitle: '(with breakfast)',
    supplements: [
      { id: '1', name: 'Vitamin D3', dosage: '400 IU', taken: true },
      { id: '2', name: 'Omega-3', dosage: '2 caps', taken: false },
    ],
  },
  {
    id: 'afternoon',
    title: 'Afternoon',
    icon: 'clock-o',
    iconColor: '#9370DB',
    subtitle: '(after lunch)',
    supplements: [
      { id: '3', name: 'Magnesium Glycinate', dosage: '400 mg', taken: false },
    ],
  },
  {
    id: 'evening',
    title: 'Evening',
    icon: 'moon-o',
    iconColor: '#4682B4',
    subtitle: '(before bed)',
    supplements: [
      { id: '4', name: 'Ashwagandha', dosage: '300 mg', taken: false },
      { id: '5', name: 'Melatonin', dosage: '1 mg', taken: false },
    ],
  },
];

export default function BioOptimizationScreen() {
  const router = useRouter();
  const backgroundColor = useThemeColor({}, 'background');
  
  // State management
  const [supplements, setSupplements] = useState<Supplement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useMockData, setUseMockData] = useState(false);
  const [sections, setSections] = useState<TimeSection[]>(mockSupplementData);

  // Fetch supplements from API
  const fetchSupplements = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await supplementApi.listSupplements();
      setSupplements(data);
      setUseMockData(false);
    } catch (err) {
      console.error('Failed to fetch supplements:', err);
      setError('Failed to load supplements');
      setUseMockData(true); // Fallback to mock data
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSupplements();
  }, []);

  const toggleSupplement = (sectionId: string, supplementId: string) => {
    setSections(prev => 
      prev.map(section => 
        section.id === sectionId 
          ? {
              ...section,
              supplements: section.supplements.map(supplement =>
                supplement.id === supplementId
                  ? { ...supplement, taken: !supplement.taken }
                  : supplement
              )
            }
          : section
      )
    );
  };

  const getTotalProgress = () => {
    if (useMockData) {
      const totalSupplements = sections.reduce((total, section) => total + section.supplements.length, 0);
      const takenSupplements = sections.reduce((total, section) => 
        total + section.supplements.filter(supplement => supplement.taken).length, 0
      );
      return totalSupplements > 0 ? (takenSupplements / totalSupplements) * 100 : 0;
    }
    // For real data, we'll show 100% since this is a static list, not a daily tracker
    return supplements.length > 0 ? 100 : 0;
  };

  const formatSupplementProtocol = (supplement: Supplement) => {
    const parts = [];
    if (supplement.dosage) parts.push(supplement.dosage);
    if (supplement.unit) parts.push(supplement.unit);
    if (supplement.frequency) parts.push(supplement.frequency);
    return parts.join(' ');
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <FontAwesome name="arrow-left" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.todayText}>{useMockData ? 'Mock Data' : 'Protocol'}</Text>
          <TouchableOpacity style={styles.menuButton}>
            <FontAwesome name="ellipsis-v" size={20} color="#333" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.titleContainer}>
          <Text style={styles.mainTitle}>Supplements</Text>
          {useMockData && (
            <View style={styles.mockBadge}>
              <Text style={styles.mockBadgeText}>DEMO MODE</Text>
            </View>
          )}
        </View>
        
        <View style={styles.progressContainer}>
          {loading ? (
            <ActivityIndicator size="large" color="#5B9BD5" />
          ) : (
            <CircularProgress 
              progress={getTotalProgress()} 
              size={100}
              strokeWidth={6}
              color={useMockData ? "#FF6B6B" : "#5B9BD5"}
              text={useMockData ? "DEMO" : "ACTIVE"}
            />
          )}
        </View>
      </View>

      <View style={styles.sectionsContainer}>
        {error && (
          <View style={styles.errorContainer}>
            <FontAwesome name="exclamation-triangle" size={20} color="#FF6B6B" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={fetchSupplements} style={styles.retryButton}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {!useMockData && !loading && supplements.length > 0 && (
          <View style={[styles.realDataSection, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleContainer}>
                <FontAwesome 
                  name="heartbeat" 
                  size={24} 
                  color="#5B9BD5" 
                  style={styles.sectionIcon}
                />
                <Text style={styles.sectionTitle}>Current Protocol</Text>
              </View>
              <Text style={styles.sectionSubtitle}>({supplements.length} supplement{supplements.length !== 1 ? 's' : ''})</Text>
            </View>
            
            <View style={styles.supplementsList}>
              {supplements.map((supplement) => (
                <View
                  key={supplement.id}
                  style={[styles.supplementItem, { backgroundColor: backgroundColor === '#000' ? '#2c2c2e' : '#f8f9fa' }]}
                >
                  <View style={styles.supplementInfo}>
                    <View style={styles.supplementHeader}>
                      <Text style={styles.supplementName}>{supplement.name}</Text>
                      {supplement.brand && (
                        <Text style={styles.supplementBrand}>({supplement.brand})</Text>
                      )}
                    </View>
                    <Text style={styles.supplementDosage}>{formatSupplementProtocol(supplement)}</Text>
                    {supplement.purpose && (
                      <Text style={styles.supplementPurpose}>For: {supplement.purpose}</Text>
                    )}
                    {supplement.notes && (
                      <Text style={styles.supplementNotes}>{supplement.notes}</Text>
                    )}
                  </View>
                  <View style={styles.activeIndicator}>
                    <FontAwesome name="check-circle" size={20} color="#5B9BD5" />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
        
        {!useMockData && !loading && supplements.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
            <FontAwesome name="plus-circle" size={48} color="#CCC" />
            <Text style={styles.emptyTitle}>No Supplements Added</Text>
            <Text style={styles.emptyText}>Start building your supplement protocol by adding your first supplement.</Text>
          </View>
        )}
        
        {useMockData && (
          <>
            {sections.map((section) => (
              <View key={section.id} style={[styles.timeSection, { backgroundColor: backgroundColor === '#000' ? '#1c1c1e' : 'white' }]}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleContainer}>
                    <FontAwesome 
                      name={section.icon as any} 
                      size={24} 
                      color={section.iconColor} 
                      style={styles.sectionIcon}
                    />
                    <Text style={styles.sectionTitle}>{section.title}</Text>
                  </View>
                  <Text style={styles.sectionSubtitle}>{section.subtitle}</Text>
                </View>
                
                <View style={styles.supplementsList}>
                  {section.supplements.map((supplement) => (
                    <TouchableOpacity
                      key={supplement.id}
                      style={[styles.supplementItem, { backgroundColor: backgroundColor === '#000' ? '#2c2c2e' : '#f8f9fa' }]}
                      onPress={() => toggleSupplement(section.id, supplement.id)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.supplementInfo}>
                        <Text style={styles.supplementName}>{supplement.name}</Text>
                        <Text style={styles.supplementDosage}>{supplement.dosage}</Text>
                      </View>
                      <View style={[
                        styles.checkbox,
                        supplement.taken && styles.checkboxChecked
                      ]}>
                        {supplement.taken && (
                          <FontAwesome name="check" size={16} color="white" />
                        )}
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))}
          </>
        )}
      </View>

      <View style={styles.bottomAction}>
        <TouchableOpacity style={[styles.planButton, { backgroundColor: useMockData ? '#FF6B6B' : '#5B9BD5' }]}>
          <FontAwesome name="comment" size={20} color="white" style={styles.chatIcon} />
          <Text style={styles.planButtonText}>{useMockData ? 'Demo Chat' : 'Plan via Chat'}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: 'white',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 30,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  backButton: {
    padding: 10,
  },
  todayText: {
    fontSize: 18,
    fontWeight: '600',
  },
  menuButton: {
    padding: 10,
  },
  mainTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  progressContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionsContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  timeSection: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionHeader: {
    marginBottom: 15,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  sectionIcon: {
    marginRight: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginLeft: 36,
  },
  supplementsList: {
    gap: 10,
  },
  supplementItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  supplementInfo: {
    flex: 1,
  },
  supplementName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  supplementDosage: {
    fontSize: 14,
    color: '#666',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  checkboxChecked: {
    backgroundColor: '#5B9BD5',
    borderColor: '#5B9BD5',
  },
  bottomAction: {
    paddingHorizontal: 20,
    paddingVertical: 30,
  },
  planButton: {
    backgroundColor: '#5B9BD5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 25,
  },
  chatIcon: {
    marginRight: 10,
  },
  planButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // New styles for real data display
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  mockBadge: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 10,
  },
  mockBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  errorContainer: {
    backgroundColor: '#FFF5F5',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FED7D7',
  },
  errorText: {
    color: '#E53E3E',
    fontSize: 14,
    flex: 1,
    marginLeft: 8,
  },
  retryButton: {
    backgroundColor: '#FF6B6B',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  retryText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  realDataSection: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  supplementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  supplementBrand: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginLeft: 6,
  },
  supplementPurpose: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  supplementNotes: {
    fontSize: 11,
    color: '#8E8E93',
    fontStyle: 'italic',
    marginTop: 2,
  },
  activeIndicator: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    lineHeight: 20,
  },
});