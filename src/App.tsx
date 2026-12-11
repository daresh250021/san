import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Copy, LogOut, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HashMapInspector } from './components/HashMapInspector';
import { JdbcExportSection } from './components/JdbcExportSection';
import { PlateLookupHero } from './components/PlateLookupHero';
import { RegisterVehicleModal } from './components/RegisterVehicleModal';
import { RegistryTable } from './components/RegistryTable';
import { SuperAdminConsole } from './components/SuperAdminConsole';
import { TopBar } from './components/TopBar';
import { TransferOwnershipModal } from './components/TransferOwnershipModal';
import { VehicleDetailsDrawer } from './components/VehicleDetailsDrawer';
import { auth, signInOfficerWithGoogle, signOutOfficer } from './lib/firebase';
import {
  buildHashMapIndex,
  performHashMapLookup,
  SAMPLE_FLEET_VEHICLES,
} from './lib/hashmap';
import {
  deleteVehicleInDb,
  fetchPublicVehicles,
  formatFriendlyError,
  registerVehicleInDb,
  resolveUserRole,
  seedSampleFleetInDb,
  superAdminCorrectVehicleInDb,
  transferOwnershipInDb,
  updateVehicleStatusInDb,
} from './lib/rtoService';
import type {
  RegisterVehicleInput,
  SuperAdminVehicleCorrectionInput,
  TransferOwnershipInput,
  UserRole,
  VehicleRecord,
  VehicleStatus,
  VehicleType,
} from './types/rto';

