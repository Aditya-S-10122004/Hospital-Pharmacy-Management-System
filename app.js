import express from "express";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import pool from "./db.js";

dotenv.config();

const app = express();
const PORT = 3000;

/* __dirname fix for ES modules */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* View engine */
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

/* Middleware */
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

/* Static files */
app.use(express.static(path.join(__dirname, "public")));

/* ---------------- ROUTES ---------------- */

/* Home */
app.get("/", (req, res) => {
  res.render("index");
});

/* Admin */
app.get("/admin", (req, res) => {
  res.render("admin");
});

app.get("/admin/staff", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM Staff ORDER BY staff_id");
    res.render("admin-staff", { staff: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching staff");
  }
});

app.post("/admin/staff/add", async (req, res) => {
  const { name, age, gender, specialty, role } = req.body;

  try {
    await pool.query(
      `INSERT INTO Staff (name, age, gender, specialty, role)
       VALUES ($1, $2, $3, $4, $5)`,
      [name, age, gender, specialty, role]
    );

    res.redirect("/admin/staff");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error adding staff");
  }
});

app.get("/admin/add-staff", (req, res) => {
  res.render("admin-add-staff");
});

app.get("/admin/patients", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM Patients WHERE is_admitted = true"
    );
    res.render("admin-patients", { patients: result.rows });
  } catch (err) {
    res.status(500).send("Error fetching patients");
  }
});

app.post("/admin/patient/admit/:id", async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query(
      "UPDATE Patients SET is_admitted = true WHERE patient_id = $1",
      [id]
    );
    res.redirect("/admin/patients");
  } catch (err) {
    res.status(500).send("Error updating patient");
  }
});

app.post("/admin/appointment/delete/:id", async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query("DELETE FROM Appointments WHERE app_id = $1", [id]);
    res.redirect("/admin");
  } catch (err) {
    res.status(500).send("Error deleting appointment");
  }
});

