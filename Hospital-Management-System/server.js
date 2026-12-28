const express = require("express");
const path = require("path");
const db = require("./src/database");
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
const wrap = fn => (req,res,next) => { try { fn(req,res,next); } catch(e) { next(e); } };
const today = () => new Date().toISOString().slice(0,10);

app.get("/api/dashboard", wrap((req,res) => {
 res.json({
  patients: db.prepare("SELECT COUNT(*) n FROM patients").get().n,
  doctors: db.prepare("SELECT COUNT(*) n FROM doctors").get().n,
  appointments: db.prepare("SELECT COUNT(*) n FROM appointments WHERE appointment_date=?").get(today()).n,
  unpaid: db.prepare("SELECT COALESCE(SUM(amount),0) n FROM bills WHERE status='Unpaid'").get().n
 });
}));
app.get("/api/patients", wrap((req,res) => {
 const q=`%${String(req.query.q||"").trim()}%`;
 res.json(db.prepare("SELECT * FROM patients WHERE name LIKE ? OR patient_code LIKE ? OR phone LIKE ? ORDER BY id DESC").all(q,q,q));
}));
app.post("/api/patients", wrap((req,res) => {
 const {patient_code,name,age,gender,phone,address="",blood_group=""}=req.body;
 if(!patient_code?.trim()||!name?.trim()||!Number.isInteger(Number(age))||Number(age)<0||!gender||!phone?.trim())
  return res.status(400).json({error:"Patient ID, name, valid age, gender and phone are required."});
 try {
  const x=db.prepare("INSERT INTO patients(patient_code,name,age,gender,phone,address,blood_group) VALUES(?,?,?,?,?,?,?)").run(patient_code.trim(),name.trim(),Number(age),gender,phone.trim(),address.trim(),blood_group);
  res.status(201).json(db.prepare("SELECT * FROM patients WHERE id=?").get(x.lastInsertRowid));
 } catch(e) { if(e.code==="SQLITE_CONSTRAINT_UNIQUE") return res.status(409).json({error:"Patient ID already exists."}); throw e; }
}));
app.put("/api/patients/:id", wrap((req,res) => {
 const {patient_code,name,age,gender,phone,address="",blood_group=""}=req.body;
 if(!patient_code?.trim()||!name?.trim()||!Number.isInteger(Number(age))||Number(age)<0||!gender||!phone?.trim()) return res.status(400).json({error:"Please complete all required fields."});
 try {
  const x=db.prepare("UPDATE patients SET patient_code=?,name=?,age=?,gender=?,phone=?,address=?,blood_group=? WHERE id=?").run(patient_code.trim(),name.trim(),Number(age),gender,phone.trim(),address.trim(),blood_group,req.params.id);
  if(!x.changes)return res.status(404).json({error:"Patient not found."});
  res.json({message:"Patient updated."});
 } catch(e) { if(e.code==="SQLITE_CONSTRAINT_UNIQUE") return res.status(409).json({error:"Patient ID already exists."}); throw e; }
}));
app.delete("/api/patients/:id", wrap((req,res) => {
 const x=db.prepare("DELETE FROM patients WHERE id=?").run(req.params.id);
 if(!x.changes)return res.status(404).json({error:"Patient not found."});
 res.json({message:"Patient and related records deleted."});
}));

app.get("/api/doctors", wrap((req,res)=>res.json(db.prepare("SELECT * FROM doctors ORDER BY name").all())));
app.post("/api/doctors", wrap((req,res)=>{
 const {name,specialty,phone="",fee=0}=req.body;
 if(!name?.trim()||!specialty?.trim()||!Number.isFinite(Number(fee))||Number(fee)<0)return res.status(400).json({error:"Doctor name, specialty and valid fee are required."});
 const x=db.prepare("INSERT INTO doctors(name,specialty,phone,fee) VALUES(?,?,?,?)").run(name.trim(),specialty.trim(),phone.trim(),Number(fee));
 res.status(201).json(db.prepare("SELECT * FROM doctors WHERE id=?").get(x.lastInsertRowid));
}));
app.put("/api/doctors/:id", wrap((req,res)=>{
 const {name,specialty,phone="",fee=0,availability="Available"}=req.body;
 if(!name?.trim()||!specialty?.trim()||!Number.isFinite(Number(fee))||Number(fee)<0)return res.status(400).json({error:"Enter valid doctor details."});
 const x=db.prepare("UPDATE doctors SET name=?,specialty=?,phone=?,fee=?,availability=? WHERE id=?").run(name.trim(),specialty.trim(),phone.trim(),Number(fee),availability,req.params.id);
 if(!x.changes)return res.status(404).json({error:"Doctor not found."});
 res.json({message:"Doctor updated."});
}));
app.delete("/api/doctors/:id", wrap((req,res)=>{
 try { const x=db.prepare("DELETE FROM doctors WHERE id=?").run(req.params.id); if(!x.changes)return res.status(404).json({error:"Doctor not found."}); res.json({message:"Doctor deleted."}); }
 catch(e){ if(e.code==="SQLITE_CONSTRAINT_FOREIGNKEY")return res.status(409).json({error:"Doctor has appointments and cannot be deleted."}); throw e; }
}));

