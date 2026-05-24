export interface Student {
  name: string;
  email: string;
  contactNumber: string;
  gender: string;
  id?: string;
}

const TOKEN_KEY = 'student_jwt_token';

/**
 * JWT Authentication Frontend Utility Helpers
 */
export const authService = {
  /**
   * Stores the JWT token securely in LocalStorage.
   */
  setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  },

  /**
   * Retrieves the stored JWT token.
   */
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  /**
   * Clears the stored JWT token (Logout).
   */
  clearToken(): void {
    localStorage.removeItem(TOKEN_KEY);
  },

  /**
   * Decodes a JWT token's base64 payload cleanly in the browser.
   */
  decodeToken(token: string): any {
    try {
      const base64Url = token.split('.')[1];
      if (!base64Url) return null;
      
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      
      return JSON.parse(jsonPayload);
    } catch (error) {
      console.error('[Auth Service] Error decoding token:', error);
      return null;
    }
  },

  /**
   * Checks if the student is authenticated (token exists and is not expired).
   */
  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    const payload = this.decodeToken(token);
    if (!payload || !payload.exp) return false;

    // JWT expiration is in seconds, Date.now() is in milliseconds
    const currentTime = Math.floor(Date.now() / 1000);
    return payload.exp > currentTime;
  },

  /**
   * Gets the authenticated student's profile details stored in the token claims.
   */
  getCurrentStudent(): Student | null {
    const token = this.getToken();
    if (!token) return null;

    const payload = this.decodeToken(token);
    if (!payload) return null;

    return {
      name: payload.name || '',
      email: payload.email || '',
      contactNumber: payload.contactNumber || '',
      gender: payload.gender || '',
      id: payload.id || ''
    };
  },

  /**
   * Helper to return standard authorization header for backend API calls.
   */
  getAuthHeaders(): { 'Content-Type': string; 'Authorization': string } | { 'Content-Type': string } {
    const token = this.getToken();
    if (token) {
      return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };
    }
    return {
      'Content-Type': 'application/json'
    };
  }
};
