import type {
  HashBucket,
  HashBucketNode,
  HashMapStats,
  HashTrace,
  OwnershipTransferRecord,
  VehicleRecord,
} from '../types/rto';
import { normalizeRegNumber } from './validation';

/**
 * Exact Java String.hashCode() implementation:
 * h = 31 * h + charCode (32-bit signed integer arithmetic)
 */
export function javaStringHashCode(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i += 1) {
    h = (Math.imul(31, h) + key.charCodeAt(i)) | 0;
  }
  return h;
}

/**
 * Exact Java HashMap.hash(Object key) bit-spreading:
 * (h = key.hashCode()) ^ (h >>> 16)
 */
export function javaHashMapSpread(rawHash: number): number {
  return rawHash ^ (rawHash >>> 16);
}

export function computeHashTrace(rawKey: string, capacity: number): HashTrace {
  const normalizedKey = normalizeRegNumber(rawKey);
  const rawHashCode = javaStringHashCode(normalizedKey);
  const spreadHash = javaHashMapSpread(rawHashCode);
  const bucketIndex = spreadHash & (capacity - 1);
  return {
    rawKey,
    normalizedKey,
    rawHashCode,
    spreadHash,
    bucketIndex,
    capacity,
  };
}

export function buildHashMapIndex(
  records: VehicleRecord[],
  capacity: number,
): {
  buckets: HashBucket[];
  stats: HashMapStats;
  map: Map<string, VehicleRecord>;
} {
  const buckets: HashBucket[] = Array.from({ length: capacity }, (_, index) => ({
    index,
    nodes: [],
  }));
  const map = new Map<string, VehicleRecord>();

  for (const record of records) {
    const key = normalizeRegNumber(record.registrationNumber);
    map.set(key, record);
    const trace = computeHashTrace(key, capacity);
    const bucket = buckets[trace.bucketIndex];
    const node: HashBucketNode = {
      key,
      record,
      rawHashCode: trace.rawHashCode,
      spreadHash: trace.spreadHash,
      chainPosition: bucket.nodes.length,
    };
    bucket.nodes.push(node);
  }

  let occupiedBuckets = 0;
  let collisionCount = 0;
  let maxChainLength = 0;

  for (const bucket of buckets) {
    if (bucket.nodes.length > 0) {
      occupiedBuckets += 1;
    }
    if (bucket.nodes.length > 1) {
      collisionCount += bucket.nodes.length - 1;
    }
    if (bucket.nodes.length > maxChainLength) {
      maxChainLength = bucket.nodes.length;
    }
  }

  const stats: HashMapStats = {
    capacity,
    totalKeys: records.length,
    occupiedBuckets,
    collisionCount,
    maxChainLength,
    loadFactor: capacity > 0 ? records.length / capacity : 0,
  };

  return { buckets, stats, map };
}

export interface LookupResult {
  trace: HashTrace;
  found: VehicleRecord | null;
  bucketNodesChecked: number;
  bucketChainLength: number;
}

export function performHashMapLookup(
  rawQuery: string,
  buckets: HashBucket[],
  capacity: number,
): LookupResult {
  const trace = computeHashTrace(rawQuery, capacity);
  const bucket = buckets[trace.bucketIndex];
  if (!bucket || !trace.normalizedKey) {
    return {
      trace,
      found: null,
      bucketNodesChecked: 0,
      bucketChainLength: 0,
    };
  }

  let checked = 0;
  for (const node of bucket.nodes) {
    checked += 1;
    if (node.key === trace.normalizedKey) {
      return {
        trace,
        found: node.record,
        bucketNodesChecked: checked,
        bucketChainLength: bucket.nodes.length,
      };
    }
  }

  return {
    trace,
    found: null,
    bucketNodesChecked: checked,
    bucketChainLength: bucket.nodes.length,
  };
}

