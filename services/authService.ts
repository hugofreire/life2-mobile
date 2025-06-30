import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from '@/config';

const TOKEN_KEY = 'authToken';
const USER_KEY = 'user_data';

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  avatar?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Backend API response structure
export interface BackendLoginResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    tokens: {
      accessToken: string;
      refreshToken: string;
    };
  };
}

// Simplified interface for our app
export interface LoginResponse {
  token: string;
  user: User;
}

export class AuthService {
  
  async login(email: string, password: string): Promise<LoginResponse> {
    try {
      const response = await fetch(`${config.API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Login failed');
      }

      const backendData: BackendLoginResponse = await response.json();
      
      // Check if login was successful
      if (!backendData.success || !backendData.data) {
        throw new Error(backendData.message || 'Login failed');
      }
      
      // Extract the token and user from backend response
      const token = backendData.data.tokens?.accessToken;
      const user = backendData.data.user;
      
      if (!token) {
        throw new Error('No access token received');
      }
      
      if (!user) {
        throw new Error('No user data received');
      }
      
      // Store token and user data
      await this.storeToken(token);
      await this.storeUser(user);
      
      // Return in our simplified format
      return { token, user };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch (error) {
      console.error('Get token error:', error);
      return null;
    }
  }

  async getUser(): Promise<User | null> {
    try {
      const userData = await AsyncStorage.getItem(USER_KEY);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Get user error:', error);
      return null;
    }
  }

  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    return token !== null;
  }

  private async storeToken(token: string): Promise<void> {
    try {
      if (!token) {
        console.error('Attempted to store undefined/null token');
        return;
      }
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } catch (error) {
      console.error('Store token error:', error);
    }
  }

  private async storeUser(user: User): Promise<void> {
    try {
      if (!user) {
        console.error('Attempted to store undefined/null user');
        return;
      }
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (error) {
      console.error('Store user error:', error);
    }
  }
}

export const authService = new AuthService(); 