function RtoRegistryApp() {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('public');
  const [authReady, setAuthReady] = useState(false);

  const [dbVehicles, setDbVehicles] = useState<VehicleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [lookupQuery, setLookupQuery] = useState('TN-09-AB-4821');
  const [searchFilter, setSearchFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | VehicleType>('All');
  const [capacity, setCapacity] = useState<16 | 32>(16);

  const [registerOpen, setRegisterOpen] = useState(false);
  const [transferTarget, setTransferTarget] = useState<VehicleRecord | null>(null);
  const [inspectedRegNo, setInspectedRegNo] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await fetchPublicVehicles();
      setDbVehicles(list);
    } catch (err) {
      setLoadError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      const role = await resolveUserRole(firebaseUser);
      setUserRole(role);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const isPreviewMode = !loading && dbVehicles.length === 0;
  const activeVehicles = isPreviewMode ? SAMPLE_FLEET_VEHICLES : dbVehicles;

  const { buckets, stats } = useMemo(
    () => buildHashMapIndex(activeVehicles, capacity),
    [activeVehicles, capacity],
  );

  const lookupResult = useMemo(() => {
    if (!lookupQuery.trim()) return null;
    return performHashMapLookup(lookupQuery, buckets, capacity);
  }, [lookupQuery, buckets, capacity]);

  const inspectedVehicle = useMemo(
    () =>
      inspectedRegNo
        ? activeVehicles.find((v) => v.registrationNumber === inspectedRegNo) ?? null
        : null,
    [activeVehicles, inspectedRegNo],
  );

  const handleSignIn = async () => {
    setLoadError(null);
    try {
      await signInOfficerWithGoogle();
      showToast('Signed in to RTO Desk.');
    } catch (err) {
      setLoadError(formatFriendlyError(err));
    }
  };

  const handleSignOut = async () => {
    await signOutOfficer();
    setUserRole('public');
    showToast('Signed out of RTO Desk.');
  };

  const handleSeedFleet = async () => {
    if (!user) {
      await handleSignIn();
      return;
    }
    setSeeding(true);
    setLoadError(null);
    try {
      const count = await seedSampleFleetInDb(user.uid);
      await loadVehicles();
      showToast(
        count > 0
          ? `Persisted ${count} sample RTO vehicles to the live database.`
          : 'Sample fleet is already stored in the database.',
      );
    } catch (err) {
      setLoadError(formatFriendlyError(err));
    } finally {
      setSeeding(false);
    }
  };

  const handleRegisterVehicle = async (input: RegisterVehicleInput) => {
    if (!user) throw new Error('Officer sign-in is required to register vehicles.');
    await registerVehicleInDb(input, user.uid);
    await loadVehicles();
    setLookupQuery(input.registrationNumber);
    showToast(`Registered ${input.registrationNumber} and indexed in HashMap.`);
  };

  const handleTransferOwnership = async (input: TransferOwnershipInput) => {
    if (!user) throw new Error('Officer sign-in is required to transfer ownership.');
    if (isPreviewMode) {
      await seedSampleFleetInDb(user.uid);
    }
    await transferOwnershipInDb(input, user.uid);
    await loadVehicles();
    setLookupQuery(input.registrationNumber);
    showToast(`Ownership transferred for ${input.registrationNumber}.`);
  };

  const handleUpdateStatus = async (regNo: string, status: VehicleStatus) => {
    if (!user) return;
    await updateVehicleStatusInDb(
      regNo,
      status,
      user.uid,
      user.email ?? undefined,
      userRole === 'super_admin',
    );
    await loadVehicles();
    showToast(`Updated ${regNo} status to ${status}.`);
  };

  const handleSuperAdminCorrect = async (input: SuperAdminVehicleCorrectionInput) => {
    if (!user || userRole !== 'super_admin') return;
    await superAdminCorrectVehicleInDb(input, user.uid, user.email ?? '');
    await loadVehicles();
    showToast(`Super Admin corrected ${input.registrationNumber}.`);
  };

  const handleDeleteVehicle = async (regNo: string) => {
    if (!user) return;
    await deleteVehicleInDb(
      regNo,
      user.uid,
      user.email ?? undefined,
      userRole === 'super_admin',
    );
    await loadVehicles();
    showToast(`Decommissioned ${regNo} from registry.`);
  };

  const handleCopyUid = async () => {
    if (!user) return;
    await navigator.clipboard.writeText(user.uid);
    showToast('Copied your Firebase UID to clipboard.');
  };

  const quickSamplePlates = activeVehicles.slice(0, 5).map((v) => v.registrationNumber);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar
        user={user}
        onSignIn={handleSignIn}
        onOpenRegister={() => setRegisterOpen(true)}
      />

      {/* Officer / Super Admin Workspace Status Bar */}
      <div className="border-b border-[#E2E8F0] bg-[#F1F5F9]">
        <div className="max-w-[1200px] mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[#475569]">
            {isPreviewMode ? (
              <>
                <span className="font-medium text-[#0F172A]">Sample Registry Preview</span>
                <span aria-hidden="true">·</span>
                <span>
                  Showing 8 reference vehicles in-memory. Sign in as RTO Officer or Super Admin to
                  persist live records.
                </span>
              </>
            ) : (
              <>
                <span className="font-medium text-[#0F172A]">Live Database Synced</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{dbVehicles.length} registered vehicles</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {authReady && user ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-[#0F172A] font-medium">
                  {userRole === 'super_admin' && (
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  )}
                  {userRole === 'super_admin' ? 'Role: Super Admin' : 'Role: RTO Officer'}
                </span>
                <span className="text-[#CBD5E1]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#475569]">{user.email}</span>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  title="Copy Firebase UID"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  UID
                </button>
                {userRole === 'super_admin' && (
                  <a
                    href="#super-admin"
                    className="font-medium text-[#1D4ED8] hover:underline whitespace-nowrap"
                  >
                    Super Admin Console
                  </a>
                )}
                {isPreviewMode && (
                  <button
                    type="button"
                    onClick={handleSeedFleet}
                    disabled={seeding}
                    className="font-medium text-[#1D4ED8] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {seeding ? 'Persisting...' : 'Persist Sample Fleet'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRegisterOpen(true)}
                  className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Registration
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Sign in with Google for Officer / Super Admin Access
              </button>
            )}
            <button
              type="button"
              onClick={loadVehicles}
              aria-label="Refresh vehicle list"
              className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Inline Error Banner */}
      {loadError && (
        <div className="max-w-[1200px] mx-auto w-full px-6 pt-4">
          <div className="border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs rounded-md px-4 py-3 flex items-center justify-between gap-4">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => setLoadError(null)}
              className="font-medium underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        <PlateLookupHero
          lookupQuery={lookupQuery}
          onLookupQueryChange={setLookupQuery}
          lookupResult={lookupResult}
          quickSamplePlates={quickSamplePlates}
          onSelectVehicleForInspection={(v) => setInspectedRegNo(v.registrationNumber)}
          onTransferClick={(v) => setTransferTarget(v)}
          capacity={capacity}
        />

        <RegistryTable
          vehicles={activeVehicles}
          loading={loading}
          searchFilter={searchFilter}
          onSearchFilterChange={setSearchFilter}
          typeFilter={typeFilter}
          onTypeFilterChange={setTypeFilter}
          highlightedRegNo={lookupResult?.found?.registrationNumber ?? null}
          capacity={capacity}
          onInspectVehicle={(v) => setInspectedRegNo(v.registrationNumber)}
          onTransferVehicle={(v) => setTransferTarget(v)}
          onOpenRegister={() => (user ? setRegisterOpen(true) : handleSignIn())}
          isSignedIn={Boolean(user)}
          onSeedSampleFleet={handleSeedFleet}
          seeding={seeding}
        />

        <HashMapInspector
          buckets={buckets}
          stats={stats}
          capacity={capacity}
          onCapacityChange={setCapacity}
          activeTrace={lookupResult?.trace ?? null}
          highlightedRegNo={lookupResult?.found?.registrationNumber ?? null}
          onSelectBucketNode={(v) => {
            setLookupQuery(v.registrationNumber);
            setInspectedRegNo(v.registrationNumber);
          }}
        />

        {user && userRole === 'super_admin' && (
          <SuperAdminConsole
            currentUserUid={user.uid}
            currentUserEmail={user.email ?? ''}
            vehicles={activeVehicles}
            buckets={buckets}
            stats={stats}
            isPreviewMode={isPreviewMode}
            onReactivateVehicle={(regNo) => handleUpdateStatus(regNo, 'Active')}
            onInspectVehicle={(v) => setInspectedRegNo(v.registrationNumber)}
            onSeedFleet={handleSeedFleet}
            onAfterMutation={async (msg) => {
              await loadVehicles();
              showToast(msg);
            }}
          />
        )}

        <JdbcExportSection />
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>CivicRTO · Vehicle Registration &amp; HashMap Registry Portal</span>
          <span>
            4 Core Registry Columns · O(1) Plate Index · Super Admin Governance · Java JDBC + MySQL
          </span>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <RegisterVehicleModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onSubmit={handleRegisterVehicle}
        capacity={capacity}
      />

      <TransferOwnershipModal
        vehicle={transferTarget}
        onClose={() => setTransferTarget(null)}
        onSubmit={handleTransferOwnership}
        isPreviewMode={isPreviewMode}
        isSignedIn={Boolean(user)}
        onSignIn={handleSignIn}
      />

      <VehicleDetailsDrawer
        vehicle={inspectedVehicle}
        onClose={() => setInspectedRegNo(null)}
        capacity={capacity}
        isPreviewMode={isPreviewMode}
        user={user}
        userRole={userRole}
        onRequestTransfer={(v) => {
          setInspectedRegNo(null);
          setTransferTarget(v);
        }}
        onUpdateStatus={handleUpdateStatus}
        onSuperAdminCorrect={handleSuperAdminCorrect}
        onDeleteVehicle={handleDeleteVehicle}
      />

      {/* Action Confirmation Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-[#0F172A] text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RtoRegistryApp />
    </ErrorBoundary>
  );
}
