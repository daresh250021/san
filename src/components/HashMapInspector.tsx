import { AlertCircle, CheckCircle2, Layers } from 'lucide-react';
import type { HashBucket, HashMapStats, HashTrace, VehicleRecord } from '../types/rto';

interface HashMapInspectorProps {
  buckets: HashBucket[];
  stats: HashMapStats;
  capacity: number;
  onCapacityChange: (capacity: 16 | 32) => void;
  activeTrace: HashTrace | null;
  highlightedRegNo: string | null;
  onSelectBucketNode: (vehicle: VehicleRecord) => void;
}

export function HashMapInspector({
  buckets,
  stats,
  capacity,
  onCapacityChange,
  activeTrace,
  highlightedRegNo,
  onSelectBucketNode,
}: HashMapInspectorProps) {
  return (
    <section
      id="hashmap-inspector"
      className="border-t border-b border-[#E2E8F0] bg-white py-10 md:py-12"
    >
      <div className="max-w-[1200px] mx-auto px-6 space-y-6">
        {/* Header & Rehash Capacity Toggle */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              Interactive HashMap Bucket Inspector
            </h2>
            <p className="text-sm text-[#475569] max-w-2xl">
              Visualizes <span className="font-mono text-xs text-[#0F172A]">HashMap&lt;String, VehicleRecord&gt;</span>{' '}
              with separate chaining. Collisions in the same bucket append cleanly as linked chain nodes;
              rehash to 32 buckets to watch chains redistribute.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-[#475569]">Bucket Capacity:</span>
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-md border border-[#E2E8F0]">
              {([16, 32] as const).map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => onCapacityChange(cap)}
                  className={`px-3 py-1 font-mono text-xs font-medium rounded transition-colors cursor-pointer tabular-nums ${
                    capacity === cap
                      ? 'bg-white text-[#1D4ED8] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {cap} buckets
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Structural Metrics Row (4-column KPI strip, single elevation) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]">
            <div className="text-xs text-[#64748B]">Total Indexed Keys</div>
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums mt-1">
              {stats.totalKeys}
            </div>
          </div>
          <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]">
            <div className="text-xs text-[#64748B]">Load Factor (n / N)</div>
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums mt-1">
              {stats.loadFactor.toFixed(2)}
            </div>
          </div>
          <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]">
            <div className="text-xs text-[#64748B]">Occupied Buckets</div>
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums mt-1">
              {stats.occupiedBuckets} / {stats.capacity}
            </div>
          </div>
          <div className="border border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]">
            <div className="text-xs text-[#64748B]">Hash Collisions (Chained)</div>
            <div className="font-mono text-2xl font-semibold text-[#0F172A] tabular-nums mt-1 flex items-center gap-2">
              <span>{stats.collisionCount}</span>
              <span className="text-xs font-sans font-normal text-[#64748B]">
                (max chain {stats.maxChainLength})
              </span>
            </div>
          </div>
        </div>

        {/* Active Trace Banner */}
        {activeTrace && activeTrace.normalizedKey && (
          <div className="border border-[#BFDBFE] bg-[#EFF6FF] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-[#0F172A]">
              <Layers className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <span>
                Active Key <span className="font-mono font-semibold">{activeTrace.normalizedKey}</span>
              </span>
              <span className="text-[#64748B]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[#475569] tabular-nums">
                hashCode={activeTrace.rawHashCode}
              </span>
              <span className="text-[#64748B]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[#475569] tabular-nums">
                spread={activeTrace.spreadHash}
              </span>
            </div>
            <div className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
              -&gt; Bucket[{String(activeTrace.bucketIndex).padStart(2, '0')}]
            </div>
          </div>
        )}

        {/* Bucket Array Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {buckets.map((bucket) => {
            const isTargetBucket = activeTrace?.bucketIndex === bucket.index && Boolean(activeTrace.normalizedKey);
            const hasCollision = bucket.nodes.length > 1;
            return (
              <div
                key={bucket.index}
                className={`border rounded-lg p-3 transition-colors ${
                  isTargetBucket
                    ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#E2E8F0]">
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isTargetBucket ? 'text-[#1D4ED8]' : 'text-[#0F172A]'
                    }`}
                  >
                    Bucket[{String(bucket.index).padStart(2, '0')}]
                  </span>
                  {hasCollision ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B45309]">
                      <AlertCircle className="w-3 h-3" />
                      Chain ({bucket.nodes.length})
                    </span>
                  ) : bucket.nodes.length === 1 ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#15803D]">
                      <CheckCircle2 className="w-3 h-3" />
                      Direct O(1)
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#94A3B8]">Empty</span>
                  )}
                </div>

                {bucket.nodes.length === 0 ? (
                  <div className="text-xs font-mono text-[#94A3B8] py-2">null</div>
                ) : (
                  <div className="space-y-1.5">
                    {bucket.nodes.map((node, idx) => {
                      const isSelectedKey = highlightedRegNo === node.key;
                      return (
                        <button
                          key={node.key}
                          type="button"
                          onClick={() => onSelectBucketNode(node.record)}
                          className={`w-full text-left px-2.5 py-2 rounded border transition-colors cursor-pointer ${
                            isSelectedKey
                              ? 'bg-white border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                              : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums truncate">
                              {node.key}
                            </span>
                            <span className="font-mono text-[11px] text-[#64748B] tabular-nums shrink-0">
                              #{idx}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#475569] truncate mt-0.5">
                            {node.record.ownerName} · {node.record.vehicleName}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
