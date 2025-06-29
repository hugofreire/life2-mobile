import { API_URL, API_CONFIG } from '@/constants/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Supplement {
  id: string;
  userId: string;
  name: string;
  dosage?: string;
  unit?: string;
  frequency?: string;
  purpose?: string;
  notes?: string;
  brand?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupplementInput {
  name: string;
  dosage?: string;
  unit?: string;
  frequency?: string;
  purpose?: string;
  notes?: string;
  brand?: string;
}

export interface AIContext {
  summary: string;
  supplements: Array<{
    name: string;
    protocol: string;
    purpose?: string;
  }>;
  totalSupplements: number;
  lastUpdated: string;
}

// Helper function to get auth headers
const getAuthHeaders = async () => {
  const token = await AsyncStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// Helper function to make API calls
const apiCall = async (endpoint: string, options: RequestInit = {}) => {
  const headers = await getAuthHeaders();
  
  const response = await fetch(`${API_URL}/api${endpoint}`, {
    ...API_CONFIG,
    ...options,
    headers: {
      ...headers,
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`API call failed: ${response.status}`);
  }

  const result = await response.json();
  return result.data;
};

export const supplementApi = {
  // List all supplements
  async listSupplements(activeOnly = true): Promise<Supplement[]> {
    return apiCall(`/supplements?activeOnly=${activeOnly}`);
  },

  // Add a new supplement
  async addSupplement(data: SupplementInput): Promise<Supplement> {
    return apiCall('/supplements', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Update a supplement
  async updateSupplement(id: string, data: Partial<SupplementInput>): Promise<Supplement> {
    return apiCall(`/supplements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Remove a supplement (soft delete)
  async removeSupplement(id: string): Promise<Supplement> {
    return apiCall(`/supplements/${id}`, {
      method: 'DELETE',
    });
  },

  // Bulk add supplements
  async bulkAddSupplements(supplements: SupplementInput[]): Promise<Supplement[]> {
    return apiCall('/supplements/bulk', {
      method: 'POST',
      body: JSON.stringify({ supplements }),
    });
  },

  // Get AI context
  async getAIContext(): Promise<AIContext> {
    return apiCall('/supplements/ai-context');
  }
};