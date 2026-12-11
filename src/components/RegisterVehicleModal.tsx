import { useState } from 'react';
import { X } from 'lucide-react';
import { computeHashTrace } from '../lib/hashmap';
import { normalizeRegNumber, validateRegisterInput } from '../lib/validation';
import type { FuelType, RegisterVehicleInput, VehicleType } from '../types/rto';

interface RegisterVehicleModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: RegisterVehicleInput) => Promise<void>;
  capacity: number;
}

const INITIAL_FORM: RegisterVehicleInput = {
  registrationNumber: '',
  vehicleName: '',
  vehicleType: 'Sedan',
  fuelType: 'Petrol',
  manufactureYear: 2026,
  rtoZone: 'TN-09 Chennai West',
  ownerName: '',
  ownerCity: '',
  ownerPhone: '',
  ownerEmail: '',
  ownerAddress: '',
  chassisNumber: '',
  engineNumber: '',
};

export function RegisterVehicleModal({
  open,
  onClose,
  onSubmit,
  capacity,
}: RegisterVehicleModalProps) {
  const [form, setForm] = useState<RegisterVehicleInput>(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const normalizedPlate = normalizeRegNumber(form.registrationNumber);
  const previewTrace = normalizedPlate
    ? computeHashTrace(normalizedPlate, capacity)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const payload: RegisterVehicleInput = {
      ...form,
      registrationNumber: normalizedPlate,
    };
    const validationError = validateRegisterInput(payload);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload);
      setForm(INITIAL_FORM);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register vehicle.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="register-modal-title"
      className="fixed inset-0 z-50 bg-[#0F172A]/40 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
          <div>
            <h2 id="register-modal-title" className="font-display text-lg font-semibold text-[#0F172A]">
              Register New Vehicle
            </h2>
            <p className="text-xs text-[#64748B]">
              Inserts a new entry into the database and indexes the registration number key in the HashMap.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close registration modal"
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] text-xs rounded-md px-3.5 py-2.5">
              {error}
            </div>
          )}

          {/* HashMap Key Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Registration Number (HashMap Key)
              </label>
              <input
                type="text"
                required
                value={form.registrationNumber}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, registrationNumber: e.target.value.toUpperCase() }))
                }
                placeholder="TN-09-CD-9102"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md font-mono text-sm uppercase text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
              {previewTrace && (
                <div className="mt-1 font-mono text-[11px] text-[#1D4ED8] tabular-nums">
                  Maps to Bucket[{String(previewTrace.bucketIndex).padStart(2, '0')}] (hashCode{' '}
                  {previewTrace.rawHashCode})
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Issuing RTO Zone
              </label>
              <input
                type="text"
                required
                value={form.rtoZone}
                onChange={(e) => setForm((prev) => ({ ...prev, rtoZone: e.target.value }))}
                placeholder="TN-09 Chennai West"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {/* Vehicle Details */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 border-t border-[#E2E8F0] pt-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Vehicle Make &amp; Model
              </label>
              <input
                type="text"
                required
                value={form.vehicleName}
                onChange={(e) => setForm((prev) => ({ ...prev, vehicleName: e.target.value }))}
                placeholder="Toyota Innova Hycross"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Class</label>
              <select
                value={form.vehicleType}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, vehicleType: e.target.value as VehicleType }))
                }
                className="w-full h-10 px-2.5 border border-[#CBD5E1] rounded-md text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Two-Wheeler">Two-Wheeler</option>
                <option value="Commercial">Commercial</option>
                <option value="EV">EV</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Fuel</label>
              <select
                value={form.fuelType}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, fuelType: e.target.value as FuelType }))
                }
                className="w-full h-10 px-2.5 border border-[#CBD5E1] rounded-md text-sm bg-white text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="Electric">Electric</option>
                <option value="Hybrid">Hybrid</option>
                <option value="CNG">CNG</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">Year</label>
              <input
                type="number"
                min={1980}
                max={2030}
                required
                value={form.manufactureYear}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    manufactureYear: Number(e.target.value) || 2026,
                  }))
                }
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md font-mono text-sm text-[#0F172A] tabular-nums focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Chassis No.
              </label>
              <input
                type="text"
                required
                value={form.chassisNumber}
                onChange={(e) => setForm((prev) => ({ ...prev, chassisNumber: e.target.value }))}
                placeholder="MALC381CLPM"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md font-mono text-xs uppercase text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Engine No.
              </label>
              <input
                type="text"
                required
                value={form.engineNumber}
                onChange={(e) => setForm((prev) => ({ ...prev, engineNumber: e.target.value }))}
                placeholder="G4FLPM839201"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md font-mono text-xs uppercase text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {/* Initial Owner Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#E2E8F0] pt-4">
            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Owner Full Name
              </label>
              <input
                type="text"
                required
                value={form.ownerName}
                onChange={(e) => setForm((prev) => ({ ...prev, ownerName: e.target.value }))}
                placeholder="Priya Venkatesh"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">City</label>
              <input
                type="text"
                required
                value={form.ownerCity}
                onChange={(e) => setForm((prev) => ({ ...prev, ownerCity: e.target.value }))}
                placeholder="Chennai"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Owner Phone (Officer Private Record)
              </label>
              <input
                type="text"
                required
                value={form.ownerPhone}
                onChange={(e) => setForm((prev) => ({ ...prev, ownerPhone: e.target.value }))}
                placeholder="+91-98401-55120"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md font-mono text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Owner Email (Optional)
              </label>
              <input
                type="email"
                value={form.ownerEmail}
                onChange={(e) => setForm((prev) => ({ ...prev, ownerEmail: e.target.value }))}
                placeholder="owner@example.com"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#0F172A] mb-1">
                Registered Address (Officer Private Record)
              </label>
              <input
                type="text"
                required
                value={form.ownerAddress}
                onChange={(e) => setForm((prev) => ({ ...prev, ownerAddress: e.target.value }))}
                placeholder="42 Anna Nagar West Extension, Chennai 600101"
                className="w-full h-10 px-3 border border-[#CBD5E1] rounded-md text-sm text-[#0F172A] focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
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
              {submitting ? 'Registering...' : 'Save Registration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
