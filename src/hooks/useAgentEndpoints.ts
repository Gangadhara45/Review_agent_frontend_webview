import { useAuth } from '@/context/AuthContext';
import { useSelectedApp } from '@/context/SelectedAppContext';
import { API_ENDPOINTS } from '@/config/api';

export type AgentType = 'aria' | 'nora' | 'mae';
export type StoreType = 'play' | 'apple';

/**
 * Hook that provides agent-aware API endpoints and app identifiers.
 * Ensures complete isolation between Nora (Apple Store) and ARIA (Play Store).
 */
export function useAgentEndpoints() {
    const { appId } = useAuth();
    const { selectedAgent, activeStore } = useSelectedApp();

    const agentType: AgentType = (selectedAgent?.id as AgentType) || 'aria';

    // Determine store type based on agent or fallback to activeStore
    // This ensures MAYA (mae, lea, etc.) respect the previously selected store (Nora/ARIA)
    let storeType: StoreType = activeStore;
    if (agentType === 'nora') storeType = 'apple';
    if (agentType === 'aria') storeType = 'play';

    // Get the correct app ID based on store type
    const getActiveAppId = (): string => {
        if (storeType === 'apple') {
            return appId?.appstoreID || '';
        } else {
            return appId?.playstoreid || '';
        }
    };

    // Get the correct endpoints based on store type
    const getEndpoints = () => {
        if (storeType === 'apple') {
            return API_ENDPOINTS.APPLESTORE;
        }
        return API_ENDPOINTS.PLAYSTORE;
    };

    // Guard function to validate app ID matches store context
    const validateAppIdForAgent = (appIdToCheck: string): boolean => {
        if (storeType === 'apple') {
            // For Apple store context, the app ID should match the appstoreID
            return appIdToCheck === appId?.appstoreID;
        }
        // For Play store context, the app ID should match the playstoreid
        return appIdToCheck === appId?.playstoreid;
    };

    return {
        agentType,
        storeType,
        activeAppId: getActiveAppId(),
        endpoints: getEndpoints(),
        validateAppIdForAgent,
        // Raw IDs for cases where both are needed
        playstoreId: appId?.playstoreid || '',
        applestoreId: appId?.appstoreID || '',
    };
}
