import { ArrowRight, CheckCircle2, Search, ShieldAlert, X } from 'lucide-react';
import type { LookupResult } from '../lib/hashmap';
import type { VehicleRecord } from '../types/rto';

interface PlateLookupHeroProps {
  lookupQuery: string;
  onLookupQueryChange: (value: string) => void;
  lookupResult: LookupResult | null;
  quickSamplePlates: string[];
  onSelectVehicleForInspection: (vehicle: VehicleRecord) => void;
  onTransferClick: (vehicle: VehicleRecord) => void;
  capacity: number;
}

export function PlateLookupHero({
  lookupQuery,
  onLookupQueryChange,
  lookupResult,
  quickSamplePlates,
  onSelectVehicleForInspection,
  onTransferClick,
  capacity,
}: PlateLookupHeroProps) {
  const hasQuery = lookupQuery.trim().length > 0;
  const matched = lookupResult?.found ?? null;

  return (
    <section id="plate-lookup" className="border-b border-[#E2E8F0] bg-white">
      <div className="max-w-[1200px] mx-auto px-6 py-10 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Civic Title + O(1) Plate Lookup */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#475569] tracking-wide">
                Regional Transport Office · Public Verification &amp; Officer Desk
              </p>
              <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#0F172A] text-balance">
                Vehicle Registration &amp; HashMap Ownership Registry
              </h1>
              <p className="text-[15px] text-[#475569] leading-relaxed max-w-2xl">
                Verify vehicle registration certificates in <span className="font-mono text-[#0F172A]">O(1)</span> average
                time using registration numbers as HashMap keys, execute audited ownership transfers, and export
                the equivalent Java JDBC + MySQL schema.
              </p>
            </div>

            {/* Lookup Input Form */}
            <div className="space-y-3">
              <label htmlFor="plate-search-input" className="sr-only">
                Lookup Registration Number
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="plate-search-input"
                    type="text"
                    value={lookupQuery}
                    onChange={(e) => onLookupQueryChange(e.target.value)}
                    placeholder="Enter registration number (e.g., TN-09-AB-4821)"
                    className="w-full h-11 pl-10 pr-10 bg-white border border-[#CBD5E1] rounded-md font-mono text-sm uppercase tracking-wider text-[#0F172A] placeholder:normal-case placeholder:tracking-normal placeholder:font-sans placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                  />
                  {hasQuery && (
                    <button
                      type="button"
                      onClick={() => onLookupQueryChange('')}
                      aria-label="Clear lookup input"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Test Plates */}
              {quickSamplePlates.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#475569]">
                  <span>Sample keys:</span>
                  {quickSamplePlates.slice(0, 5).map((plate) => (
                    <button
                      key={plate}
                      type="button"
                      onClick={() => onLookupQueryChange(plate)}
                      className={`font-mono tabular-nums underline-offset-4 hover:underline cursor-pointer transition-colors ${
                        lookupQuery.toUpperCase() === plate
                          ? 'text-[#1D4ED8] font-semibold underline'
                          : 'text-[#0F172A] hover:text-[#1D4ED8]'
                      }`}
                    >
                      {plate}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Live HashMap Resolution Trace & Certificate Card */}
          <div className="lg:col-span-5">
            <div className="border border-[#E2E8F0] rounded-lg bg-[#F8FAFC] p-5 space-y-4">
              <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] pb-3">
                <h2 className="font-display text-sm font-semibold text-[#0F172A]">
                  HashMap Key Resolution Trace
                </h2>
                <span className="font-mono text-xs text-[#475569] tabular-nums">
                  N = {capacity} buckets
                </span>
              </div>

              {!hasQuery || !lookupResult ? (
                <div className="space-y-2 py-2">
                  <p className="text-sm text-[#475569] leading-relaxed">
                    Type any registration number or pick a sample key to trace its{' '}
                    <span className="font-mono text-xs text-[#0F172A]">String.hashCode()</span> computation
                    and target bucket index live.
                  </p>
                  <div className="pt-2 font-mono text-xs text-[#64748B] space-y-1 tabular-nums">
                    <div>1. normalize(key) -&gt; uppercase plate</div>
                    <div>2. spread = hash ^ (hash &gt;&gt;&gt; 16)</div>
                    <div>3. bucket = spread &amp; ({capacity} - 1)</div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Mathematical Hash Trace */}
                  <div className="grid grid-cols-3 gap-3 text-xs bg-white border border-[#E2E8F0] rounded-md p-3">
                    <div>
                      <div className="text-[#64748B]">hashCode()</div>
                      <div className="font-mono font-medium text-[#0F172A] tabular-nums truncate">
                        {lookupResult.trace.rawHashCode}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Target Bucket</div>
                      <div className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                        Bucket[{String(lookupResult.trace.bucketIndex).padStart(2, '0')}]
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Nodes Checked</div>
                      <div className="font-mono font-medium text-[#0F172A] tabular-nums">
                        {lookupResult.bucketNodesChecked} of {lookupResult.bucketChainLength}
                      </div>
                    </div>
                  </div>

                  {/* Matched Record or Not Found */}
                  {matched ? (
                    <div className="bg-white border border-[#E2E8F0] rounded-md p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                            {matched.registrationNumber}
                          </div>
                          <div className="text-sm font-medium text-[#0F172A]">
                            {matched.vehicleName}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {matched.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs border-t border-[#E2E8F0] pt-3">
                        <div>
                          <span className="text-[#64748B] block">Registered Owner</span>
                          <span className="font-medium text-[#0F172A]">{matched.ownerName}</span>
                        </div>
                        <div>
                          <span className="text-[#64748B] block">Ownership Transfers</span>
                          <span className="font-mono text-[#0F172A] tabular-nums">
                            {matched.transferCount}{' '}
                            {matched.lastTransferDate ? `(${matched.lastTransferDate})` : '(Original)'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => onSelectVehicleForInspection(matched)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                        >
                          View RC &amp; Transfer Ledger
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[#CBD5E1]" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => onTransferClick(matched)}
                          className="text-xs font-medium text-[#0F172A] hover:text-[#1D4ED8] cursor-pointer"
                        >
                          Transfer Ownership
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white border border-[#E2E8F0] rounded-md p-4 flex items-start gap-3">
                      <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                      <div className="text-xs text-[#475569] space-y-1">
                        <div className="font-medium text-[#0F172A]">
                          Key <span className="font-mono">{lookupResult.trace.normalizedKey}</span> not found
                        </div>
                        <p>
                          Checked Bucket[{String(lookupResult.trace.bucketIndex).padStart(2, '0')}] (
                          {lookupResult.bucketChainLength} node
                          {lookupResult.bucketChainLength === 1 ? '' : 's'}) with zero matches.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
