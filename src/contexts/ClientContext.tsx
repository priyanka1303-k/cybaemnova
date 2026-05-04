import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ClientData {
  id: string;
  business_name: string;
  mobile: string;
  client_email: string | null;
  website_url: string | null;
  delivery_sla: {
    id: string;
    payment_received: boolean;
    details_received: boolean;
    start_time: string | null;
    deadline: string | null;
    website_live_time: string | null;
    sla_status: string;
  } | null;
  client_details: {
    id: string;
    business_description: string | null;
    services_offered: string | null;
    contact_address: string | null;
    social_links: Record<string, string>;
    logo_url: string | null;
    selected_template: string | null;
    submitted_at: string | null;
  } | null;
}

interface ClientContextType {
  clientData: ClientData | null;
  identifier: string | null;
  sessionToken: string | null;
  isLoading: boolean;
  login: (identifier: string, otp: string) => Promise<{ success: boolean; error?: string }>;
  sendOtp: (identifier: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  refreshData: () => Promise<void>;
}

const ClientContext = createContext<ClientContextType | undefined>(undefined);

export const useClient = () => {
  const context = useContext(ClientContext);
  if (!context) throw new Error('useClient must be used within a ClientProvider');
  return context;
};

export const ClientProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [clientData, setClientData] = useState<ClientData | null>(null);
  const [identifier, setIdentifier] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearSession = () => {
    localStorage.removeItem('client_identifier');
    localStorage.removeItem('client_session');
    setClientData(null);
    setIdentifier(null);
    setSessionToken(null);
  };

  useEffect(() => {
    const storedIdentifier = localStorage.getItem('client_identifier');
    const storedSession = localStorage.getItem('client_session');
    if (storedIdentifier && storedSession) {
      setIdentifier(storedIdentifier);
      setSessionToken(storedSession);
      fetchClientData(storedIdentifier, storedSession);
    } else {
      setIsLoading(false);
    }
  }, []);

  const fetchClientData = async (id: string, token: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('client-portal', {
        body: { identifier: id, action: 'get', sessionToken: token },
      });
      if (error) throw error;
      if (data?.code === 'SESSION_INVALID') {
        clearSession();
        return;
      }
      if (data?.closure) setClientData(data.closure);
    } catch (error) {
      console.error('Failed to fetch client data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const sendOtp = async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error } = await supabase.functions.invoke('client-otp', {
        body: { action: 'send', identifier: id },
      });
      if (error) throw error;
      if (data.error) return { success: false, error: data.error };
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const login = async (id: string, otp: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data, error } = await supabase.functions.invoke('client-otp', {
        body: { action: 'verify', identifier: id, otp },
      });
      if (error) throw error;
      if (data.error) return { success: false, error: data.error };

      localStorage.setItem('client_identifier', id);
      localStorage.setItem('client_session', data.sessionToken);
      setIdentifier(id);
      setSessionToken(data.sessionToken);
      setClientData(data.closure);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const logout = () => {
    if (sessionToken && identifier) {
      supabase.functions.invoke('client-portal', {
        body: { identifier, action: 'logout', sessionToken },
      }).catch(() => {});
    }
    clearSession();
  };

  const refreshData = async () => {
    if (identifier && sessionToken) await fetchClientData(identifier, sessionToken);
  };

  return (
    <ClientContext.Provider value={{ clientData, identifier, sessionToken, isLoading, login, sendOtp, logout, refreshData }}>
      {children}
    </ClientContext.Provider>
  );
};
