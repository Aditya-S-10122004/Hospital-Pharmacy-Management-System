CREATE TABLE Staff (
    staff_id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    age INT,
    gender VARCHAR(10),
    specialty VARCHAR(100),
    role VARCHAR(20),
    is_available BOOLEAN DEFAULT TRUE
);

CREATE TABLE Patients (
    patient_id SERIAL PRIMARY KEY,
    name VARCHAR(100),
    age INT,
    gender VARCHAR(10),
    is_admitted BOOLEAN DEFAULT FALSE
);

CREATE TABLE Medicines (
    medicine_id SERIAL PRIMARY KEY,
    m_name VARCHAR(100),
    stock INT,
    price INT,
    section VARCHAR(50)
);

CREATE TABLE Appointments (
    app_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES Patients(patient_id),
    doctor_id INT REFERENCES Staff(staff_id)
);

CREATE TABLE Prescriptions (
    pres_id SERIAL PRIMARY KEY,
    patient_id INT REFERENCES Patients(patient_id),
    doctor_id INT REFERENCES Staff(staff_id),
    medicine_id INT REFERENCES Medicines(medicine_id),
    quantity INT DEFAULT 1,
    status VARCHAR(20) DEFAULT 'Pending'
);

INSERT INTO Staff (name, age, gender, specialty, role) VALUES
('Dr. Arun Patil', 45, 'Male', 'Cardiology', 'Doctor'),
('Dr. Neha Sharma', 38, 'Female', 'Neurology', 'Doctor'),
('Suresh Rao', 35, 'Male', 'Administration', 'Admin'),
('Meena Joshi', 30, 'Female', 'Pharmacy', 'Medical');

INSERT INTO Patients (name, age, gender, is_admitted) VALUES
('Amit Verma', 32, 'Male', true),
('Priya Singh', 26, 'Female', false),
('Rahul Mehta', 40, 'Male', true);

INSERT INTO Medicines (m_name, stock, price, section) VALUES
('Paracetamol', 50, 10, 'General'),
('Amoxicillin', 20, 25, 'Antibiotic'),
('Ibuprofen', 15, 18, 'Pain Relief');

INSERT INTO Appointments (patient_id, doctor_id) VALUES
(1, 1),
(2, 2),
(3, 1);

INSERT INTO Prescriptions (patient_id, doctor_id, medicine_id, quantity)
VALUES (1, 1, 1, 2);

-- View all staff
SELECT * FROM Staff;

-- View all patients
SELECT * FROM Patients;

-- View all medicines
SELECT * FROM Medicines;

-- View admitted patients
SELECT * FROM Patients WHERE is_admitted = true;

-- View low stock medicines
SELECT * FROM Medicines WHERE stock < 10;

-- Appointments with patient & doctor
SELECT a.app_id, p.name AS patient, s.name AS doctor
FROM Appointments a
JOIN Patients p ON a.patient_id = p.patient_id
JOIN Staff s ON a.doctor_id = s.staff_id;

-- Prescriptions with full details
SELECT
    pr.pres_id,
    p.name AS patient,
    s.name AS doctor,
    m.m_name AS medicine,
    pr.quantity,
    pr.status
FROM Prescriptions pr
JOIN Patients p ON pr.patient_id = p.patient_id
JOIN Staff s ON pr.doctor_id = s.staff_id
JOIN Medicines m ON pr.medicine_id = m.medicine_id;

-- Add staff
INSERT INTO Staff (name, age, gender, specialty, role)
VALUES ('Dr. Kiran Rao', 42, 'Male', 'Orthopedics', 'Doctor');

-- Add patient
INSERT INTO Patients (name, age, gender, is_admitted)
VALUES ('Sneha Kulkarni', 29, 'Female', false);

-- Add medicine
INSERT INTO Medicines (m_name, stock, price, section)
VALUES ('Vitamin D', 60, 15, 'Supplements');

-- Create appointment
INSERT INTO Appointments (patient_id, doctor_id)
VALUES (4, 1);

-- Create prescription
INSERT INTO Prescriptions (patient_id, doctor_id, medicine_id, quantity)
VALUES (2, 2, 3, 1);

-- Edit staff
UPDATE Staff
SET name = 'Dr. Arun P',
    age = 46
WHERE staff_id = 1;

-- Edit patient
UPDATE Patients
SET is_admitted = true
WHERE patient_id = 2;

-- Update medicine stock
UPDATE Medicines
SET stock = 40
WHERE medicine_id = 1;

-- Reduce stock after prescription
UPDATE Medicines
SET stock = stock - 2
WHERE medicine_id = 1;

-- Change prescription status
UPDATE Prescriptions
SET status = 'Completed'
WHERE pres_id = 1;

-- Delete staff
DELETE FROM Staff WHERE staff_id = 4;

-- Delete medicine
DELETE FROM Medicines WHERE medicine_id = 3;

-- Delete appointment
DELETE FROM Appointments WHERE app_id = 2;

-- Count patients
SELECT COUNT(*) FROM Patients;

-- Average patient age
SELECT AVG(age) FROM Patients;

-- Total stock per section
SELECT section, SUM(stock)
FROM Medicines
GROUP BY section;

-- Doctors with number of prescriptions
SELECT s.name, COUNT(pr.pres_id)
FROM Staff s
LEFT JOIN Prescriptions pr ON s.staff_id = pr.doctor_id
WHERE s.role = 'Doctor'
GROUP BY s.name;

-- Patients without prescriptions
SELECT *
FROM Patients
WHERE patient_id NOT IN (
    SELECT DISTINCT patient_id
    FROM Prescriptions
);

-- Sections with high stock
SELECT section, SUM(stock)
FROM Medicines
GROUP BY section
HAVING SUM(stock) > 50;
