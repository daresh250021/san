export interface ExportArtifact {
  id: string;
  filename: string;
  language: 'sql' | 'java';
  title: string;
  description: string;
  code: string;
}

export const JDBC_MYSQL_ARTIFACTS: ExportArtifact[] = [
  {
    id: 'schema',
    filename: 'schema.sql',
    language: 'sql',
    title: 'MySQL 8 Relational Schema (Vehicles, Transfers & Super Admin)',
    description:
      'Defines vehicles, ownership_transfers, rto_officers (SUPER_ADMIN / OFFICER), and admin_audit_logs tables.',
    code: `-- CivicRTO MySQL 8 Database Schema
CREATE DATABASE IF NOT EXISTS rto_registry;
USE rto_registry;

CREATE TABLE IF NOT EXISTS rto_officers (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(120) NOT NULL,
  full_name VARCHAR(80) NOT NULL,
  role ENUM('OFFICER', 'SUPER_ADMIN') NOT NULL DEFAULT 'OFFICER',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_officer_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS vehicles (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  registration_number VARCHAR(20) NOT NULL,
  vehicle_name VARCHAR(80) NOT NULL,
  vehicle_type ENUM('Sedan', 'SUV', 'Two-Wheeler', 'Commercial', 'EV') NOT NULL,
  fuel_type ENUM('Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG') NOT NULL,
  manufacture_year INT NOT NULL,
  rto_zone VARCHAR(60) NOT NULL,
  owner_name VARCHAR(80) NOT NULL,
  owner_city VARCHAR(60) NOT NULL,
  owner_phone VARCHAR(20) NOT NULL,
  chassis_number VARCHAR(30) NOT NULL,
  engine_number VARCHAR(30) NOT NULL,
  transfer_count INT NOT NULL DEFAULT 0,
  last_transfer_date DATE NULL,
  status ENUM('Active', 'Transferred', 'Flagged') NOT NULL DEFAULT 'Active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_registration_number (registration_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS ownership_transfers (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  vehicle_id BIGINT NOT NULL,
  registration_number VARCHAR(20) NOT NULL,
  previous_owner_name VARCHAR(80) NOT NULL,
  new_owner_name VARCHAR(80) NOT NULL,
  new_owner_city VARCHAR(60) NOT NULL,
  transfer_reason ENUM('Sale', 'Family Transfer', 'Fleet Reassignment', 'Inheritance') NOT NULL,
  transfer_date DATE NOT NULL,
  transfer_number INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_transfer_vehicle
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    ON DELETE CASCADE,
  INDEX idx_transfer_reg (registration_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor_email VARCHAR(120) NOT NULL,
  action VARCHAR(40) NOT NULL,
  target_key VARCHAR(64) NOT NULL,
  summary VARCHAR(240) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Super Admin and sample vehicles
INSERT INTO rto_officers (email, full_name, role) VALUES
  ('daresh.250021@aiml.ritchennai.edu.in', 'RTO Super Administrator', 'SUPER_ADMIN');

INSERT INTO vehicles (
  registration_number, vehicle_name, vehicle_type, fuel_type, manufacture_year,
  rto_zone, owner_name, owner_city, owner_phone, chassis_number, engine_number,
  transfer_count, last_transfer_date, status
) VALUES
  ('TN-09-AB-4821', 'Hyundai Creta SX', 'SUV', 'Petrol', 2023,
   'TN-09 Chennai West', 'Karthik Subramanian', 'Chennai', '+91-98401-22419',
   'MALC381CLPM491028', 'G4FLPM839201', 1, '2025-08-14', 'Transferred'),
  ('KA-01-MJ-7742', 'Tata Nexon EV Max', 'EV', 'Electric', 2024,
   'KA-01 Bengaluru Central', 'Ananya Deshmukh', 'Bengaluru', '+91-99002-51908',
   'MAT627192RNK44810', 'EVTZ2410984', 0, NULL, 'Active');
`,
  },
  {
    id: 'record',
    filename: 'VehicleRecord.java',
    language: 'java',
    title: 'Vehicle Entity Model',
    description: 'Immutable-key POJO representing the 4 core RTO columns: Vehicle, Owner, Registration Number, Ownership Transfer.',
    code: `package com.civicrto.model;

public class VehicleRecord {
    private final String registrationNumber;
    private String vehicleName;
    private String vehicleType;
    private String fuelType;
    private int manufactureYear;
    private String rtoZone;
    private String ownerName;
    private String ownerCity;
    private int transferCount;
    private String lastTransferDate;
    private String status;

    public VehicleRecord(
        String registrationNumber,
        String vehicleName,
        String vehicleType,
        String fuelType,
        int manufactureYear,
        String rtoZone,
        String ownerName,
        String ownerCity,
        int transferCount,
        String lastTransferDate,
        String status
    ) {
        this.registrationNumber = registrationNumber;
        this.vehicleName = vehicleName;
        this.vehicleType = vehicleType;
        this.fuelType = fuelType;
        this.manufactureYear = manufactureYear;
        this.rtoZone = rtoZone;
        this.ownerName = ownerName;
        this.ownerCity = ownerCity;
        this.transferCount = transferCount;
        this.lastTransferDate = lastTransferDate;
        this.status = status;
    }

    public String getRegistrationNumber() { return registrationNumber; }
    public String getVehicleName() { return vehicleName; }
    public String getVehicleType() { return vehicleType; }
    public String getFuelType() { return fuelType; }
    public int getManufactureYear() { return manufactureYear; }
    public String getRtoZone() { return rtoZone; }
    public String getOwnerName() { return ownerName; }
    public String getOwnerCity() { return ownerCity; }
    public int getTransferCount() { return transferCount; }
    public String getLastTransferDate() { return lastTransferDate; }
    public String getStatus() { return status; }

    public void setStatus(String status) { this.status = status; }

    public void applyOwnershipTransfer(String newOwnerName, String newOwnerCity, String transferDate) {
        this.ownerName = newOwnerName;
        this.ownerCity = newOwnerCity;
        this.transferCount += 1;
        this.lastTransferDate = transferDate;
        this.status = "Transferred";
    }
}
`,
  },
  {
    id: 'hashmap',
    filename: 'VehicleRegistryMap.java',
    language: 'java',
    title: 'HashMap<String, VehicleRecord> Index',
    description: 'O(1) in-memory HashMap registry keyed by normalized registrationNumber with bucket calculation and Super Admin removal.',
    code: `package com.civicrto.index;

import com.civicrto.model.VehicleRecord;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;

public class VehicleRegistryMap {
    private final Map<String, VehicleRecord> index = new HashMap<>(16, 0.75f);

    public static String normalizeKey(String registrationNumber) {
        return registrationNumber == null
            ? ""
            : registrationNumber.trim().toUpperCase().replaceAll("\\\\s+", "-");
    }

    public boolean register(VehicleRecord record) {
        String key = normalizeKey(record.getRegistrationNumber());
        return index.putIfAbsent(key, record) == null;
    }

    public VehicleRecord lookup(String registrationNumber) {
        String key = normalizeKey(registrationNumber);
        return index.get(key); // O(1) average lookup
    }

    public boolean transferOwnership(
        String registrationNumber,
        String newOwnerName,
        String newOwnerCity,
        String transferDate
    ) {
        VehicleRecord record = lookup(registrationNumber);
        if (record == null) {
            return false;
        }
        record.applyOwnershipTransfer(newOwnerName, newOwnerCity, transferDate);
        return true;
    }

    public VehicleRecord remove(String registrationNumber) {
        return index.remove(normalizeKey(registrationNumber));
    }

    public int computeBucketIndex(String registrationNumber, int capacity) {
        String key = normalizeKey(registrationNumber);
        int h = key.hashCode();
        int spread = h ^ (h >>> 16);
        return spread & (capacity - 1);
    }

    public Collection<VehicleRecord> listAll() {
        return index.values();
    }
}
`,
  },
  {
    id: 'dao',
    filename: 'RtoJdbcDao.java',
    language: 'java',
    title: 'JDBC + MySQL Transactional & Super Admin DAO',
    description:
      'Connects to MySQL via mysql-connector-j, hydrates the HashMap, persists atomic ownership transfers, and enforces Super Admin governance.',
    code: `package com.civicrto.dao;

import com.civicrto.index.VehicleRegistryMap;
import com.civicrto.model.VehicleRecord;
import java.sql.*;

public class RtoJdbcDao {
    private final String jdbcUrl;
    private final String dbUser;
    private final String dbPassword;

    public RtoJdbcDao(String jdbcUrl, String dbUser, String dbPassword) {
        this.jdbcUrl = jdbcUrl;
        this.dbUser = dbUser;
        this.dbPassword = dbPassword;
    }

    private Connection getConnection() throws SQLException {
        return DriverManager.getConnection(jdbcUrl, dbUser, dbPassword);
    }

    public boolean isSuperAdmin(String actorEmail) throws SQLException {
        String sql = "SELECT role FROM rto_officers WHERE email = ?";
        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, actorEmail);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && "SUPER_ADMIN".equals(rs.getString("role"));
            }
        }
    }

    public void hydrateHashMap(VehicleRegistryMap registryMap) throws SQLException {
        String sql = "SELECT registration_number, vehicle_name, vehicle_type, fuel_type, "
                   + "manufacture_year, rto_zone, owner_name, owner_city, "
                   + "transfer_count, last_transfer_date, status FROM vehicles";
        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Date transferDate = rs.getDate("last_transfer_date");
                VehicleRecord record = new VehicleRecord(
                    rs.getString("registration_number"),
                    rs.getString("vehicle_name"),
                    rs.getString("vehicle_type"),
                    rs.getString("fuel_type"),
                    rs.getInt("manufacture_year"),
                    rs.getString("rto_zone"),
                    rs.getString("owner_name"),
                    rs.getString("owner_city"),
                    rs.getInt("transfer_count"),
                    transferDate != null ? transferDate.toString() : "",
                    rs.getString("status")
                );
                registryMap.register(record);
            }
        }
    }

    public void registerVehicle(
        VehicleRecord record,
        String ownerPhone,
        String chassisNumber,
        String engineNumber,
        VehicleRegistryMap registryMap
    ) throws SQLException {
        String sql = "INSERT INTO vehicles (registration_number, vehicle_name, vehicle_type, fuel_type, "
                   + "manufacture_year, rto_zone, owner_name, owner_city, owner_phone, "
                   + "chassis_number, engine_number, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')";
        try (Connection conn = getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, record.getRegistrationNumber());
            ps.setString(2, record.getVehicleName());
            ps.setString(3, record.getVehicleType());
            ps.setString(4, record.getFuelType());
            ps.setInt(5, record.getManufactureYear());
            ps.setString(6, record.getRtoZone());
            ps.setString(7, record.getOwnerName());
            ps.setString(8, record.getOwnerCity());
            ps.setString(9, ownerPhone);
            ps.setString(10, chassisNumber);
            ps.setString(11, engineNumber);
            ps.executeUpdate();
            registryMap.register(record);
        }
    }

    public void transferOwnership(
        String registrationNumber,
        String newOwnerName,
        String newOwnerCity,
        String reason,
        String transferDate,
        VehicleRegistryMap registryMap
    ) throws SQLException {
        String selectSql = "SELECT id, owner_name, transfer_count FROM vehicles WHERE registration_number = ? FOR UPDATE";
        String updateSql = "UPDATE vehicles SET owner_name = ?, owner_city = ?, "
                         + "transfer_count = ?, last_transfer_date = ?, status = 'Transferred' WHERE id = ?";
        String insertTxSql = "INSERT INTO ownership_transfers "
                           + "(vehicle_id, registration_number, previous_owner_name, new_owner_name, "
                           + "new_owner_city, transfer_reason, transfer_date, transfer_number) "
                           + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

        try (Connection conn = getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement selectPs = conn.prepareStatement(selectSql)) {
                selectPs.setString(1, registrationNumber);
                try (ResultSet rs = selectPs.executeQuery()) {
                    if (!rs.next()) {
                        throw new SQLException("Registration number not found: " + registrationNumber);
                    }
                    long vehicleId = rs.getLong("id");
                    String previousOwner = rs.getString("owner_name");
                    int nextCount = rs.getInt("transfer_count") + 1;

                    try (PreparedStatement updatePs = conn.prepareStatement(updateSql);
                         PreparedStatement txPs = conn.prepareStatement(insertTxSql)) {
                        updatePs.setString(1, newOwnerName);
                        updatePs.setString(2, newOwnerCity);
                        updatePs.setInt(3, nextCount);
                        updatePs.setDate(4, Date.valueOf(transferDate));
                        updatePs.setLong(5, vehicleId);
                        updatePs.executeUpdate();

                        txPs.setLong(1, vehicleId);
                        txPs.setString(2, registrationNumber);
                        txPs.setString(3, previousOwner);
                        txPs.setString(4, newOwnerName);
                        txPs.setString(5, newOwnerCity);
                        txPs.setString(6, reason);
                        txPs.setDate(7, Date.valueOf(transferDate));
                        txPs.setInt(8, nextCount);
                        txPs.executeUpdate();

                        conn.commit();
                        registryMap.transferOwnership(registrationNumber, newOwnerName, newOwnerCity, transferDate);
                    }
                }
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public void reactivateFlaggedVehicle(
        String actorEmail,
        String registrationNumber,
        VehicleRegistryMap registryMap
    ) throws SQLException {
        if (!isSuperAdmin(actorEmail)) {
            throw new SecurityException("Super Admin role required to unflag vehicles.");
        }
        String updateSql = "UPDATE vehicles SET status = 'Active' WHERE registration_number = ?";
        String auditSql = "INSERT INTO admin_audit_logs (actor_email, action, target_key, summary) "
                        + "VALUES (?, 'VEHICLE_UNFLAGGED', ?, ?)";
        try (Connection conn = getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement uPs = conn.prepareStatement(updateSql);
                 PreparedStatement aPs = conn.prepareStatement(auditSql)) {
                uPs.setString(1, registrationNumber);
                uPs.executeUpdate();

                aPs.setString(1, actorEmail);
                aPs.setString(2, registrationNumber);
                aPs.setString(3, "Super Admin reactivated flagged vehicle " + registrationNumber);
                aPs.executeUpdate();

                conn.commit();
                VehicleRecord rec = registryMap.lookup(registrationNumber);
                if (rec != null) rec.setStatus("Active");
            } catch (SQLException ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }
}
`,
  },
  {
    id: 'main',
    filename: 'RtoMain.java',
    language: 'java',
    title: 'Application Entry Point',
    description: 'Demonstrates hydrating the HashMap from MySQL, O(1) lookup, ownership transfer, and Super Admin override.',
    code: `package com.civicrto;

import com.civicrto.dao.RtoJdbcDao;
import com.civicrto.index.VehicleRegistryMap;
import com.civicrto.model.VehicleRecord;

public class RtoMain {
    public static void main(String[] args) throws Exception {
        String url = "jdbc:mysql://localhost:3306/rto_registry?useSSL=false&serverTimezone=UTC";
        RtoJdbcDao dao = new RtoJdbcDao(url, "rto_officer", System.getenv("MYSQL_PASSWORD"));
        VehicleRegistryMap registry = new VehicleRegistryMap();

        // 1. Hydrate HashMap<String, VehicleRecord> from MySQL
        dao.hydrateHashMap(registry);

        // 2. O(1) Lookup by Registration Number
        String queryPlate = "TN-09-AB-4821";
        VehicleRecord found = registry.lookup(queryPlate);
        int bucket = registry.computeBucketIndex(queryPlate, 16);
        System.out.println("Plate " + queryPlate + " -> Bucket[" + bucket + "] -> Owner: "
            + (found != null ? found.getOwnerName() : "NOT FOUND"));

        // 3. Atomic Ownership Transfer (MySQL transaction + HashMap sync)
        dao.transferOwnership(
            queryPlate,
            "Divya Venkataraman",
            "Chennai",
            "Sale",
            "2026-12-10",
            registry
        );

        // 4. Super Admin Governance Override
        dao.reactivateFlaggedVehicle("daresh.250021@aiml.ritchennai.edu.in", queryPlate, registry);
    }
}
`,
  },
];
