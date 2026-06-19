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
  owner: "border-purple-500/40 bg-purple-500/10 text-purple-300",
  admin: "border-blue-500/40   bg-blue-500/10   text-blue-300",
  member: "border-white/15      bg-white/5       text-gray-400",
};

// Shared style tokens
const inputCls =
  "w-full bg-white/5 border border-white/10 text-gray-200 rounded-lg px-3 py-2 text-sm " +
  "placeholder:text-gray-600 focus:outline-none focus:ring-1 focus:ring-white/20 focus:border-white/20";

const btnGhost =
  "px-4 py-2 text-sm text-gray-400 border border-white/10 rounded-lg " +
  "hover:border-white/20 hover:text-gray-200 transition-colors";

const btnPrimary =
  "px-4 py-2 text-sm font-medium bg-white text-gray-900 rounded-lg " +
  "hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

const btnDanger =
  "px-4 py-2 text-sm font-medium bg-red-500/10 text-red-400 border border-red-500/30 " +
  "rounded-lg hover:bg-red-500/20 transition-colors disabled:opacity-50";

const rowActionCls =
  "text-xs text-gray-400 border border-white/10 px-3 py-1.5 rounded-md " +
  "hover:text-gray-200 hover:border-white/20 transition-colors disabled:opacity-40";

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
      <div className="flex items-center justify-center h-64">
        <span className="text-sm text-gray-600">Loading team…</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <p className="text-sm text-red-400">Failed to load team members.</p>
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="p-8">

      {/* ── Page header ───────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-white font-medium text-xl">Team</h1>
        </div>

        <div className="flex items-center gap-2">
          {canManageTeam && (
            <button
              onClick={() => setModal({ type: "invite" })}
              className="bg-white text-gray-900 text-sm font-medium px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
            >
              Invite member
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-white/[0.08] overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-white/[0.03] border-b border-white/[0.06]">
              <th className="px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                Email
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                Role
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                Joined
              </th>
              {canManageTeam && <th className="px-6 py-3.5" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-white/[0.02] transition-colors">

                <td className="px-6 py-4 text-gray-200">
                  {m.email}
                  {m.id === user?.id && (
                    <span className="ml-2.5 text-[11px] font-medium text-gray-600 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded">
                      you
                    </span>
                  )}
                </td>

                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${ROLE_BADGE[m.role]}`}>
                    {ROLE_LABEL[m.role]}
                  </span>
                </td>

                <td className="px-6 py-4 text-xs text-gray-500">
                  {new Date(m.createdAt).toLocaleDateString("en-US", {
                    month: "short", day: "numeric", year: "numeric",
                  })}
                </td>

                {canManageTeam && (
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {m.role === "member" && (
                        <button className={rowActionCls} onClick={() => openEditAccess(m)}>
                          Access
                        </button>
                      )}
                      {isOwner && m.role !== "owner" && m.id !== user?.id && (
                        <button
                          className={rowActionCls}
                          disabled={changeRoleMutation.isPending}
                          onClick={() =>
                            changeRoleMutation.mutate({
                              userId: m.id,
                              role: m.role === "admin" ? "member" : "admin",
                            })
                          }
                        >
                          Make {m.role === "admin" ? "member" : "admin"}
                        </button>
                      )}
                      {m.role !== "owner" && m.id !== user?.id && (
                        <button
                          className="text-xs text-red-400 border border-red-500/20 px-3 py-1.5 rounded-md hover:bg-red-500/10 hover:border-red-500/40 transition-colors"
                          onClick={() => setModal({ type: "confirm-remove", member: m })}
                        >
                          Remove
                        </button>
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
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4" onClick={close}>
          <div className="bg-gray-950 border border-white/10 rounded-xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-base font-semibold text-white mb-5">Invite member</h2>

            <form onSubmit={handleInvite} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Email</label>
                <input
                  type="email"
                  value={invEmail}
                  onChange={(e) => setInvEmail(e.target.value)}
                  required autoFocus
                  placeholder="colleague@company.com"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Role</label>
                <select
                  value={invRole}
                  onChange={(e) => setInvRole(e.target.value as "admin" | "member")}
                  className={inputCls}
                >
                  {isOwner && <option value="admin">Admin — can manage agents and team</option>}
                  <option value="member">Member — can view and chat</option>
                </select>
              </div>

              {invRole === "member" && (
                <div className="space-y-2.5 pt-1">
                  <label className="flex items-center gap-2.5 text-sm text-gray-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={invFull}
                      onChange={(e) => setInvFull(e.target.checked)}
                      className="rounded border-white/20 bg-white/5"
                    />
                    Full access to all private agents
                  </label>
                  {!invFull && (
                    <div className="ml-6 pl-3 border-l border-white/10 space-y-2">
                      <p className="text-xs text-gray-600">Select accessible agents:</p>
                      {agents.length === 0
                        ? <p className="text-xs text-gray-700">No agents yet.</p>
                        : agents.map((a) => (
                          <label key={a.id} className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={invAgents.includes(a.id)}
                              onChange={() => toggleAgent(a.id, invAgents, setInvAgents)}
                              className="rounded border-white/20 bg-white/5"
                            />
                            {a.name}
                          </label>
                        ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4 border-t border-white/[0.06]">
                <button type="button" className={btnGhost} onClick={close}>Cancel</button>
                <button type="submit" disabled={inviteMutation.isPending} className={btnPrimary}>
                  {inviteMutation.isPending ? "Sending…" : "Send invite"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Edit access modal ────────────────────────────────────────────── */}
      {modal.type === "edit-access" && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4" onClick={close}>
          <div className="bg-gray-950 border border-white/10 rounded-xl shadow-2xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-base font-semibold text-white">Agent access</h2>
            <p className="text-xs text-gray-500 mt-1 mb-5">{modal.member.email}</p>

            <div className="space-y-2.5">
              <label className="flex items-center gap-2.5 text-sm text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={accFull}
                  onChange={(e) => setAccFull(e.target.checked)}
                  className="rounded border-white/20 bg-white/5"
                />
                Full access to all private agents
              </label>
              {!accFull && (
                <div className="ml-6 pl-3 border-l border-white/10 space-y-2">
                  {agents.map((a) => (
                    <label key={a.id} className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={accAgents.includes(a.id)}
                        onChange={() => toggleAgent(a.id, accAgents, setAccAgents)}
                        className="rounded border-white/20 bg-white/5"
                      />
                      {a.name}
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-5 mt-5 border-t border-white/[0.06]">
              <button className={btnGhost} onClick={close}>Cancel</button>
              <button disabled={updateAccessMutation.isPending} className={btnPrimary} onClick={handleUpdateAccess}>
                {updateAccessMutation.isPending ? "Saving…" : "Save changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Confirm remove modal ─────────────────────────────────────────── */}
      {modal.type === "confirm-remove" && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4" onClick={close}>
          <div className="bg-gray-950 border border-white/10 rounded-xl shadow-2xl w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-base font-semibold text-white mb-2">Remove member?</h2>
            <p className="text-sm text-gray-400 leading-relaxed">
              <span className="text-gray-200 font-medium">{modal.member.email}</span> will
              lose access immediately. Active widget sessions will be revoked.
            </p>
            <div className="flex justify-end gap-2 pt-5 mt-5 border-t border-white/[0.06]">
              <button className={btnGhost} onClick={close}>Cancel</button>
              <button disabled={removeMutation.isPending} className={btnDanger} onClick={handleRemove}>
                {removeMutation.isPending ? "Removing…" : "Remove member"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}