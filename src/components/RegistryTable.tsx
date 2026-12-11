import { ArrowRightLeft, CheckCircle2, Eye, Plus, Search, ShieldAlert } from 'lucide-react';
import { computeHashTrace } from '../lib/hashmap';
import type { VehicleRecord, VehicleType } from '../types/rto';

interface RegistryTableProps {
  vehicles: VehicleRecord[];
  loading: boolean;
  searchFilter: string;
  onSearchFilterChange: (value: string) => void;
  typeFilter: 'All' | VehicleType;
  onTypeFilterChange: (type: 'All' | VehicleType) => void;
  highlightedRegNo: string | null;
  capacity: number;
  onInspectVehicle: (vehicle: VehicleRecord) => void;
  onTransferVehicle: (vehicle: VehicleRecord) => void;
  onOpenRegister: () => void;
  isSignedIn: boolean;
  onSeedSampleFleet: () => void;
  seeding: boolean;
}

const VEHICLE_FILTERS: Array<'All' | VehicleType> = [
  'All',
  'Sedan',
  'SUV',
  'Two-Wheeler',
  'Commercial',
  'EV',
];

export function RegistryTable({
  vehicles,
  loading,
  searchFilter,
  onSearchFilterChange,
  typeFilter,
  onTypeFilterChange,
  highlightedRegNo,
  capacity,
  onInspectVehicle,
  onTransferVehicle,
  onOpenRegister,
  isSignedIn,
  onSeedSampleFleet,
  seeding,
}: RegistryTableProps) {
  const filtered = vehicles.filter((v) => {
    const matchesType = typeFilter === 'All' || v.vehicleType === typeFilter;
    const q = searchFilter.trim().toLowerCase();
    if (!q) return matchesType;
    return (
      matchesType &&
      (v.registrationNumber.toLowerCase().includes(q) ||
        v.vehicleName.toLowerCase().includes(q) ||
        v.ownerName.toLowerCase().includes(q) ||
        v.ownerCity.toLowerCase().includes(q))
    );
  });

  return (
    <section id="registry-table" className="max-w-[1200px] mx-auto px-6 py-10 space-y-5">
      {/* Section Header & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
            Vehicle Registration Ledger
          </h2>
          <p className="text-sm text-[#475569]">
            Indexed records with Vehicle, Owner, Registration Number, and Ownership Transfer history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Live Table Search */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => onSearchFilterChange(e.target.value)}
              placeholder="Filter plate, vehicle, owner..."
              aria-label="Filter registry table"
              className="h-9 w-60 pl-9 pr-3 bg-white border border-[#CBD5E1] rounded-md text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          {/* Segmented Vehicle Type Filter */}
          <div
            role="tablist"
            aria-label="Filter by vehicle class"
            className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-md border border-[#E2E8F0] overflow-x-auto"
          >
            {VEHICLE_FILTERS.map((type) => (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={typeFilter === type}
                onClick={() => onTypeFilterChange(type)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  typeFilter === type
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main 4-Column Data Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-11 bg-[#F1F5F9] rounded animate-pulse"
                aria-hidden="true"
              />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="p-10 text-center space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                No Vehicles Registered in Database Yet
              </h3>
              <p className="text-sm text-[#475569] max-w-md mx-auto">
                Register the first vehicle or load a sample RTO fleet to inspect live HashMap
                bucket allocation and ownership transfers.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenRegister}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Register First Vehicle
              </button>
              {isSignedIn && (
                <button
                  type="button"
                  onClick={onSeedSampleFleet}
                  disabled={seeding}
                  className="px-4 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-md transition-colors cursor-pointer disabled:opacity-50"
                >
                  {seeding ? 'Loading Sample Fleet...' : 'Load Sample RTO Fleet'}
                </button>
              )}
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[#475569]">
              No vehicles match your current filter criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchFilterChange('');
                onTypeFilterChange('All');
              }}
              className="text-sm font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                  <th className="py-3 px-4">Vehicle</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4">Registration Number</th>
                  <th className="py-3 px-4">Ownership Transfer</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filtered.map((vehicle) => {
                  const isHighlighted = highlightedRegNo === vehicle.registrationNumber;
                  const trace = computeHashTrace(vehicle.registrationNumber, capacity);
                  return (
                    <tr
                      key={vehicle.registrationNumber}
                      className={`transition-colors ${
                        isHighlighted ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {/* Column 1: Vehicle */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#0F172A]">{vehicle.vehicleName}</div>
                        <div className="text-xs text-[#64748B] flex items-center gap-1.5 tabular-nums">
                          <span>{vehicle.vehicleType}</span>
                          <span aria-hidden="true">·</span>
                          <span>{vehicle.fuelType}</span>
                          <span aria-hidden="true">·</span>
                          <span>{vehicle.manufactureYear}</span>
                        </div>
                      </td>

                      {/* Column 2: Owner */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#0F172A]">{vehicle.ownerName}</div>
                        <div className="text-xs text-[#64748B] flex items-center gap-1.5">
                          <span>{vehicle.ownerCity}</span>
                          <span aria-hidden="true">·</span>
                          <span>{vehicle.rtoZone}</span>
                        </div>
                      </td>

                      {/* Column 3: Registration Number (HashMap Key + Bucket) */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-semibold text-[#0F172A] tabular-nums">
                          {vehicle.registrationNumber}
                        </div>
                        <div className="text-xs flex items-center gap-1.5 mt-0.5 tabular-nums">
                          {vehicle.status === 'Flagged' ? (
                            <span className="inline-flex items-center gap-1 text-[#B91C1C] font-medium">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Flagged
                            </span>
                          ) : vehicle.status === 'Transferred' ? (
                            <span className="inline-flex items-center gap-1 text-[#B45309] font-medium">
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              Transferred
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Active
                            </span>
                          )}
                          <span className="text-[#CBD5E1]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono text-[#475569]">
                            Bucket[{String(trace.bucketIndex).padStart(2, '0')}]
                          </span>
                        </div>
                      </td>

                      {/* Column 4: Ownership Transfer */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-xs font-medium text-[#0F172A] tabular-nums">
                          {vehicle.transferCount === 0
                            ? '0 transfers (Original owner)'
                            : `${vehicle.transferCount} transfer${vehicle.transferCount === 1 ? '' : 's'}`}
                        </div>
                        <div className="text-xs text-[#64748B] tabular-nums">
                          {vehicle.lastTransferDate
                            ? `Last transfer: ${vehicle.lastTransferDate}`
                            : 'No prior transfers'}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onInspectVehicle(vehicle)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:text-[#0F172A] border border-[#E2E8F0] hover:border-[#CBD5E1] rounded bg-white transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Details
                          </button>
                          <button
                            type="button"
                            onClick={() => onTransferVehicle(vehicle)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] hover:text-white border border-[#BFDBFE] hover:bg-[#1D4ED8] hover:border-[#1D4ED8] rounded bg-[#EFF6FF] transition-colors cursor-pointer"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            Transfer
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
