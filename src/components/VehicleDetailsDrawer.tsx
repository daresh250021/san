import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRightLeft,
  CheckCircle2,
  Edit3,
  Lock,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { computeHashTrace, SAMPLE_TRANSFERS_BY_REG } from '../lib/hashmap';
import {
  fetchPrivateDetails,
  fetchTransfersForVehicle,
  formatFriendlyError,
} from '../lib/rtoService';
import type {
  FuelType,
  OwnershipTransferRecord,
  SuperAdminVehicleCorrectionInput,
  UserRole,
  VehiclePrivateDetails,
  VehicleRecord,
  VehicleStatus,
  VehicleType,
} from '../types/rto';

interface VehicleDetailsDrawerProps {
  vehicle: VehicleRecord | null;
  onClose: () => void;
  capacity: number;
  isPreviewMode: boolean;
  user: User | null;
  userRole: UserRole;
  onRequestTransfer: (vehicle: VehicleRecord) => void;
  onUpdateStatus: (regNo: string, status: VehicleStatus) => Promise<void>;
  onSuperAdminCorrect: (input: SuperAdminVehicleCorrectionInput) => Promise<void>;
  onDeleteVehicle: (regNo: string) => Promise<void>;
}

export function VehicleDetailsDrawer({
  vehicle,
  onClose,
  capacity,
  isPreviewMode,
  user,
  userRole,
  onRequestTransfer,
  onUpdateStatus,
  onSuperAdminCorrect,
  onDeleteVehicle,
}: VehicleDetailsDrawerProps) {
  const [transfers, setTransfers] = useState<OwnershipTransferRecord[]>([]);
  const [privateDetails, setPrivateDetails] = useState<VehiclePrivateDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [drawerError, setDrawerError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editVehicleName, setEditVehicleName] = useState('');
  const [editVehicleType, setEditVehicleType] = useState<VehicleType>('Sedan');
  const [editFuelType, setEditFuelType] = useState<FuelType>('Petrol');
  const [editYear, setEditYear] = useState(2024);
  const [editZone, setEditZone] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editOwnerCity, setEditOwnerCity] = useState('');
  const [editStatus, setEditStatus] = useState<VehicleStatus>('Active');

  const isSuperAdmin = userRole === 'super_admin';

  const canReadPrivate = Boolean(
    user &&
      vehicle &&
      !isPreviewMode &&
      (isSuperAdmin || user.uid === vehicle.createdByUid),
  );
  const canDelete = Boolean(
    user &&
      vehicle &&
      !isPreviewMode &&
      (isSuperAdmin || user.uid === vehicle.createdByUid),
  );
  const canFlag = Boolean(
    user &&
      vehicle &&
      !isPreviewMode &&
      vehicle.status !== 'Flagged' &&
      (isSuperAdmin || user.uid === vehicle.createdByUid || vehicle.isSeededDemo),
  );
  const canUnflag = Boolean(
    user && vehicle && !isPreviewMode && vehicle.status === 'Flagged' && isSuperAdmin,
  );

  useEffect(() => {
    if (!vehicle) return;
    setEditing(false);
    setConfirmDelete(false);
    setDrawerError(null);
    setEditVehicleName(vehicle.vehicleName);
    setEditVehicleType(vehicle.vehicleType);
    setEditFuelType(vehicle.fuelType);
    setEditYear(vehicle.manufactureYear);
    setEditZone(vehicle.rtoZone);
    setEditOwnerName(vehicle.ownerName);
    setEditOwnerCity(vehicle.ownerCity);
    setEditStatus(vehicle.status);

    let active = true;

    const loadDetails = async () => {
      if (isPreviewMode) {
        setTransfers(SAMPLE_TRANSFERS_BY_REG[vehicle.registrationNumber] ?? []);
        setPrivateDetails(null);
        return;
      }
      setLoading(true);
      try {
        const txList = await fetchTransfersForVehicle(vehicle.registrationNumber);
        if (active) setTransfers(txList);

        if (canReadPrivate) {
          const priv = await fetchPrivateDetails(vehicle.registrationNumber);
          if (active) setPrivateDetails(priv);
        } else if (active) {
          setPrivateDetails(null);
        }
      } catch (err) {
        if (active) {
          setDrawerError(formatFriendlyError(err));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDetails();
    return () => {
      active = false;
    };
  }, [vehicle, isPreviewMode, canReadPrivate]);

  if (!vehicle) return null;

  const trace = computeHashTrace(vehicle.registrationNumber, capacity);

  const handleSaveCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    setDrawerError(null);
    setActionBusy(true);
    try {
      await onSuperAdminCorrect({
        registrationNumber: vehicle.registrationNumber,
        vehicleName: editVehicleName,
        vehicleType: editVehicleType,
        fuelType: editFuelType,
        manufactureYear: editYear,
        rtoZone: editZone,
        ownerName: editOwnerName,
        ownerCity: editOwnerCity,
        status: editStatus,
      });
      setEditing(false);
    } catch (err) {
      setDrawerError(formatFriendlyError(err));
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-vehicle-title"
      className="fixed inset-0 z-50 bg-[#0F172A]/40 flex justify-end"
    >
      <div className="bg-white border-l border-[#E2E8F0] max-w-lg w-full h-full overflow-y-auto flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0] sticky top-0 bg-white z-10">
          <div>
            <div className="font-mono text-base font-semibold text-[#0F172A] tabular-nums">
              {vehicle.registrationNumber}
            </div>
            <h2 id="drawer-vehicle-title" className="text-sm text-[#475569]">
              {vehicle.vehicleName} · {vehicle.rtoZone}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {isSuperAdmin && !isPreviewMode && (
              <button
                type="button"
                onClick={() => setEditing((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#1D4ED8] border border-[#BFDBFE] bg-[#EFF6FF] rounded cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                {editing ? 'Cancel Edit' : 'Super Admin Edit'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close details drawer"
              className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {drawerError && (
            <div className="border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs rounded-md px-3.5 py-2.5">
              {drawerError}
            </div>
          )}

          {editing && isSuperAdmin ? (
            <form
              onSubmit={handleSaveCorrection}
              className="border border-[#BFDBFE] bg-[#EFF6FF]/50 rounded-lg p-4 space-y-3 text-xs"
            >
              <div className="font-semibold text-[#0F172A]">
                Super Admin Record Correction
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-[#475569] mb-1">Vehicle Name</label>
                  <input
                    type="text"
                    required
                    value={editVehicleName}
                    onChange={(e) => setEditVehicleName(e.target.value)}
                    className="w-full h-9 px-2.5 bg-white border border-[#CBD5E1] rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[#475569] mb-1">Class</label>
                  <select
                    value={editVehicleType}
                    onChange={(e) => setEditVehicleType(e.target.value as VehicleType)}
                    className="w-full h-9 px-2 bg-white border border-[#CBD5E1] rounded text-xs"
                  >
                    <option value="Sedan">Sedan</option>
                    <option value="SUV">SUV</option>
                    <option value="Two-Wheeler">Two-Wheeler</option>
                    <option value="Commercial">Commercial</option>
                    <option value="EV">EV</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#475569] mb-1">Fuel</label>
                  <select
                    value={editFuelType}
                    onChange={(e) => setEditFuelType(e.target.value as FuelType)}
                    className="w-full h-9 px-2 bg-white border border-[#CBD5E1] rounded text-xs"
                  >
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Electric">Electric</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="CNG">CNG</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#475569] mb-1">Year</label>
                  <input
                    type="number"
                    min={1980}
                    max={2030}
                    required
                    value={editYear}
                    onChange={(e) => setEditYear(Number(e.target.value) || 2024)}
                    className="w-full h-9 px-2.5 bg-white border border-[#CBD5E1] rounded font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[#475569] mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as VehicleStatus)}
                    className="w-full h-9 px-2 bg-white border border-[#CBD5E1] rounded text-xs"
                  >
                    <option value="Active">Active</option>
                    <option value="Transferred">Transferred</option>
                    <option value="Flagged">Flagged</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-[#475569] mb-1">RTO Zone</label>
                  <input
                    type="text"
                    required
                    value={editZone}
                    onChange={(e) => setEditZone(e.target.value)}
                    className="w-full h-9 px-2.5 bg-white border border-[#CBD5E1] rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[#475569] mb-1">Owner Name</label>
                  <input
                    type="text"
                    required
                    value={editOwnerName}
                    onChange={(e) => setEditOwnerName(e.target.value)}
                    className="w-full h-9 px-2.5 bg-white border border-[#CBD5E1] rounded text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[#475569] mb-1">Owner City</label>
                  <input
                    type="text"
                    required
                    value={editOwnerCity}
                    onChange={(e) => setEditOwnerCity(e.target.value)}
                    className="w-full h-9 px-2.5 bg-white border border-[#CBD5E1] rounded text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-3 py-1.5 text-[#475569] border border-[#CBD5E1] bg-white rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="px-3 py-1.5 text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded font-medium cursor-pointer disabled:opacity-50"
                >
                  {actionBusy ? 'Saving...' : 'Apply Super Admin Correction'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-2 gap-4 text-xs border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]">
              <div>
                <span className="text-[#64748B] block">Current Owner</span>
                <span className="text-sm font-semibold text-[#0F172A]">{vehicle.ownerName}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Registered City</span>
                <span className="text-sm font-medium text-[#0F172A]">{vehicle.ownerCity}</span>
              </div>
              <div>
                <span className="text-[#64748B] block">Class &amp; Fuel</span>
                <span className="text-sm text-[#0F172A]">
                  {vehicle.vehicleType} · {vehicle.fuelType}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] block">Manufacture Year</span>
                <span className="font-mono text-sm text-[#0F172A] tabular-nums">
                  {vehicle.manufactureYear}
                </span>
              </div>
              <div>
                <span className="text-[#64748B] block">HashMap Bucket</span>
                <span className="font-mono text-sm font-semibold text-[#1D4ED8] tabular-nums">
                  Bucket[{String(trace.bucketIndex).padStart(2, '0')}] (N={capacity})
                </span>
              </div>
              <div>
                <span className="text-[#64748B] block">Registry Status</span>
                <span className="text-sm font-medium text-[#0F172A]">{vehicle.status}</span>
              </div>
            </div>
          )}

          {/* Officer-Restricted Private Identifiers */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
              <Lock className="w-3.5 h-3.5 text-[#475569]" />
              Officer Confidential Identifiers
            </div>
            {canReadPrivate && privateDetails ? (
              <div className="border border-[#E2E8F0] rounded-lg p-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#64748B] block">Chassis Number</span>
                  <span className="font-mono text-[#0F172A]">{privateDetails.chassisNumber}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Engine Number</span>
                  <span className="font-mono text-[#0F172A]">{privateDetails.engineNumber}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Owner Phone</span>
                  <span className="font-mono text-[#0F172A]">{privateDetails.ownerPhone}</span>
                </div>
                <div>
                  <span className="text-[#64748B] block">Owner Email</span>
                  <span className="text-[#0F172A] break-all">
                    {privateDetails.ownerEmail || 'Not provided'}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-[#64748B] block">Registered Address</span>
                  <span className="text-[#0F172A]">{privateDetails.ownerAddress}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#64748B] border border-[#E2E8F0] rounded-lg p-3.5 bg-[#F8FAFC]">
                Phone, address, chassis, and engine numbers are isolated for the registering RTO
                officer and Super Admins only.
              </p>
            )}
          </div>

          {/* Ownership Transfer Audit Timeline */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#0F172A]">
                Ownership Transfer Ledger ({vehicle.transferCount})
              </h3>
              <button
                type="button"
                onClick={() => onRequestTransfer(vehicle)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                Execute Transfer
              </button>
            </div>

            {loading ? (
              <div className="h-16 bg-[#F1F5F9] rounded animate-pulse" />
            ) : transfers.length === 0 ? (
              <div className="border border-[#E2E8F0] rounded-lg p-4 text-xs text-[#64748B]">
                No ownership transfers recorded. Registered to original owner ({vehicle.ownerName}).
              </div>
            ) : (
              <div className="space-y-2.5">
                {transfers.map((tx) => (
                  <div
                    key={tx.id}
                    className="border border-[#E2E8F0] rounded-lg p-3.5 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between font-medium text-[#0F172A]">
                      <span>Transfer #{tx.transferNumber} · {tx.transferReason}</span>
                      <span className="font-mono text-[#475569] tabular-nums">
                        {tx.transferDate}
                      </span>
                    </div>
                    <div className="text-[#475569]">
                      <span className="text-[#64748B]">From:</span> {tx.previousOwnerName}{' '}
                      <span className="text-[#64748B] mx-1">-&gt;</span>{' '}
                      <span className="text-[#64748B]">To:</span>{' '}
                      <span className="font-medium text-[#0F172A]">{tx.newOwnerName}</span> (
                      {tx.newOwnerCity})
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Officer & Super Admin Controls */}
        {(canFlag || canUnflag || canDelete) && (
          <div className="px-6 py-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
            {canFlag && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={async () => {
                  setActionBusy(true);
                  setDrawerError(null);
                  try {
                    await onUpdateStatus(vehicle.registrationNumber, 'Flagged');
                  } catch (err) {
                    setDrawerError(formatFriendlyError(err));
                  } finally {
                    setActionBusy(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B45309] border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF3C7] rounded cursor-pointer disabled:opacity-50"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Flag Record
              </button>
            )}

            {canUnflag && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={async () => {
                  setActionBusy(true);
                  setDrawerError(null);
                  try {
                    await onUpdateStatus(vehicle.registrationNumber, 'Active');
                  } catch (err) {
                    setDrawerError(formatFriendlyError(err));
                  } finally {
                    setActionBusy(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#15803D] hover:bg-[#166534] rounded cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Reactivate (Super Admin)
              </button>
            )}

            {canDelete && (
              confirmDelete ? (
                <div className="inline-flex items-center gap-2 ml-auto text-xs">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={async () => {
                      setActionBusy(true);
                      setDrawerError(null);
                      try {
                        await onDeleteVehicle(vehicle.registrationNumber);
                        onClose();
                      } catch (err) {
                        setDrawerError(formatFriendlyError(err));
                      } finally {
                        setActionBusy(false);
                      }
                    }}
                    className="px-3 py-1.5 font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded cursor-pointer disabled:opacity-50"
                  >
                    Confirm Decommission
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded cursor-pointer disabled:opacity-50 ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Decommission
                </button>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
