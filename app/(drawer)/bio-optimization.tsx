import { StyleSheet, ScrollView, TouchableOpacity, View as RNView } from 'react-native';
import { Text, View, useThemeColor } from '@/components/Themed';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import CircularProgress from '@/components/CircularProgress';

interface Supplement {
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
  supplements: Supplement[];
}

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
  const [sections, setSections] = useState<TimeSection[]>(mockSupplementData);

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
    const totalSupplements = sections.reduce((total, section) => total + section.supplements.length, 0);
    const takenSupplements = sections.reduce((total, section) => 
      total + section.supplements.filter(supplement => supplement.taken).length, 0
    );
    return totalSupplements > 0 ? (takenSupplements / totalSupplements) * 100 : 0;
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <FontAwesome name="arrow-left" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.todayText}>Today</Text>
          <TouchableOpacity style={styles.menuButton}>
            <FontAwesome name="ellipsis-v" size={20} color="#333" />
          </TouchableOpacity>
        </View>
        
        <Text style={styles.mainTitle}>Supplements</Text>
        
        <View style={styles.progressContainer}>
          <CircularProgress 
            progress={getTotalProgress()} 
            size={100}
            strokeWidth={6}
            color="#5B9BD5"
            text="TAKEN"
          />
        </View>
      </View>

      <View style={styles.sectionsContainer}>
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
      </View>

      <View style={styles.bottomAction}>
        <TouchableOpacity style={styles.planButton}>
          <FontAwesome name="comment" size={20} color="white" style={styles.chatIcon} />
          <Text style={styles.planButtonText}>Plan via Chat</Text>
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
});