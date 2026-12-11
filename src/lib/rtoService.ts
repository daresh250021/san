import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { SAMPLE_FLEET_VEHICLES, SAMPLE_TRANSFERS_BY_REG } from './hashmap';
import { normalizeRegNumber } from './validation';
import type {
  AdminRoleRecord,
  AssignableRole,
  AuditAction,
  AuditLogRecord,
  OwnershipTransferRecord,
  RegisterVehicleInput,
  SuperAdminVehicleCorrectionInput,
  TransferOwnershipInput,
  UserRole,
  VehiclePrivateDetails,
  VehicleRecord,
  VehicleStatus,
} from '../types/rto';

export const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'daresh.250021@aiml.ritchennai.edu.in';

function toMillis(val: unknown): number | undefined {
  if (val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return undefined;
}

export function formatFriendlyError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window was closed before completing Google authentication.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Browser blocked the Google sign-in popup. Allow popups for this site and try again.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    return 'This preview domain is not authorized for Google Sign-In in Firebase Auth.';
  }
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.error === 'string') {
      return `${parsed.operationType?.toUpperCase() || 'Database'} error on ${parsed.path || 'registry'}: ${parsed.error}`;
    }
  } catch {
    // plain message
  }
  return raw;
}

export async function resolveUserRole(user: User | null): Promise<UserRole> {
  if (!user || !user.emailVerified) return 'public';
  if (user.email?.toLowerCase() === BOOTSTRAP_SUPER_ADMIN_EMAIL.toLowerCase()) {
    return 'super_admin';
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists() && adminSnap.data().role === 'super_admin') {
      return 'super_admin';
    }
  } catch {
    // default to officer when verified user has no super_admin document
  }
  return 'officer';
}