app.get("/admin/appointments", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        a.app_id,
        p.name AS patient_name,
        s.name AS doctor_name
      FROM Appointments a
      JOIN Patients p ON a.patient_id = p.patient_id
      JOIN Staff s ON a.doctor_id = s.staff_id
    `);

    res.render("admin-appointments", { appointments: result.rows });
  } catch (err) {
    res.status(500).send("Error fetching appointments");
  }
});

app.get("/admin/staff/edit/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query("SELECT * FROM Staff WHERE staff_id = $1", [
      id,
    ]);

    res.render("admin-edit-staff", { staff: result.rows[0] });
  } catch (err) {
    res.status(500).send("Error loading staff data");
  }
});

app.post("/admin/staff/update/:id", async (req, res) => {
  const { id } = req.params;
  const { name, age, gender, specialty, role } = req.body;

  try {
    await pool.query(
      `UPDATE Staff
       SET name = $1,
           age = $2,
           gender = $3,
           specialty = $4,
           role = $5
       WHERE staff_id = $6`,
      [name, age, gender, specialty, role, id]
    );

    res.redirect("/admin/staff");
  } catch (err) {
    res.status(500).send("Error updating staff");
  }
});

app.get("/admin/patient/edit/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      "SELECT * FROM Patients WHERE patient_id = $1",
      [id]
    );

    res.render("admin-edit-patient", {
      patient: result.rows[0],
    });
  } catch (err) {
    res.status(500).send("Error loading patient data");
  }
});

app.get("/admin/stats", async (req, res) => {
  try {
    const totalPatients = await pool.query("SELECT COUNT(*) FROM Patients");

    const avgAge = await pool.query("SELECT AVG(age) FROM Patients");

    res.json({
      total_patients: totalPatients.rows[0].count,
      average_age: avgAge.rows[0].avg,
    });
  } catch (err) {
    res.status(500).send("Error fetching stats");
  }
});

app.get("/admin/add-patient", async (req, res) => {
  try {
    const doctors = await pool.query(
      "SELECT staff_id, name FROM Staff WHERE role = 'Doctor'"
    );

    res.render("admin-add-patient", {
      doctors: doctors.rows,
    });
  } catch (err) {
    res.status(500).send("Error loading add patient page");
  }
});

app.post("/admin/patient/add", async (req, res) => {
  const { name, age, gender, is_admitted, doctor_id } = req.body;

  try {
    const patientResult = await pool.query(
      `INSERT INTO Patients (name, age, gender, is_admitted)
       VALUES ($1, $2, $3, $4)
       RETURNING patient_id`,
      [name, age, gender, is_admitted === "true"]
    );

    const patientId = patientResult.rows[0].patient_id;

    await pool.query(
      `INSERT INTO Appointments (patient_id, doctor_id)
       VALUES ($1, $2)`,
      [patientId, doctor_id]
    );

    res.redirect("/admin/patients");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error adding patient");
  }
});

app.post("/admin/patient/update/:id", async (req, res) => {
  const { id } = req.params;
  const { name, age, gender, is_admitted } = req.body;

  try {
    await pool.query(
      `UPDATE Patients
       SET name = $1,
           age = $2,
           gender = $3,
           is_admitted = $4
       WHERE patient_id = $5`,
      [name, age, gender, is_admitted === "true", id]
    );

    res.redirect("/admin/patients");
  } catch (err) {
    res.status(500).send("Error updating patient");
  }
});

app.post("/admin/staff/delete/:id", async (req, res) => {
  const { id } = req.params;
  await pool.query("DELETE FROM Staff WHERE staff_id = $1", [id]);
  res.redirect("/admin/staff");
});

/* Doctor */

app.get("/doctor", async (req, res) => {
  try {
    const doctors = await pool.query(
      "SELECT staff_id, name, specialty FROM Staff WHERE role = 'Doctor'"
    );

    res.render("doctor-select", {
      doctors: doctors.rows,
    });
  } catch (err) {
    res.status(500).send("Error loading doctors");
  }
});

app.get("/doctor/panel", (req, res) => {
  const { doctorId } = req.query;

  if (!doctorId) {
    return res.redirect("/doctor");
  }

  res.render("doctor", { doctorId });
});

app.get("/doctor/appointments/:doctorId", async (req, res) => {
  const { doctorId } = req.params;

  try {
    const result = await pool.query(
      `
      SELECT 
        a.app_id,
        p.name AS patient_name,
        p.age,
        p.gender
      FROM Appointments a
      JOIN Patients p ON a.patient_id = p.patient_id
      WHERE a.doctor_id = $1
    `,
      [doctorId]
    );

    res.render("doctor-appointments", { appointments: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching appointments");
  }
});

app.post("/doctor/prescription/add", async (req, res) => {
  const { patient_id, doctor_id, medicine_id, quantity } = req.body;

  try {
    await pool.query(
      `INSERT INTO Prescriptions 
       (patient_id, doctor_id, medicine_id, quantity, status)
       VALUES ($1, $2, $3, $4, 'Pending')`,
      [patient_id, doctor_id, medicine_id, quantity]
    );

    await pool.query(
      `UPDATE Medicines
       SET stock = stock - $1
       WHERE medicine_id = $2`,
      [quantity, medicine_id]
    );

    res.redirect("/doctor");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error creating prescription");
  }
});

app.get("/doctor/prescriptions/:doctorId", async (req, res) => {
  const { doctorId } = req.params;

  try {
    const result = await pool.query(
      `
      SELECT
        pr.pres_id,
        p.name AS patient_name,
        m.m_name AS medicine_name,
        pr.quantity,
        pr.status
      FROM Prescriptions pr
      JOIN Patients p ON pr.patient_id = p.patient_id
      JOIN Medicines m ON pr.medicine_id = m.medicine_id
      WHERE pr.doctor_id = $1
    `,
      [doctorId]
    );

    res.render("doctor-prescriptions", { prescriptions: result.rows });
  } catch (err) {
    res.status(500).send("Error fetching prescriptions");
  }
});

app.get("/doctor/no-prescription", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM Patients
      WHERE patient_id NOT IN (
        SELECT DISTINCT patient_id
        FROM Prescriptions
      )
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching data");
  }
});

app.get("/doctor/prescription-count", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        s.name AS doctor_name,
        COUNT(pr.pres_id) AS total_prescriptions
      FROM Staff s
      LEFT JOIN Prescriptions pr ON s.staff_id = pr.doctor_id
      WHERE s.role = 'Doctor'
      GROUP BY s.name
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching count");
  }
});

app.get("/doctor/add-prescription", async (req, res) => {
  const { doctorId } = req.query;

  try {
    const patients = await pool.query("SELECT patient_id, name FROM Patients");
    const medicines = await pool.query(
      "SELECT medicine_id, m_name FROM Medicines"
    );

    res.render("doctor-add-prescription", {
      patients: patients.rows,
      medicines: medicines.rows,
      doctorId,
    });
  } catch (err) {
    res.status(500).send("Error loading form");
  }
});

app.post("/doctor/prescription/delete/:id", async (req, res) => {
  const { id } = req.params;
  await pool.query("DELETE FROM Prescriptions WHERE pres_id = $1", [id]);
  res.redirect("back");
});

/* Medical / Pharmacy */
app.get("/medical", (req, res) => {
  res.render("medical");
});

app.get("/medical/medicines", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM Medicines ORDER BY m_name");
    res.render("medical-medicines", { medicines: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching medicines");
  }
});

app.get("/medical/low-stock", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM Medicines WHERE stock < 10");
    res.render("medical-low-stock", { medicines: result.rows });
  } catch (err) {
    res.status(500).send("Error fetching low stock medicines");
  }
});

app.get("/medical/update-stock", async (req, res) => {
  const medicines = await pool.query(
    "SELECT medicine_id, m_name FROM Medicines ORDER BY m_name"
  );
  res.render("medical-update-stock", { medicines: medicines.rows });
});

app.post("/medical/medicine/add", async (req, res) => {
  const { m_name, stock, price, section } = req.body;

  await pool.query(
    `INSERT INTO Medicines (m_name, stock, price, section)
     VALUES ($1,$2,$3,$4)`,
    [m_name, stock, price, section]
  );

  res.redirect("/medical/medicines");
});

app.post("/medical/medicine/update-stock", async (req, res) => {
  const { medicine_id, stock } = req.body;

  await pool.query("UPDATE Medicines SET stock = $1 WHERE medicine_id = $2", [
    stock,
    medicine_id,
  ]);

  res.redirect("/medical/medicines");
});

app.get("/medical/prescriptions", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        pr.pres_id,
        p.name AS patient_name,
        s.name AS doctor_name,
        m.m_name AS medicine_name,
        pr.quantity,
        pr.status
      FROM Prescriptions pr
      JOIN Patients p ON pr.patient_id = p.patient_id
      JOIN Staff s ON pr.doctor_id = s.staff_id
      JOIN Medicines m ON pr.medicine_id = m.medicine_id
    `);

    res.render("medical-prescriptions", { prescriptions: result.rows });
  } catch (err) {
    res.status(500).send("Error fetching prescriptions");
  }
});

