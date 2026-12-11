import { useEffect, useState } from 'react';
import { ArrowRightLeft, X } from 'lucide-react';
import { validateTransferInput } from '../lib/validation';
import type { TransferOwnershipInput, TransferReason, VehicleRecord } from '../types/rto';

interface TransferOwnershipModalProps {
  vehicle: VehicleRecord | null;
  onClose: () => void;
  onSubmit: (input: TransferOwnershipInput) => Promise<void>;
  isPreviewMode: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
}

export function TransferOwnershipModal({
  vehicle,
  onClose,
  onSubmit,
  isPreviewMode,
  isSignedIn,
  onSignIn,
}: TransferOwnershipModalProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [newOwnerName, setNewOwnerName] = useState('');
  const [newOwnerCity, setNewOwnerCity] = useState('');
  const [transferReason, setTransferReason] = useState<TransferReason>('Sale');
  const [transferDate, setTransferDate] = useState(todayIso);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (vehicle) {
      setNewOwnerName('');
      setNewOwnerCity(vehicle.ownerCity);
      setTransferReason('Sale');
      setTransferDate(new Date().toISOString().slice(0, 10));
      setError(null);
    }
  }, [vehicle]);

  if (!vehicle) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload: TransferOwnershipInput = {
      registrationNumber: vehicle.registrationNumber,
      newOwnerName,
      newOwnerCity,
      transferReason,
      transferDate,
    };

    const validationError = validateTransferInput(payload, vehicle.ownerName);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to transfer ownership.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
      className="fixed inset-0 z-50 bg-[#0F172A]/40 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-lg max-w-lg w-full">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-[#1D4ED8]" />
            <h2 id="transfer-modal-title" className="font-display text-lg font-semibold text-[#0F172A]">
              Transfer Vehicle Ownership
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close transfer modal"
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Current Registered State */}
          <div className="border border-[#E2E8F0] bg-[#F8FAFC] rounded-md p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                {vehicle.registrationNumber}
              </span>
              <span className="text-[#475569]">{vehicle.vehicleName}</span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
              <div>
                <span className="text-[#64748B] block">Current Owner</span>
                <span className="text-sm font-medium text-[#0F172A]">{vehicle.ownerName}</span>
              </div>
              <div className="text-right">
                <span className="text-[#64748B] block">Prior Transfers</span>
                <span className="font-mono text-sm font-medium text-[#0F172A] tabular-nums">
                  {vehicle.transferCount}
                </span>
              </div>
            </div>
          </div>

          {!isSignedIn ? (
            <div className="border border-[#E2E8F0] bg-[#F8FAFC] rounded-md p-4 space-y-3">
              <p className="text-xs text-[#475569] leading-relaxed">
                Ownership transfers write an immutable audit entry and update the live registry
                record. Sign in as an RTO Officer to authorize this transfer.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors cursor-pointer"
              >
                Officer Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {isPreviewMode && (
                <div className="border border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF] text-xs rounded-md px-3.5 py-2.5">
                  This record is currently in preview mode. Submitting will persist the sample fleet
                  to your live database first, then commit this ownership transfer atomically.
                </div>
              )}

              {error && (
                <div className="border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs rounded-md px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  New Owner Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newOwnerName}
                  onChange={(e) => setNewOwnerName(e.target.value)}
                  placeholder="Divya Venkataraman"
                  className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    New Owner City
                  </label>
                  <input
                    type="text"
                    required
                    value={newOwnerCity}
                    onChange={(e) => setNewOwnerCity(e.target.value)}
                    placeholder="Chennai"
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F172A] mb-1">
                    Transfer Date
                  </label>
                  <input
                    type="date"
                    required
                    value={transferDate}
                    onChange={(e) => setTransferDate(e.target.value)}
                    className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md font-mono text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F172A] mb-1">
                  Transfer Reason
                </label>
                <select
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value as TransferReason)}
                  className="w-full h-10 px-2.5 border border-[#CBD5E1] rounded-md text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
                >
                  <option value="Sale">Sale</option>
                  <option value="Family Transfer">Family Transfer</option>
                  <option value="Fleet Reassignment">Fleet Reassignment</option>
                  <option value="Inheritance">Inheritance</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A] border border-[#CBD5E1] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Executing Transfer...' : 'Confirm Ownership Transfer'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