export async function fetchPublicVehicles(): Promise<VehicleRecord[]> {
  const path = 'vehicles';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(100),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          registrationNumber: String(d.registrationNumber ?? docSnap.id),
          vehicleName: String(d.vehicleName ?? ''),
          vehicleType: d.vehicleType,
          fuelType: d.fuelType,
          manufactureYear: Number(d.manufactureYear ?? 2024),
          rtoZone: String(d.rtoZone ?? ''),
          ownerName: String(d.ownerName ?? ''),
          ownerCity: String(d.ownerCity ?? ''),
          transferCount: Number(d.transferCount ?? 0),
          lastTransferDate: String(d.lastTransferDate ?? ''),
          status: d.status,
          visibility: 'public' as const,
          isSeededDemo: Boolean(d.isSeededDemo),
          createdByUid: String(d.createdByUid ?? ''),
          updatedByUid: String(d.updatedByUid ?? ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        } satisfies VehicleRecord;
      })
      .sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function lookupVehicleByRegNo(regNo: string): Promise<VehicleRecord | null> {
  const key = normalizeRegNumber(regNo);
  if (!key) return null;
  const path = `vehicles/${key}`;
  try {
    const snap = await getDoc(doc(db, 'vehicles', key));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      registrationNumber: String(d.registrationNumber ?? snap.id),
      vehicleName: String(d.vehicleName ?? ''),
      vehicleType: d.vehicleType,
      fuelType: d.fuelType,
      manufactureYear: Number(d.manufactureYear ?? 2024),
      rtoZone: String(d.rtoZone ?? ''),
      ownerName: String(d.ownerName ?? ''),
      ownerCity: String(d.ownerCity ?? ''),
      transferCount: Number(d.transferCount ?? 0),
      lastTransferDate: String(d.lastTransferDate ?? ''),
      status: d.status,
      visibility: 'public',
      isSeededDemo: Boolean(d.isSeededDemo),
      createdByUid: String(d.createdByUid ?? ''),
      updatedByUid: String(d.updatedByUid ?? ''),
      createdAtMs: toMillis(d.createdAt),
      updatedAtMs: toMillis(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchTransfersForVehicle(
  regNo: string,
): Promise<OwnershipTransferRecord[]> {
  const key = normalizeRegNumber(regNo);
  const path = `vehicles/${key}/transfers`;
  try {
    const q = query(
      collection(db, 'vehicles', key, 'transfers'),
      where('visibility', '==', 'public'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          registrationNumber: String(d.registrationNumber ?? key),
          previousOwnerName: String(d.previousOwnerName ?? ''),
          newOwnerName: String(d.newOwnerName ?? ''),
          newOwnerCity: String(d.newOwnerCity ?? ''),
          transferReason: d.transferReason,
          transferDate: String(d.transferDate ?? ''),
          transferNumber: Number(d.transferNumber ?? 1),
          visibility: 'public' as const,
          approvedByUid: String(d.approvedByUid ?? ''),
          createdAtMs: toMillis(d.createdAt),
        } satisfies OwnershipTransferRecord;
      })
      .sort((a, b) => a.transferNumber - b.transferNumber);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPrivateDetails(
  regNo: string,
): Promise<VehiclePrivateDetails | null> {
  const key = normalizeRegNumber(regNo);
  const path = `vehicles/${key}/private/officerDetails`;
  try {
    const snap = await getDoc(doc(db, 'vehicles', key, 'private', 'officerDetails'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      registrationNumber: String(d.registrationNumber ?? key),
      ownerPhone: String(d.ownerPhone ?? ''),
      ownerEmail: String(d.ownerEmail ?? ''),
      ownerAddress: String(d.ownerAddress ?? ''),
      chassisNumber: String(d.chassisNumber ?? ''),
      engineNumber: String(d.engineNumber ?? ''),
      createdByUid: String(d.createdByUid ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerVehicleInDb(
  input: RegisterVehicleInput,
  uid: string,
): Promise<void> {
  const key = normalizeRegNumber(input.registrationNumber);
  const vehiclePath = `vehicles/${key}`;
  const vehicleRef = doc(db, 'vehicles', key);
  const privateRef = doc(db, 'vehicles', key, 'private', 'officerDetails');

  let existingSnap;
  try {
    existingSnap = await getDoc(vehicleRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, vehiclePath);
  }

  if (existingSnap.exists()) {
    throw new Error(`Registration number ${key} already exists in the registry HashMap.`);
  }

  try {
    const batch = writeBatch(db);
    batch.set(vehicleRef, {
      registrationNumber: key,
      vehicleName: input.vehicleName.trim(),
      vehicleType: input.vehicleType,
      fuelType: input.fuelType,
      manufactureYear: Number(input.manufactureYear),
      rtoZone: input.rtoZone.trim(),
      ownerName: input.ownerName.trim(),
      ownerCity: input.ownerCity.trim(),
      transferCount: 0,
      lastTransferDate: '',
      status: 'Active',
      visibility: 'public',
      isSeededDemo: false,
      createdByUid: uid,
      updatedByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(privateRef, {
      registrationNumber: key,
      ownerPhone: input.ownerPhone.trim(),
      ownerEmail: input.ownerEmail.trim(),
      ownerAddress: input.ownerAddress.trim(),
      chassisNumber: input.chassisNumber.trim().toUpperCase(),
      engineNumber: input.engineNumber.trim().toUpperCase(),
      createdByUid: uid,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, vehiclePath);
  }
}

export async function transferOwnershipInDb(
  input: TransferOwnershipInput,
  uid: string,
): Promise<void> {
  const key = normalizeRegNumber(input.registrationNumber);
  const vehiclePath = `vehicles/${key}`;
  const vehicleRef = doc(db, 'vehicles', key);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(vehicleRef);
      if (!snap.exists()) {
        throw new Error(`Vehicle ${key} was not found in the registry.`);
      }
      const data = snap.data();
      const previousOwnerName = String(data.ownerName ?? '');
      const currentCount = Number(data.transferCount ?? 0);
      const nextCount = currentCount + 1;
      const transferId = `tx_${nextCount}`;
      const transferRef = doc(db, 'vehicles', key, 'transfers', transferId);

      tx.update(vehicleRef, {
        ownerName: input.newOwnerName.trim(),
        ownerCity: input.newOwnerCity.trim(),
        transferCount: nextCount,
        lastTransferDate: input.transferDate.trim(),
        status: 'Transferred',
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });

      tx.set(transferRef, {
        registrationNumber: key,
        previousOwnerName,
        newOwnerName: input.newOwnerName.trim(),
        newOwnerCity: input.newOwnerCity.trim(),
        transferReason: input.transferReason,
        transferDate: input.transferDate.trim(),
        transferNumber: nextCount,
        visibility: 'public',
        approvedByUid: uid,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('was not found')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, vehiclePath);
  }
}

async function writeAuditLog(
  action: AuditAction,
  targetKey: string,
  summary: string,
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `auditLogs/${logId}`;
  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      action,
      targetKey: targetKey.slice(0, 128),
      summary: summary.slice(0, 240),
      actorUid,
      actorEmail,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateVehicleStatusInDb(
  regNo: string,
  status: VehicleStatus,
  uid: string,
  actorEmail?: string,
  isSuperAdminAction = false,
): Promise<void> {
  const key = normalizeRegNumber(regNo);
  const vehiclePath = `vehicles/${key}`;
  try {
    await runTransaction(db, async (tx) => {
      const ref = doc(db, 'vehicles', key);
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error(`Vehicle ${key} not found.`);
      }
      tx.update(ref, {
        status,
        updatedByUid: uid,
        updatedAt: serverTimestamp(),
      });
    });
    if (isSuperAdminAction && status === 'Active' && actorEmail) {
      await writeAuditLog(
        'VEHICLE_UNFLAGGED',
        key,
        `Super Admin reactivated flagged vehicle ${key} back to Active.`,
        uid,
        actorEmail,
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, vehiclePath);
  }
}

export async function superAdminCorrectVehicleInDb(
  input: SuperAdminVehicleCorrectionInput,
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  const key = normalizeRegNumber(input.registrationNumber);
  const vehiclePath = `vehicles/${key}`;
  try {
    await updateDoc(doc(db, 'vehicles', key), {
      vehicleName: input.vehicleName.trim(),
      vehicleType: input.vehicleType,
      fuelType: input.fuelType,
      manufactureYear: Number(input.manufactureYear),
      rtoZone: input.rtoZone.trim(),
      ownerName: input.ownerName.trim(),
      ownerCity: input.ownerCity.trim(),
      status: input.status,
      updatedByUid: actorUid,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog(
      'VEHICLE_CORRECTED',
      key,
      `Super Admin corrected record ${key} (${input.vehicleName.trim()} · ${input.ownerName.trim()} · ${input.status}).`,
      actorUid,
      actorEmail,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, vehiclePath);
  }
}

export async function deleteVehicleInDb(
  regNo: string,
  actorUid?: string,
  actorEmail?: string,
  isSuperAdminAction = false,
): Promise<void> {
  const key = normalizeRegNumber(regNo);
  const path = `vehicles/${key}`;
  try {
    await deleteDoc(doc(db, 'vehicles', key, 'private', 'officerDetails')).catch(() => undefined);
    await deleteDoc(doc(db, 'vehicles', key));
    if (isSuperAdminAction && actorUid && actorEmail) {
      await writeAuditLog(
        'VEHICLE_DECOMMISSIONED',
        key,
        `Super Admin decommissioned vehicle ${key} from registry.`,
        actorUid,
        actorEmail,
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleFleetInDb(uid: string): Promise<number> {
  const existing = await fetchPublicVehicles();
  const existingKeys = new Set(existing.map((v) => v.registrationNumber));

  const toCreate = SAMPLE_FLEET_VEHICLES.filter(
    (v) => !existingKeys.has(v.registrationNumber),
  );

  if (toCreate.length === 0) {
    return 0;
  }

  try {
    const batch = writeBatch(db);
    for (const v of toCreate) {
      const transfers = SAMPLE_TRANSFERS_BY_REG[v.registrationNumber] ?? [];
      const initialOwner =
        transfers.length > 0 ? transfers[0].previousOwnerName : v.ownerName;

      const vehicleRef = doc(db, 'vehicles', v.registrationNumber);
      const privateRef = doc(db, 'vehicles', v.registrationNumber, 'private', 'officerDetails');

      batch.set(vehicleRef, {
        registrationNumber: v.registrationNumber,
        vehicleName: v.vehicleName,
        vehicleType: v.vehicleType,
        fuelType: v.fuelType,
        manufactureYear: v.manufactureYear,
        rtoZone: v.rtoZone,
        ownerName: initialOwner,
        ownerCity: v.ownerCity,
        transferCount: 0,
        lastTransferDate: '',
        status: 'Active',
        visibility: 'public',
        isSeededDemo: true,
        createdByUid: uid,
        updatedByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(privateRef, {
        registrationNumber: v.registrationNumber,
        ownerPhone: '+91-98400-00000',
        ownerEmail: 'registry@civicrto.gov.in',
        ownerAddress: `${v.rtoZone} Regional Jurisdiction`,
        chassisNumber: `CHS-${v.registrationNumber.replace(/-/g, '')}`,
        engineNumber: `ENG-${v.registrationNumber.replace(/-/g, '')}`,
        createdByUid: uid,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    for (const v of toCreate) {
      const transfers = SAMPLE_TRANSFERS_BY_REG[v.registrationNumber] ?? [];
      for (const tx of transfers) {
        await transferOwnershipInDb(
          {
            registrationNumber: v.registrationNumber,
            newOwnerName: tx.newOwnerName,
            newOwnerCity: tx.newOwnerCity,
            transferReason: tx.transferReason,
            transferDate: tx.transferDate,
          },
          uid,
        );
      }
    }

    return toCreate.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'vehicles');
  }
}

export async function purgeSeededDemoInDb(
  actorUid: string,
  actorEmail: string,
): Promise<number> {
  const all = await fetchPublicVehicles();
  const seeded = all.filter((v) => v.isSeededDemo);
  if (seeded.length === 0) return 0;

  try {
    for (const v of seeded) {
      await deleteDoc(doc(db, 'vehicles', v.registrationNumber, 'private', 'officerDetails')).catch(
        () => undefined,
      );
      await deleteDoc(doc(db, 'vehicles', v.registrationNumber));
    }
    await writeAuditLog(
      'DEMO_FLEET_PURGED',
      'SAMPLE_FLEET',
      `Super Admin purged ${seeded.length} seeded demo vehicle records.`,
      actorUid,
      actorEmail,
    );
    return seeded.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'vehicles');
  }
}

export async function fetchAdminUsers(): Promise<AdminRoleRecord[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: String(d.uid ?? docSnap.id),
          email: String(d.email ?? ''),
          displayName: String(d.displayName ?? ''),
          role: d.role === 'super_admin' ? 'super_admin' : 'officer',
          assignedByUid: String(d.assignedByUid ?? ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        } satisfies AdminRoleRecord;
      })
      .sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function assignAdminRoleInDb(
  input: {
    uid: string;
    email: string;
    displayName: string;
    role: AssignableRole;
  },
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  const targetUid = input.uid.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(targetUid)) {
    throw new Error('Firebase UID must contain only letters, numbers, underscores, or hyphens.');
  }
  const email = input.email.trim();
  const displayName = input.displayName.trim();
  if (email.length < 3 || email.length > 120 || !email.includes('@')) {
    throw new Error('Please provide a valid officer email address.');
  }
  if (displayName.length < 2 || displayName.length > 80) {
    throw new Error('Display name must be between 2 and 80 characters.');
  }

  const path = `admins/${targetUid}`;
  const ref = doc(db, 'admins', targetUid);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        email,
        displayName,
        role: input.role,
        assignedByUid: actorUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: targetUid,
        email,
        displayName,
        role: input.role,
        assignedByUid: actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog(
      'ROLE_ASSIGNED',
      targetUid,
      `Assigned ${input.role} role to ${displayName} (${email}).`,
      actorUid,
      actorEmail,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function revokeAdminRoleInDb(
  targetUid: string,
  actorUid: string,
  actorEmail: string,
): Promise<void> {
  if (targetUid === actorUid) {
    throw new Error('Super Admin cannot revoke their own active session role.');
  }
  const path = `admins/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'admins', targetUid));
    await writeAuditLog(
      'ROLE_REVOKED',
      targetUid,
      `Revoked admin/officer assignment for UID ${targetUid}.`,
      actorUid,
      actorEmail,
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAuditLogs(): Promise<AuditLogRecord[]> {
  const path = 'auditLogs';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          action: d.action as AuditAction,
          targetKey: String(d.targetKey ?? ''),
          summary: String(d.summary ?? ''),
          actorUid: String(d.actorUid ?? ''),
          actorEmail: String(d.actorEmail ?? ''),
          createdAtMs: toMillis(d.createdAt),
        } satisfies AuditLogRecord;
      })
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
