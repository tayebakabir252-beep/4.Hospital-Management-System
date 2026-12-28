const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");
const dir = path.join(__dirname, "..", "data");
fs.mkdirSync(dir, { recursive: true });
const db = new Database(path.join(dir, "hospital.db"));
db.pragma("foreign_keys = ON");
db.exec(`
CREATE TABLE IF NOT EXISTS patients (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 patient_code TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 age INTEGER NOT NULL,
 gender TEXT NOT NULL,
 phone TEXT NOT NULL,
 address TEXT DEFAULT '',
 blood_group TEXT DEFAULT '',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS doctors (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT NOT NULL,
 specialty TEXT NOT NULL,
 phone TEXT DEFAULT '',
 fee REAL NOT NULL DEFAULT 0,
 availability TEXT NOT NULL DEFAULT 'Available'
);
CREATE TABLE IF NOT EXISTS appointments (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
 doctor_id INTEGER NOT NULL REFERENCES doctors(id) ON DELETE RESTRICT,
 appointment_date TEXT NOT NULL,
 appointment_time TEXT NOT NULL,
 reason TEXT DEFAULT '',
 status TEXT NOT NULL DEFAULT 'Scheduled',
 UNIQUE(doctor_id, appointment_date, appointment_time)
);
CREATE TABLE IF NOT EXISTS bills (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
 description TEXT NOT NULL,
 amount REAL NOT NULL CHECK(amount >= 0),
 bill_date TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'Unpaid'
);
`);
if (db.prepare("SELECT COUNT(*) n FROM doctors").get().n === 0) {
 const add = db.prepare("INSERT INTO doctors(name,specialty,phone,fee) VALUES(?,?,?,?)");
 add.run("Dr. Ayesha Rahman", "Cardiology", "01700000001", 800);
 add.run("Dr. Tanvir Hasan", "Medicine", "01700000002", 500);
 add.run("Dr. Nusrat Jahan", "Pediatrics", "01700000003", 600);
}
module.exports = db;
