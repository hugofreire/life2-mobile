import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SupplementCardProps {
  type: string;
  data: any;
}

export const SupplementCard: React.FC<SupplementCardProps> = ({ type, data }) => {
  const renderContent = () => {
    switch (type) {
      case 'protocol':
        return <SupplementProtocolCard data={data} />;
      default:
        return <FallbackSupplementCard type={type} data={data} />;
    }
  };

  return (
    <View style={styles.cardContainer}>
      {renderContent()}
    </View>
  );
};

// Supplement Protocol Card Component
const SupplementProtocolCard: React.FC<{ data: any }> = ({ data }) => {
  const { supplements, count, summary } = data;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="medical-outline" size={20} color="#6B46C1" />
        <Text style={styles.cardTitle}>
          Your Supplement Protocol ({count || supplements?.length || 0})
        </Text>
      </View>
      
      {summary && (
        <View style={styles.summaryStats}>
          {summary.categories && summary.categories.length > 0 && (
            <StatItem 
              label="Categories" 
              value={summary.categories.length} 
              icon="folder-outline"
            />
          )}
          {summary.dailySupplements !== undefined && (
            <StatItem 
              label="Daily" 
              value={summary.dailySupplements} 
              icon="time-outline"
            />
          )}
          {summary.totalSupplements !== undefined && (
            <StatItem 
              label="Total" 
              value={summary.totalSupplements} 
              icon="fitness-outline"
            />
          )}
        </View>
      )}
      
      {supplements && supplements.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
          {supplements.map((supplement: any, index: number) => (
            <SupplementItem key={supplement.id || index} supplement={supplement} />
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.emptyText}>No supplements in your protocol</Text>
      )}
      
      <TouchableOpacity style={styles.viewAllButton}>
        <Text style={styles.viewAllText}>Manage Protocol</Text>
      </TouchableOpacity>
    </View>
  );
};

// Individual Supplement Item
const SupplementItem: React.FC<{ supplement: any }> = ({ supplement }) => {
  const getDosageText = () => {
    if (supplement.dosage && supplement.unit) {
      return `${supplement.dosage}${supplement.unit}`;
    }
    if (supplement.dosage) {
      return `${supplement.dosage}mg`;
    }
    return 'As directed';
  };

  const getTimingText = () => {
    if (supplement.timing) {
      return supplement.timing.charAt(0).toUpperCase() + supplement.timing.slice(1);
    }
    return 'Daily';
  };

  const getCategoryColor = (category?: string) => {
    switch (category?.toLowerCase()) {
      case 'vitamin':
        return '#28A745';
      case 'mineral':
        return '#FFA500';
      case 'performance':
        return '#DC3545';
      case 'health':
        return '#007AFF';
      case 'recovery':
        return '#6B46C1';
      default:
        return '#6C757D';
    }
  };

  return (
    <View style={styles.supplementItem}>
      <View style={[styles.categoryIndicator, { 
        backgroundColor: getCategoryColor(supplement.category) 
      }]}>
        <Text style={styles.categoryInitial}>
          {supplement.category?.charAt(0).toUpperCase() || 'S'}
        </Text>
      </View>
      
      <Text style={styles.supplementName} numberOfLines={2}>
        {supplement.name || supplement.supplementName || 'Supplement'}
      </Text>
      
      <View style={styles.supplementDetails}>
        <Text style={styles.dosageText}>{getDosageText()}</Text>
        <Text style={styles.timingText}>{getTimingText()}</Text>
      </View>
      
      {supplement.category && (
        <Text style={styles.categoryText}>{supplement.category}</Text>
      )}
      
      {supplement.isActive !== undefined && (
        <View style={[styles.statusIndicator, { 
          backgroundColor: supplement.isActive ? '#28A745' : '#8E8E93' 
        }]}>
          <Text style={styles.statusText}>
            {supplement.isActive ? 'Active' : 'Inactive'}
          </Text>
        </View>
      )}
    </View>
  );
};

// Fallback Card for Unknown Supplement Types
const FallbackSupplementCard: React.FC<{ type: string; data: any }> = ({ type, data }) => {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="help-circle-outline" size={20} color="#6C757D" />
        <Text style={styles.cardTitle}>
          {type.charAt(0).toUpperCase() + type.slice(1)} Data
        </Text>
      </View>
      <Text style={styles.fallbackText}>
        Supplement data available for {type}
      </Text>
      <Text style={styles.fallbackData} numberOfLines={3}>
        {JSON.stringify(data, null, 2)}
      </Text>
    </View>
  );
};

// Reusable Stat Item Component
const StatItem: React.FC<{ label: string; value: number | string; icon: string }> = ({ 
  label, 
  value, 
  icon 
}) => {
  return (
    <View style={styles.statItem}>
      <Ionicons name={icon as any} size={16} color="#6B46C1" />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginVertical: 8,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderLeftWidth: 4,
    borderLeftColor: '#6B46C1',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1D1D1F',
    marginLeft: 8,
  },
  horizontalScroll: {
    marginVertical: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
    fontStyle: 'italic',
    marginVertical: 16,
  },
  viewAllButton: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#6B46C1',
  },
  viewAllText: {
    fontSize: 14,
    color: '#6B46C1',
    fontWeight: '600',
  },
  
  // Supplement Item Styles
  supplementItem: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    marginRight: 12,
    width: 160,
    position: 'relative',
    minHeight: 140,
  },
  categoryIndicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  categoryInitial: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  supplementName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 8,
    lineHeight: 18,
  },
  supplementDetails: {
    marginBottom: 8,
  },
  dosageText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B46C1',
    marginBottom: 2,
  },
  timingText: {
    fontSize: 12,
    color: '#8E8E93',
  },
  categoryText: {
    fontSize: 11,
    color: '#48484A',
    backgroundColor: '#E9ECEF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  statusIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  
  // Summary Stats
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    paddingVertical: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1D1D1F',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginTop: 2,
  },
  
  // Fallback Styles
  fallbackText: {
    fontSize: 14,
    color: '#48484A',
    marginBottom: 8,
  },
  fallbackData: {
    fontSize: 12,
    color: '#8E8E93',
    backgroundColor: '#F8F9FA',
    padding: 8,
    borderRadius: 4,
    fontFamily: 'monospace',
  },
});