app.get("/medical/add-medicine", (req, res) => {
  res.render("medical-add-medicine");
});

app.get("/medical/medicine/edit/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      "SELECT * FROM Medicines WHERE medicine_id = $1",
      [id]
    );

    res.render("medical-edit-medicine", {
      medicine: result.rows[0],
    });
  } catch (err) {
    res.status(500).send("Error loading medicine");
  }
});

app.post("/medical/medicine/update/:id", async (req, res) => {
  const { id } = req.params;
  const { m_name, stock, price, section } = req.body;

  try {
    await pool.query(
      `UPDATE Medicines
       SET m_name = $1,
           stock = $2,
           price = $3,
           section = $4
       WHERE medicine_id = $5`,
      [m_name, stock, price, section, id]
    );

    res.redirect("/medical/medicines");
  } catch (err) {
    res.status(500).send("Error updating medicine");
  }
});

app.post("/medical/prescription/complete/:id", async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query(
      "UPDATE Prescriptions SET status = 'Completed' WHERE pres_id = $1",
      [id]
    );
    res.redirect("/medical/prescriptions");
  } catch (err) {
    res.status(500).send("Error updating prescription");
  }
});

app.post("/medical/medicine/delete/:id", async (req, res) => {
  const { id } = req.params;
  await pool.query("DELETE FROM Medicines WHERE medicine_id = $1", [id]);
  res.redirect("/medical/medicines");
});

app.post("/medical/prescription/delete/:id", async (req, res) => {
  const { id } = req.params;
  await pool.query("DELETE FROM Prescriptions WHERE pres_id = $1", [id]);
  res.redirect("/medical/prescriptions");
});

app.post("/medical/medicine/dispense/:id", async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query(
      "UPDATE Medicines SET stock = stock - 1 WHERE medicine_id = $1",
      [id]
    );
    res.redirect("/medical/medicines");
  } catch (err) {
    res.status(500).send("Error updating stock");
  }
});

app.get("/medical/section-summary", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT section, COUNT(*) AS total_medicines
      FROM Medicines
      GROUP BY section
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching summary");
  }
});

app.get("/medical/high-stock", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT section, SUM(stock) AS total_stock
      FROM Medicines
      GROUP BY section
      HAVING SUM(stock) > 50
    `);

    res.json(result.rows);
  } catch (err) {
    res.status(500).send("Error fetching data");
  }
});

app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).send("Database connection error");
  }
});

app.listen(PORT, () => {
  console.log(`Server running at port : ${PORT}`);
});
