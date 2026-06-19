import type {
    AgentAccess,
    InviteValidation,
    TeamMember,
} from '../types';
import { api } from './axios';
import type { AcceptInvitePayload, AcceptInviteResponse, MessageResponse, SendInvitePayload } from './types';

export const teamApi = {
    listMembers: (): Promise<TeamMember[]> =>
        api.get('/team').then((r) => r.data),

    changeRole: (
        userId: string,
        role: 'admin' | 'member',
    ): Promise<Pick<TeamMember, 'id' | 'email' | 'role'>> =>
        api.patch(`/team/${userId}/role`, { role }).then((r) => r.data),

    removeMember: (userId: string): Promise<MessageResponse> =>
        api.delete(`/team/${userId}`).then((r) => r.data),

    getAgentAccess: (userId: string): Promise<AgentAccess> =>
        api.get(`/team/${userId}/agent-access`).then((r) => r.data),

    updateAgentAccess: (
        userId: string,
        agentIds: string[] | null,
    ): Promise<AgentAccess> =>
        api.put(`/team/${userId}/agent-access`, { agentIds }).then((r) => r.data),
};

export const invitationsApi = {
    send: (
        email: string,
        role: 'admin' | 'member',
        agentIds?: string[] | null,
    ): Promise<MessageResponse> =>
        api
            .post('/invitations', { email, role, agentIds } satisfies SendInvitePayload)
            .then((r) => r.data),

    validate: (token: string): Promise<InviteValidation> =>
        api
            .get(`/invitations/validate?token=${encodeURIComponent(token)}`)
            .then((r) => r.data),

    accept: (token: string, password: string): Promise<AcceptInviteResponse> =>
        api
            .post('/invitations/accept', { token, password } satisfies AcceptInvitePayload)
            .then((r) => r.data),
};