import React, { useState } from "react";
import {
  useTeam,
  useInviteMember,
  useChangeRole,
  useRemoveMember,
  useUpdateAgentAccess,
} from "../../hooks/useTeam";
import { useAgents } from "../../hooks/useAgents";
import { useAuth } from "../../auth/AuthContext";
import { useToast } from "../../hooks/useToast";
import { teamApi } from "../../api/team";
import type { TeamMember, AgentAccess } from "../../types";
import { useRole } from "../../hooks/useRole";
import { Button } from "../../components/ui/Button";
import { Field, Input, Select } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { PageContainer } from "../../components/layout/PageContainer";
import { Skeleton, TeamTableSkeleton } from "../../components/ui/Skeleton";

// ─── Types ────────────────────────────────────────────────────────────────────

type ModalState =
  | { type: "none" }
  | { type: "invite" }
  | { type: "edit-access"; member: TeamMember; current: AgentAccess | null }
  | { type: "confirm-remove"; member: TeamMember };

// ─── Constants ────────────────────────────────────────────────────────────────

const ROLE_LABEL: Record<string, string> = {
  owner: "Owner", admin: "Admin", member: "Member",
};

const ROLE_BADGE: Record<string, string> = {
  owner: "border-purple-500/40 bg-purple-500/10 text-purple-300 light:text-purple-700",
  admin: "border-blue-500/40   bg-blue-500/10   text-blue-300 light:text-blue-700",
  member: "border-tint/15      bg-tint/5       text-fg-muted",
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function Team() {
  const { user } = useAuth();
  const { isOwner, canManageTeam } = useRole();
  const toast = useToast();

  const { data: members = [], isLoading, error } = useTeam();
  const { data: agents = [] } = useAgents();

  const inviteMutation = useInviteMember();
  const changeRoleMutation = useChangeRole();
  const removeMutation = useRemoveMember();
  const updateAccessMutation = useUpdateAgentAccess();

  // ─── Modal + form state ───────────────────────────────────────────────────

  const [modal, setModal] = useState<ModalState>({ type: "none" });
  const [invEmail, setInvEmail] = useState("");
  const [invRole, setInvRole] = useState<"admin" | "member">("member");
  const [invFull, setInvFull] = useState(true);
  const [invAgents, setInvAgents] = useState<string[]>([]);
  const [accFull, setAccFull] = useState(true);
  const [accAgents, setAccAgents] = useState<string[]>([]);

  const close = () => setModal({ type: "none" });

  const toggleAgent = (
    id: string,
    list: string[],
    set: React.Dispatch<React.SetStateAction<string[]>>,
  ) => set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const agentIds = invRole === "member" && !invFull ? invAgents : null;
      await inviteMutation.mutateAsync({ email: invEmail, role: invRole, agentIds });
      toast.success("Invite sent", { description: invEmail });
      setInvEmail(""); setInvRole("member"); setInvFull(true); setInvAgents([]);
      close();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? "Failed to send invite");
    }
  };

  const openEditAccess = async (member: TeamMember) => {
    const current = await teamApi.getAgentAccess(member.id).catch(() => null);
    setAccFull(current?.fullAccess ?? true);
    setAccAgents(current?.agentIds ?? []);
    setModal({ type: "edit-access", member, current });
  };

  const handleUpdateAccess = async () => {
    if (modal.type !== "edit-access") return;
    try {
      await updateAccessMutation.mutateAsync({
        userId: modal.member.id,
        agentIds: accFull ? null : accAgents,
      });
      toast.success("Agent access updated");
      close();
    } catch {
      toast.error("Failed to update access");
    }
  };

  const handleRemove = async () => {
    if (modal.type !== "confirm-remove") return;
    try {
      await removeMutation.mutateAsync(modal.member.id);
      toast.success("Member removed", { description: modal.member.email });
      close();
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? "Failed to remove member");
    }
  };

  // ─── States ───────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <PageContainer>
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h1 className="text-xl font-medium text-fg">Team</h1>
          {canManageTeam && <Skeleton className="h-9 w-32 rounded-lg" />}
        </div>
        <TeamTableSkeleton role="status" aria-label="Loading team members" />
      </PageContainer>
    );
  }

  if (error) {
    return (
      <PageContainer>
        <p className="text-sm text-danger-fg">Failed to load team members.</p>
      </PageContainer>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <PageContainer>

      {/* ── Page header ───────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-fg font-medium text-xl">Team</h1>
        </div>

        <div className="flex items-center gap-2">
          {canManageTeam && (
            <Button
              variant="primary"
              onClick={() => setModal({ type: "invite" })}
            >
              Invite member
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-tint/[0.08] overflow-hidden">
        <table className="block w-full text-sm md:table">
          <thead className="hidden md:table-header-group">
            <tr className="bg-tint/[0.03] border-b border-tint/[0.06]">
              <th className="px-6 py-3.5 text-left text-xs font-medium text-fg-muted uppercase tracking-wide">
                Email
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-medium text-fg-muted uppercase tracking-wide">
                Role
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-medium text-fg-muted uppercase tracking-wide">
                Joined
              </th>
              {canManageTeam && <th className="px-6 py-3.5" />}
            </tr>
          </thead>
          <tbody className="block divide-y divide-tint/[0.05] md:table-row-group">
            {members.map((m) => (
              <tr key={m.id} className="flex flex-col gap-2 p-4 transition-colors hover:bg-tint/[0.02] md:table-row md:p-0">

                <td className="break-all text-fg-secondary md:px-6 md:py-4">
                  {m.email}
                  {m.id === user?.id && (
                    <span className="ml-2.5 text-[11px] font-medium text-fg-muted bg-tint/5 border border-tint/10 px-1.5 py-0.5 rounded">
                      you
                    </span>
                  )}
                </td>

                <td className="md:px-6 md:py-4">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${ROLE_BADGE[m.role]}`}>
                    {ROLE_LABEL[m.role]}
                  </span>
                </td>

                <td className="text-xs text-fg-muted md:px-6 md:py-4">
                  <span className="md:hidden">Joined </span>
                  {new Date(m.createdAt).toLocaleDateString("en-US", {
                    month: "short", day: "numeric", year: "numeric",
                  })}
                </td>

                {canManageTeam && (
                  <td className="md:px-6 md:py-4">
                    <div className="flex flex-wrap items-center gap-2 md:flex-nowrap md:justify-end">
                      {m.role === "member" && (
                        <Button variant="secondary" size="sm" onClick={() => openEditAccess(m)}>
                          Access
                        </Button>
                      )}
                      {isOwner && m.role !== "owner" && m.id !== user?.id && (
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={changeRoleMutation.isPending}
                          onClick={() =>
                            changeRoleMutation.mutate({
                              userId: m.id,
                              role: m.role === "admin" ? "member" : "admin",
                            })
                          }
                        >
                          Make {m.role === "admin" ? "member" : "admin"}
                        </Button>
                      )}
                      {m.role !== "owner" && m.id !== user?.id && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setModal({ type: "confirm-remove", member: m })}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ─── Invite modal ─────────────────────────────────────────────────── */}
      {modal.type === "invite" && (
        <Modal
          title="Invite member"
          onClose={close}
          locked={inviteMutation.isPending}
          className="max-w-md"
          footer={
            <>
              <Button variant="secondary" onClick={close} disabled={inviteMutation.isPending}>Cancel</Button>
              <Button variant="primary" type="submit" form="team-invite-form" loading={inviteMutation.isPending}>
                Send invite
              </Button>
            </>
          }
        >
          <form id="team-invite-form" onSubmit={handleInvite} className="space-y-4">
            <Field label="Email">
              <Input
                type="email"
                value={invEmail}
                onChange={(e) => setInvEmail(e.target.value)}
                required autoFocus
                placeholder="colleague@company.com"
              />
            </Field>

            <Field label="Role">
              <Select
                value={invRole}
                onChange={(e) => setInvRole(e.target.value as "admin" | "member")}
              >
                {isOwner && <option value="admin">Admin — can manage agents and team</option>}
                <option value="member">Member — can view and chat</option>
              </Select>
            </Field>

            {invRole === "member" && (
              <div className="space-y-2.5 pt-1">
                <label className="flex items-center gap-2.5 text-sm text-fg-secondary cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={invFull}
                    onChange={(e) => setInvFull(e.target.checked)}
                    className="rounded border-tint/20 bg-tint/5"
                  />
                  Full access to all private agents
                </label>
                {!invFull && (
                  <div className="ml-6 pl-3 border-l border-tint/10 space-y-2">
                    <p className="text-xs text-fg-muted">Select accessible agents:</p>
                    {agents.length === 0
                      ? <p className="text-xs text-fg-subtle">No agents yet.</p>
                      : agents.map((a) => (
                        <label key={a.id} className="flex items-center gap-2 text-sm text-fg-secondary cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={invAgents.includes(a.id)}
                            onChange={() => toggleAgent(a.id, invAgents, setInvAgents)}
                            className="rounded border-tint/20 bg-tint/5"
                          />
                          {a.name}
                        </label>
                      ))}
                  </div>
                )}
              </div>
            )}
          </form>
        </Modal>
      )}

      {/* ─── Edit access modal ────────────────────────────────────────────── */}
      {modal.type === "edit-access" && (
        <Modal
          title="Agent access"
          onClose={close}
          locked={updateAccessMutation.isPending}
          className="max-w-md"
          footer={
            <>
              <Button variant="secondary" onClick={close} disabled={updateAccessMutation.isPending}>Cancel</Button>
              <Button variant="primary" onClick={handleUpdateAccess} loading={updateAccessMutation.isPending}>
                Save changes
              </Button>
            </>
          }
        >
          <p className="mb-5 text-xs text-fg-muted">{modal.member.email}</p>
          <div className="space-y-2.5">
            <label className="flex items-center gap-2.5 text-sm text-fg-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={accFull}
                onChange={(e) => setAccFull(e.target.checked)}
                className="rounded border-tint/20 bg-tint/5"
              />
              Full access to all private agents
            </label>
            {!accFull && (
              <div className="ml-6 pl-3 border-l border-tint/10 space-y-2">
                {agents.map((a) => (
                  <label key={a.id} className="flex items-center gap-2 text-sm text-fg-secondary cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={accAgents.includes(a.id)}
                      onChange={() => toggleAgent(a.id, accAgents, setAccAgents)}
                      className="rounded border-tint/20 bg-tint/5"
                    />
                    {a.name}
                  </label>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* ─── Confirm remove modal ─────────────────────────────────────────── */}
      {modal.type === "confirm-remove" && (
        <Modal
          title="Remove member?"
          onClose={close}
          locked={removeMutation.isPending}
          className="max-w-sm"
          footer={
            <>
              <Button variant="secondary" onClick={close} disabled={removeMutation.isPending}>Cancel</Button>
              <Button variant="danger" onClick={handleRemove} loading={removeMutation.isPending}>
                Remove member
              </Button>
            </>
          }
        >
          <p className="text-sm text-fg-muted leading-relaxed">
            <span className="text-fg-secondary font-medium">{modal.member.email}</span> will
            lose access immediately. Active widget sessions will be revoked.
          </p>
        </Modal>
      )}

    </PageContainer>
  );
}