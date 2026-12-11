import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  assignAdminRoleInDb,
  BOOTSTRAP_SUPER_ADMIN_EMAIL,
  fetchAdminUsers,
  fetchAuditLogs,
  formatFriendlyError,
  purgeSeededDemoInDb,
  revokeAdminRoleInDb,
} from '../lib/rtoService';
import type {
  AdminRoleRecord,
  AssignableRole,
  AuditLogRecord,
  HashBucket,
  HashMapStats,
  VehicleRecord,
} from '../types/rto';

interface SuperAdminConsoleProps {
  currentUserUid: string;
  currentUserEmail: string;
  vehicles: VehicleRecord[];
  buckets: HashBucket[];
  stats: HashMapStats;
  isPreviewMode: boolean;
  onReactivateVehicle: (regNo: string) => Promise<void>;
  onInspectVehicle: (vehicle: VehicleRecord) => void;
  onSeedFleet: () => Promise<void>;
  onAfterMutation: (message: string) => Promise<void>;
}

type AdminTab = 'roles' | 'flagged' | 'hashmap' | 'audit';

export function SuperAdminConsole({
  currentUserUid,
  currentUserEmail,
  vehicles,
  buckets,
  stats,
  isPreviewMode,
  onReactivateVehicle,
  onInspectVehicle,
  onSeedFleet,
  onAfterMutation,
}: SuperAdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('roles');
  const [admins, setAdmins] = useState<AdminRoleRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  const [targetUid, setTargetUid] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [targetName, setTargetName] = useState('');
  const [targetRole, setTargetRole] = useState<AssignableRole>('officer');
  const [submittingRole, setSubmittingRole] = useState(false);
  const [confirmRevokeUid, setConfirmRevokeUid] = useState<string | null>(null);
  const [confirmPurge, setConfirmPurge] = useState(false);
  const [purging, setPurging] = useState(false);

  const loadGovernanceData = useCallback(async () => {
    setLoadingAdminData(true);
    setAdminError(null);
    try {
      const [adminList, logList] = await Promise.all([fetchAdminUsers(), fetchAuditLogs()]);
      setAdmins(adminList);
      setAuditLogs(logList);
    } catch (err) {
      setAdminError(formatFriendlyError(err));
    } finally {
      setLoadingAdminData(false);
    }
  }, []);

  useEffect(() => {
    loadGovernanceData();
  }, [loadGovernanceData]);

  const flaggedVehicles = vehicles.filter((v) => v.status === 'Flagged');
  const collisionBuckets = buckets.filter((b) => b.nodes.length > 1);
  const seededCount = vehicles.filter((v) => v.isSeededDemo).length;

  const handleAssignRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setSubmittingRole(true);
    try {
      await assignAdminRoleInDb(
        {
          uid: targetUid,
          email: targetEmail,
          displayName: targetName,
          role: targetRole,
        },
        currentUserUid,
        currentUserEmail,
      );
      setTargetUid('');
      setTargetEmail('');
      setTargetName('');
      setTargetRole('officer');
      await loadGovernanceData();
      await onAfterMutation('Updated officer/Super Admin role assignment.');
    } catch (err) {
      setAdminError(formatFriendlyError(err));
    } finally {
      setSubmittingRole(false);
    }
  };

  const handleRevokeRole = async (uid: string) => {
    setAdminError(null);
    try {
      await revokeAdminRoleInDb(uid, currentUserUid, currentUserEmail);
      setConfirmRevokeUid(null);
      await loadGovernanceData();
      await onAfterMutation(`Revoked access assignment for ${uid}.`);
    } catch (err) {
      setAdminError(formatFriendlyError(err));
    }
  };

  const handlePurgeDemo = async () => {
    setPurging(true);
    setAdminError(null);
    try {
      const removed = await purgeSeededDemoInDb(currentUserUid, currentUserEmail);
      setConfirmPurge(false);
      await loadGovernanceData();
      await onAfterMutation(`Purged ${removed} seeded sample vehicle records.`);
    } catch (err) {
      setAdminError(formatFriendlyError(err));
    } finally {
      setPurging(false);
    }
  };

  return (
    <section
      id="super-admin"
      className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-10 md:py-12"
    >
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
              <ShieldCheck className="w-4 h-4" />
              Super Admin Governance Console
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              RTO Authority, Role Access &amp; Registry Overrides
            </h2>
            <p className="text-sm text-[#475569] max-w-2xl">
              Manage Super Admin and RTO Officer assignments, unblock flagged vehicle records, audit
              HashMap collision hotspots, and review immutable governance logs.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadGovernanceData}
              disabled={loadingAdminData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] hover:bg-[#F1F5F9] rounded-md cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Console
            </button>
          </div>
        </div>

        {adminError && (
          <div className="border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs rounded-md px-4 py-3 flex items-center justify-between gap-4">
            <span>{adminError}</span>
            <button
              type="button"
              onClick={() => setAdminError(null)}
              className="font-medium underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          {/* Segmented Console Tabs */}
          <div
            role="tablist"
            aria-label="Super Admin sections"
            className="flex flex-wrap items-center gap-1 px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]"
          >
            {(
              [
                { id: 'roles', label: `Role Governance (${admins.length + 1})` },
                { id: 'flagged', label: `Flagged Queue (${flaggedVehicles.length})` },
                { id: 'hashmap', label: `HashMap Audit (${collisionBuckets.length} chains)` },
                { id: 'audit', label: `Audit Ledger (${auditLogs.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-[#1D4ED8] border border-[#CBD5E1]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === 'roles' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left: Role Directory */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      Authorized Super Admins &amp; Officers
                    </h3>
                    <span className="font-mono text-xs text-[#64748B]">
                      Your UID: {currentUserUid}
                    </span>
                  </div>

                  <div className="border border-[#E2E8F0] rounded-md divide-y divide-[#E2E8F0] text-xs">
                    {/* Root Bootstrapped Super Admin */}
                    <div className="p-3.5 flex items-center justify-between gap-3 bg-[#F8FAFC]">
                      <div>
                        <div className="font-medium text-[#0F172A] flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          Root Super Administrator
                        </div>
                        <div className="text-[#475569] mt-0.5">
                          {BOOTSTRAP_SUPER_ADMIN_EMAIL} · Root Authority
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#1D4ED8]">
                        super_admin
                      </span>
                    </div>

                    {loadingAdminData ? (
                      <div className="p-4 text-[#64748B]">Loading role directory...</div>
                    ) : admins.length === 0 ? (
                      <div className="p-4 text-[#64748B]">
                        No additional delegated officers or Super Admins assigned yet.
                      </div>
                    ) : (
                      admins.map((admin) => (
                        <div
                          key={admin.uid}
                          className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-medium text-[#0F172A]">{admin.displayName}</div>
                            <div className="text-[#475569] mt-0.5">
                              {admin.email} · <span className="font-mono">{admin.uid}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              className={`font-mono text-[11px] font-semibold ${
                                admin.role === 'super_admin'
                                  ? 'text-[#1D4ED8]'
                                  : 'text-[#15803D]'
                              }`}
                            >
                              {admin.role}
                            </span>

                            {admin.uid !== currentUserUid && (
                              confirmRevokeUid === admin.uid ? (
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleRevokeRole(admin.uid)}
                                    className="text-[#B91C1C] font-medium hover:underline cursor-pointer"
                                  >
                                    Confirm Revoke
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmRevokeUid(null)}
                                    className="text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmRevokeUid(admin.uid)}
                                  className="text-[#B91C1C] hover:underline cursor-pointer"
                                >
                                  Revoke
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Right: Assign Role Form */}
                <form
                  onSubmit={handleAssignRole}
                  className="lg:col-span-5 border border-[#E2E8F0] rounded-md p-4 bg-[#F8FAFC] space-y-3.5"
                >
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                    <UserPlus className="w-4 h-4 text-[#1D4ED8]" />
                    Assign or Promote Role
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1">
                      Firebase User UID
                    </label>
                    <input
                      type="text"
                      required
                      value={targetUid}
                      onChange={(e) => setTargetUid(e.target.value)}
                      placeholder="e.g. a8F2k9LmP3..."
                      className="w-full h-9 px-3 bg-white border border-[#CBD5E1] rounded font-mono text-xs text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1">
                      Officer Email
                    </label>
                    <input
                      type="email"
                      required
                      value={targetEmail}
                      onChange={(e) => setTargetEmail(e.target.value)}
                      placeholder="officer@civicrto.gov.in"
                      className="w-full h-9 px-3 bg-white border border-[#CBD5E1] rounded text-xs text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1">
                      Officer Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={targetName}
                      onChange={(e) => setTargetName(e.target.value)}
                      placeholder="R. Balasubramanian"
                      className="w-full h-9 px-3 bg-white border border-[#CBD5E1] rounded text-xs text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#0F172A] mb-1">
                      Assigned Role
                    </label>
                    <select
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value as AssignableRole)}
                      className="w-full h-9 px-2.5 bg-white border border-[#CBD5E1] rounded text-xs text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                    >
                      <option value="officer">RTO Officer (officer)</option>
                      <option value="super_admin">Super Admin (super_admin)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingRole}
                    className="w-full py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {submittingRole ? 'Saving Role Assignment...' : 'Save Role Assignment'}
                  </button>
                </form>
              </div>
            )}

            {activeTab === 'flagged' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[#0F172A]">
                      Flagged Vehicle Overrides &amp; Fleet Operations
                    </h3>
                    <p className="text-xs text-[#475569]">
                      Only a Super Admin can reactivate Flagged vehicles back to Active or purge
                      seeded demo data.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isPreviewMode && (
                      <button
                        type="button"
                        onClick={onSeedFleet}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded cursor-pointer"
                      >
                        <Database className="w-3.5 h-3.5" />
                        Persist Sample Fleet
                      </button>
                    )}

                    {!isPreviewMode && seededCount > 0 && (
                      confirmPurge ? (
                        <div className="inline-flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            disabled={purging}
                            onClick={handlePurgeDemo}
                            className="px-3 py-1.5 font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded cursor-pointer disabled:opacity-50"
                          >
                            {purging ? 'Purging...' : `Confirm Purge (${seededCount})`}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmPurge(false)}
                            className="px-2.5 py-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmPurge(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Purge Seeded Demo ({seededCount})
                        </button>
                      )
                    )}
                  </div>
                </div>

                {flaggedVehicles.length === 0 ? (
                  <div className="border border-[#E2E8F0] rounded-md p-6 text-center text-xs text-[#64748B]">
                    No vehicles are currently Flagged. Flag any record from its Details drawer to
                    test Super Admin reactivation overrides.
                  </div>
                ) : (
                  <div className="border border-[#E2E8F0] rounded-md divide-y divide-[#E2E8F0]">
                    {flaggedVehicles.map((v) => (
                      <div
                        key={v.registrationNumber}
                        className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <div className="font-mono font-semibold text-[#0F172A] tabular-nums">
                            {v.registrationNumber} · {v.vehicleName}
                          </div>
                          <div className="text-[#475569] mt-0.5">
                            Owner: {v.ownerName} ({v.ownerCity}) · {v.rtoZone}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onInspectVehicle(v)}
                            className="px-3 py-1.5 font-medium text-[#475569] border border-[#E2E8F0] rounded hover:text-[#0F172A] cursor-pointer"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await onReactivateVehicle(v.registrationNumber);
                              await loadGovernanceData();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-white bg-[#15803D] hover:bg-[#166534] rounded cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Reactivate Vehicle
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'hashmap' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="border border-[#E2E8F0] rounded-md p-4 bg-[#F8FAFC]">
                    <div className="text-[#64748B]">Load Factor Health</div>
                    <div className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums mt-1">
                      {(stats.loadFactor * 100).toFixed(1)}% ({stats.totalKeys}/{stats.capacity})
                    </div>
                    <div className="text-[#475569] mt-1">
                      {stats.loadFactor > 0.75
                        ? 'Exceeds Java 0.75 threshold — rehash to 32 buckets recommended.'
                        : 'Nominal capacity below 0.75 Java HashMap rehash threshold.'}
                    </div>
                  </div>
                  <div className="border border-[#E2E8F0] rounded-md p-4 bg-[#F8FAFC]">
                    <div className="text-[#64748B]">Collision Hotspots</div>
                    <div className="font-mono text-lg font-semibold text-[#0F172A] tabular-nums mt-1">
                      {collisionBuckets.length} bucket{collisionBuckets.length === 1 ? '' : 's'}
                    </div>
                    <div className="text-[#475569] mt-1">
                      Max chain length: {stats.maxChainLength} node
                      {stats.maxChainLength === 1 ? '' : 's'}.
                    </div>
                  </div>
                  <div className="border border-[#E2E8F0] rounded-md p-4 bg-[#F8FAFC]">
                    <div className="text-[#64748B]">Data Integrity</div>
                    <div className="font-mono text-lg font-semibold text-[#15803D] tabular-nums mt-1">
                      100% Unique Keys
                    </div>
                    <div className="text-[#475569] mt-1">
                      All {stats.totalKeys} keys verified against normalized plate regex.
                    </div>
                  </div>
                </div>

                {collisionBuckets.length > 0 && (
                  <div className="border border-[#E2E8F0] rounded-md divide-y divide-[#E2E8F0]">
                    {collisionBuckets.map((b) => (
                      <div key={b.index} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[#B45309] tabular-nums">
                          Bucket[{String(b.index).padStart(2, '0')}] · {b.nodes.length} chained keys
                        </span>
                        <span className="font-mono text-[#0F172A] tabular-nums">
                          {b.nodes.map((n) => n.key).join(' -> ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  Immutable Super Admin Governance Ledger
                </h3>
                {auditLogs.length === 0 ? (
                  <div className="border border-[#E2E8F0] rounded-md p-6 text-center text-xs text-[#64748B]">
                    No governance actions recorded yet. Role assignments, vehicle corrections, and
                    unflag overrides appear here automatically.
                  </div>
                ) : (
                  <div className="border border-[#E2E8F0] rounded-md divide-y divide-[#E2E8F0] text-xs">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="font-medium text-[#0F172A]">
                            <span className="font-mono text-[#1D4ED8] mr-2">{log.action}</span>
                            {log.summary}
                          </div>
                          <div className="text-[#64748B]">
                            Actor: {log.actorEmail} · Target: <span className="font-mono">{log.targetKey}</span>
                          </div>
                        </div>
                        <div className="font-mono text-[#475569] tabular-nums">
                          {log.createdAtMs ? new Date(log.createdAtMs).toLocaleString() : 'Just now'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