export const SAMPLE_FLEET_VEHICLES: VehicleRecord[] = [
  {
    registrationNumber: 'TN-09-AB-4821',
    vehicleName: 'Hyundai Creta SX',
    vehicleType: 'SUV',
    fuelType: 'Petrol',
    manufactureYear: 2023,
    rtoZone: 'TN-09 Chennai West',
    ownerName: 'Karthik Subramanian',
    ownerCity: 'Chennai',
    transferCount: 1,
    lastTransferDate: '2025-08-14',
    status: 'Transferred',
    visibility: 'public',
    isSeededDemo: true,
    createdByUid: 'system-seed',
    updatedByUid: 'system-seed',
  },
  {
    registrationNumber: 'KA-01-MJ-7742',
    vehicleName: 'Tata Nexon EV Max',
    vehicleType: 'EV',
    fuelType: 'Electric',
    manufactureYear: 2024,
    rtoZone: 'KA-01 Bengaluru Central',
    ownerName: 'Ananya Deshmukh',
    ownerCity: 'Bengaluru',
    transferCount: 0,
    lastTransferDate: '',
    status: 'Active',
    visibility: 'public',
    isSeededDemo: true,
    createdByUid: 'system-seed',
    updatedByUid: 'system-seed',
  },
  {
    registrationNumber: 'MH-12-DE-1094',
    vehicleName: 'Honda City ZX',
    vehicleType: 'Sedan',
    fuelType: 'Hybrid',
    manufactureYear: 2022,
    rtoZone: 'MH-12 Pune City',
    ownerName: 'Rohan Kulkarni',
    ownerCity: 'Pune',
    transferCount: 2,
    lastTransferDate: '2026-02-19',
    status: 'Transferred',
    visibility: 'public',
    isSeededDemo: true,
    createdByUid: 'system-seed',
    updatedByUid: 'system-seed',
  },
  {
    registrationNumber: 'DL-03-CA-8820',
    vehicleName: 'Royal Enfield Classic 350',
    vehicleType: 'Two-Wheeler',
    fuelType: 'Petrol',
    manufactureYear: 2021,
    rtoZone: 'DL-03 Sheikh Sarai',
    ownerName: 'Vikramaditya Mehta',
    ownerCity: 'New Delhi',
    transferCount: 0,
    lastTransferDate: '',
    status: 'Active',
    visibility: 'public',
    isSeededDemo: true,
    createdByUid: 'system-seed',
    updatedByUid: 'system-seed',
  },
  {
    registrationNumber: 'TN-07-CX-3319',
    vehicleName: 'Ashok Leyland Dost+',
    vehicleType: 'Commercial',
    fuelType: 'Diesel',
    manufactureYear: 2020,
    rtoZone: 'TN-07 Chennai South',
    ownerName: 'Sri Murugan Logistics',
    ownerCity: 'Chennai',
    transferCount: 1,
    lastTransferDate: '2024-11-03',
    status: 'Transferred',
    visibility: 'public',
    isSeededDemo: true,
    createdByUid: 'system-seed',
    updatedByUid: 'system-seed',
  },
  {
    registrationNumber: 'KL-07-BW-5508',
    vehicleName: 'Mahindra XUV700 AX7',
    vehicleType: 'SUV',
    fuelType: 'Diesel',
    manufactureYear: 2024,
    rtoZone: 'KL-07 Ernakulam',
    ownerName: 'Meera Nair',
    ownerCity: 'Kochi',
    transferCount: 0,
    lastTransferDate: '',
    status: 'Active',
    visibility: 'public',
    isSeededDemo: true,
    createdByUid: 'system-seed',
    updatedByUid: 'system-seed',
  },
  {
    registrationNumber: 'TS-09-EK-2190',
    vehicleName: 'Ather 450X Apex',
    vehicleType: 'EV',
    fuelType: 'Electric',
    manufactureYear: 2025,
    rtoZone: 'TS-09 Hyderabad Central',
    ownerName: 'Siddharth Reddy',
    ownerCity: 'Hyderabad',
    transferCount: 0,
    lastTransferDate: '',
    status: 'Active',
    visibility: 'public',
    isSeededDemo: true,
    createdByUid: 'system-seed',
    updatedByUid: 'system-seed',
  },
  {
    registrationNumber: 'GJ-05-RS-6104',
    vehicleName: 'Maruti Suzuki Ciaz Alpha',
    vehicleType: 'Sedan',
    fuelType: 'CNG',
    manufactureYear: 2023,
    rtoZone: 'GJ-05 Surat',
    ownerName: 'Nidhi Patel',
    ownerCity: 'Surat',
    transferCount: 1,
    lastTransferDate: '2025-05-22',
    status: 'Transferred',
    visibility: 'public',
    isSeededDemo: true,
    createdByUid: 'system-seed',
    updatedByUid: 'system-seed',
  },
];

export const SAMPLE_TRANSFERS_BY_REG: Record<string, OwnershipTransferRecord[]> = {
  'TN-09-AB-4821': [
    {
      id: 'tx_1',
      registrationNumber: 'TN-09-AB-4821',
      previousOwnerName: 'Aravind Narayanan',
      newOwnerName: 'Karthik Subramanian',
      newOwnerCity: 'Chennai',
      transferReason: 'Sale',
      transferDate: '2025-08-14',
      transferNumber: 1,
      visibility: 'public',
      approvedByUid: 'system-seed',
    },
  ],
  'MH-12-DE-1094': [
    {
      id: 'tx_1',
      registrationNumber: 'MH-12-DE-1094',
      previousOwnerName: 'Prashant Joshi',
      newOwnerName: 'Sneha Gokhale',
      newOwnerCity: 'Pune',
      transferReason: 'Family Transfer',
      transferDate: '2024-04-10',
      transferNumber: 1,
      visibility: 'public',
      approvedByUid: 'system-seed',
    },
    {
      id: 'tx_2',
      registrationNumber: 'MH-12-DE-1094',
      previousOwnerName: 'Sneha Gokhale',
      newOwnerName: 'Rohan Kulkarni',
      newOwnerCity: 'Pune',
      transferReason: 'Sale',
      transferDate: '2026-02-19',
      transferNumber: 2,
      visibility: 'public',
      approvedByUid: 'system-seed',
    },
  ],
  'TN-07-CX-3319': [
    {
      id: 'tx_1',
      registrationNumber: 'TN-07-CX-3319',
      previousOwnerName: 'Kaveri Transport Co.',
      newOwnerName: 'Sri Murugan Logistics',
      newOwnerCity: 'Chennai',
      transferReason: 'Fleet Reassignment',
      transferDate: '2024-11-03',
      transferNumber: 1,
      visibility: 'public',
      approvedByUid: 'system-seed',
    },
  ],
  'GJ-05-RS-6104': [
    {
      id: 'tx_1',
      registrationNumber: 'GJ-05-RS-6104',
      previousOwnerName: 'Harshad Desai',
      newOwnerName: 'Nidhi Patel',
      newOwnerCity: 'Surat',
      transferReason: 'Sale',
      transferDate: '2025-05-22',
      transferNumber: 1,
      visibility: 'public',
      approvedByUid: 'system-seed',
    },
  ],
};
