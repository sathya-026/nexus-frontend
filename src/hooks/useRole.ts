import { useAuth } from "../auth/AuthContext";

export function useRole() {
  const { user } = useAuth();
  return {
    role: user?.role ?? null,
    isOwner: user?.role === 'owner',
    isAdmin: user?.role === 'admin',
    // Admins and owners share most management permissions
    canEditDocuments: user?.role === 'owner' || user?.role === 'admin',
    canManageTeam: user?.role === 'owner' || user?.role === 'admin',
    canManageAgents: user?.role === 'owner' || user?.role === 'admin',
    canManageTools: user?.role === 'owner' || user?.role === 'admin',
  };
}
