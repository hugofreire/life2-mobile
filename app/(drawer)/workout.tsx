import React from 'react';
import { StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { Text, View } from '@/components/Themed';
import { router } from 'expo-router';
import { TouchableOpacity } from 'react-native';

export default function WorkoutScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.content}>
          <Text style={styles.title}>🏋️‍♂️ Workout Center</Text>
          <Text style={styles.subtitle}>Your comprehensive fitness hub</Text>
          
          <View style={styles.optionsContainer}>
            <TouchableOpacity 
              style={styles.optionCard}
              onPress={() => router.push('/workout-program')}
            >
              <Text style={styles.optionIcon}>📅</Text>
              <Text style={styles.optionTitle}>Workout Programs</Text>
              <Text style={styles.optionDescription}>
                Manage your training programs and templates
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.optionCard}
              onPress={() => router.push('/workout-session')}
            >
              <Text style={styles.optionIcon}>💪</Text>
              <Text style={styles.optionTitle}>Start Workout</Text>
              <Text style={styles.optionDescription}>
                Begin a new workout session with real-time tracking
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.optionCard}>
              <Text style={styles.optionIcon}>📊</Text>
              <Text style={styles.optionTitle}>Progress Analytics</Text>
              <Text style={styles.optionDescription}>
                View your fitness progress and statistics
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.optionCard}>
              <Text style={styles.optionIcon}>🎯</Text>
              <Text style={styles.optionTitle}>Exercise Library</Text>
              <Text style={styles.optionDescription}>
                Browse 24+ exercises with instructions
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 30,
  },
  optionsContainer: {
    gap: 16,
  },
  optionCard: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.2)',
  },
  optionIcon: {
    fontSize: 32,
    textAlign: 'center',
    marginBottom: 12,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  optionDescription: {
    fontSize: 14,
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 20,
  },
});