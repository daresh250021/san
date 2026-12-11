export type VehicleType = 'Sedan' | 'SUV' | 'Two-Wheeler' | 'Commercial' | 'EV';
export type FuelType = 'Petrol' | 'Diesel' | 'Electric' | 'Hybrid' | 'CNG';
export type VehicleStatus = 'Active' | 'Transferred' | 'Flagged';
export type TransferReason = 'Sale' | 'Family Transfer' | 'Fleet Reassignment' | 'Inheritance';
export type UserRole = 'public' | 'officer' | 'super_admin';
export type AssignableRole = 'officer' | 'super_admin';

export type AuditAction =
  | 'ROLE_ASSIGNED'
  | 'ROLE_REVOKED'
  | 'VEHICLE_UNFLAGGED'
  | 'VEHICLE_CORRECTED'
  | 'VEHICLE_DECOMMISSIONED'
  | 'DEMO_FLEET_PURGED';

export interface VehicleRecord {
  registrationNumber: string;
  vehicleName: string;
  vehicleType: VehicleType;
  fuelType: FuelType;
  manufactureYear: number;
  rtoZone: string;
  ownerName: string;
  ownerCity: string;
  transferCount: number;
  lastTransferDate: string;
  status: VehicleStatus;
  visibility: 'public';
  isSeededDemo: boolean;
  createdByUid: string;
  updatedByUid: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface VehiclePrivateDetails {
  registrationNumber: string;
  ownerPhone: string;
  ownerEmail: string;
  ownerAddress: string;
  chassisNumber: string;
  engineNumber: string;
  createdByUid: string;
}

export interface OwnershipTransferRecord {
  id: string;
  registrationNumber: string;
  previousOwnerName: string;
  newOwnerName: string;
  newOwnerCity: string;
  transferReason: TransferReason;
  transferDate: string;
  transferNumber: number;
  visibility: 'public';
  approvedByUid: string;
  createdAtMs?: number;
}

export interface RegisterVehicleInput {
  registrationNumber: string;
  vehicleName: string;
  vehicleType: VehicleType;
  fuelType: FuelType;
  manufactureYear: number;
  rtoZone: string;
  ownerName: string;
  ownerCity: string;
  ownerPhone: string;
  ownerEmail: string;
  ownerAddress: string;
  chassisNumber: string;
  engineNumber: string;
}

export interface TransferOwnershipInput {
  registrationNumber: string;
  newOwnerName: string;
  newOwnerCity: string;
  transferReason: TransferReason;
  transferDate: string;
}

export interface SuperAdminVehicleCorrectionInput {
  registrationNumber: string;
  vehicleName: string;
  vehicleType: VehicleType;
  fuelType: FuelType;
  manufactureYear: number;
  rtoZone: string;
  ownerName: string;
  ownerCity: string;
  status: VehicleStatus;
}

export interface AdminRoleRecord {
  uid: string;
  email: string;
  displayName: string;
  role: AssignableRole;
  assignedByUid: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface AuditLogRecord {
  id: string;
  action: AuditAction;
  targetKey: string;
  summary: string;
  actorUid: string;
  actorEmail: string;
  createdAtMs?: number;
}

export interface HashTrace {
  rawKey: string;
  normalizedKey: string;
  rawHashCode: number;
  spreadHash: number;
  bucketIndex: number;
  capacity: number;
}

export interface HashBucketNode {
  key: string;
  record: VehicleRecord;
  rawHashCode: number;
  spreadHash: number;
  chainPosition: number;
}

export interface HashBucket {
  index: number;
  nodes: HashBucketNode[];
}

export interface HashMapStats {
  capacity: number;
  totalKeys: number;
  occupiedBuckets: number;
  collisionCount: number;
  maxChainLength: number;
  loadFactor: number;
}