app.get("/api/appointments", wrap((req,res)=>res.json(db.prepare(`SELECT a.*,p.name patient_name,p.patient_code,d.name doctor_name,d.specialty
 FROM appointments a JOIN patients p ON p.id=a.patient_id JOIN doctors d ON d.id=a.doctor_id ORDER BY a.appointment_date DESC,a.appointment_time DESC`).all())));
app.post("/api/appointments", wrap((req,res)=>{
 const {patient_id,doctor_id,appointment_date,appointment_time,reason=""}=req.body;
 if(!db.prepare("SELECT id FROM patients WHERE id=?").get(patient_id)||!db.prepare("SELECT id FROM doctors WHERE id=? AND availability='Available'").get(doctor_id)||!appointment_date||!appointment_time)
  return res.status(400).json({error:"Choose a valid patient, available doctor, date and time."});
 try {
  const x=db.prepare("INSERT INTO appointments(patient_id,doctor_id,appointment_date,appointment_time,reason) VALUES(?,?,?,?,?)").run(patient_id,doctor_id,appointment_date,appointment_time,reason.trim());
  res.status(201).json({id:x.lastInsertRowid});
 } catch(e) { if(e.code==="SQLITE_CONSTRAINT_UNIQUE")return res.status(409).json({error:"Doctor already has an appointment at that date and time."}); throw e; }
}));
app.patch("/api/appointments/:id", wrap((req,res)=>{
 const {status}=req.body;
 if(!["Scheduled","Completed","Cancelled"].includes(status))return res.status(400).json({error:"Invalid appointment status."});
 const x=db.prepare("UPDATE appointments SET status=? WHERE id=?").run(status,req.params.id);
 if(!x.changes)return res.status(404).json({error:"Appointment not found."});
 res.json({message:"Appointment updated."});
}));
app.delete("/api/appointments/:id", wrap((req,res)=>{
 const x=db.prepare("DELETE FROM appointments WHERE id=?").run(req.params.id);
 if(!x.changes)return res.status(404).json({error:"Appointment not found."});
 res.json({message:"Appointment deleted."});
}));

app.get("/api/bills", wrap((req,res)=>res.json(db.prepare(`SELECT b.*,p.name patient_name,p.patient_code FROM bills b JOIN patients p ON p.id=b.patient_id ORDER BY b.bill_date DESC,b.id DESC`).all())));
app.post("/api/bills", wrap((req,res)=>{
 const {patient_id,description,amount,bill_date=today()}=req.body;
 if(!db.prepare("SELECT id FROM patients WHERE id=?").get(patient_id)||!description?.trim()||!Number.isFinite(Number(amount))||Number(amount)<0||!bill_date)
  return res.status(400).json({error:"Select a patient and enter valid bill details."});
 const x=db.prepare("INSERT INTO bills(patient_id,description,amount,bill_date) VALUES(?,?,?,?)").run(patient_id,description.trim(),Number(amount),bill_date);
 res.status(201).json({id:x.lastInsertRowid});
}));
app.patch("/api/bills/:id", wrap((req,res)=>{
 const {status}=req.body;if(!["Paid","Unpaid"].includes(status))return res.status(400).json({error:"Invalid bill status."});
 const x=db.prepare("UPDATE bills SET status=? WHERE id=?").run(status,req.params.id);
 if(!x.changes)return res.status(404).json({error:"Bill not found."});
 res.json({message:"Bill updated."});
}));
app.delete("/api/bills/:id", wrap((req,res)=>{
 const x=db.prepare("DELETE FROM bills WHERE id=?").run(req.params.id);
 if(!x.changes)return res.status(404).json({error:"Bill not found."});
 res.json({message:"Bill deleted."});
}));
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.use((e,req,res,next)=>{console.error(e);res.status(500).json({error:"Internal server error."});});
app.listen(PORT,()=>console.log(`Hospital Management System running at http://localhost:${PORT}`));
