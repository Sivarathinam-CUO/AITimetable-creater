import React, { useState } from "react";
import {
  supabase,
  mapStaff,
  mapClass,
  mapSubject,
  mapRoom,
  mapTimetable,
} from "../api/supabase";
import { C, card, thStyle, tdStyle, tag, btn } from "../styles/theme";
import { Heading, Spinner } from "./Common";
import { subjectColor, DEFAULT_DAYS, DEFAULT_SLOTS } from "../logic/utils";
import { runIntegratedEngine } from "../logic/integratedEngine";

export async function seedDatabase(
  setStaff,
  setClasses,
  setSubjects,
  setRooms,
  toast,
  setResult
) {
  try {
    const client = supabase;

    const tablesToClear = ["subjects", "staff", "classes", "rooms"];

    for (const table of tablesToClear) {
      const { error } = await client
        .from(table)
        .delete()
        .neq("id", "00000000-0000-0000-0000-000000000000");

      if (error) throw error;
    }

    const staffRows = [
      {
        name: "Dr. S.Palanivel",
        subject: "Data Structures",
        dept: "CSE",
        email: "spal_yughu@yahoo.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: true,
      },
      {
        name: "Dr. R.Priya",
        subject: "Computer Networks",
        dept: "CSE",
        email: "prykndn@yahoo.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Dr. N.J.Nalini",
        subject: "Operating Systems",
        dept: "CSE",
        email: "njncse78@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Dr. S.Mohan",
        subject: "Database Management",
        dept: "CSE",
        email: "mohancseau@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: true,
      },
      {
        name: "Dr. A. Rajendran",
        subject: "Engg Mathematics",
        dept: "IT",
        email: "rajendran@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: true,
      },
      {
        name: "Prof. K. Prabhakaran",
        subject: "Manufacturing Tech",
        dept: "IT",
        email: "prabha@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Dr. V. Sundaram",
        subject: "Thermodynamics",
        dept: "IT",
        email: "sundaram@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Ms. R. Gayathri",
        subject: "Engineering Drawing",
        dept: "IT",
        email: "gayathri@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: true,
      },
      {
        name: "Prof. C. Anand",
        subject: "Strength of Materials",
        dept: "Mech",
        email: "anand@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Dr. N. Vijayalakshmi",
        subject: "Machine Design",
        dept: "Mech",
        email: "vijaya@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Mr. T. Balasubramani",
        subject: "Metrology",
        dept: "Mech",
        email: "bala@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Dr. G. Chellapandi",
        subject: "Structural Analysis",
        dept: "Civil",
        email: "chella@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: true,
      },
      {
        name: "Dr. P. Sivakumar",
        subject: "Engineering Physics",
        dept: "Common",
        email: "siva@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: true,
      },
      {
        name: "Prof. Q. Meenakshi",
        subject: "Engineering Chemistry",
        dept: "Common",
        email: "meena@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Mr. E. Ramasamy",
        subject: "English",
        dept: "Common",
        email: "rama@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: true,
      },
      {
        name: "Dr. B. Murugan",
        subject: "Fluid Mechanics",
        dept: "Mech",
        email: "murugan@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Prof. H. Saraswathi",
        subject: "Surveying",
        dept: "Civil",
        email: "saraswathi@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: true,
      },
      {
        name: "Dr. J. Krishnamurthy",
        subject: "Geotechnical Engg",
        dept: "Civil",
        email: "krishnamurthy@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: false,
      },
      {
        name: "Ms. L. Nandhini",
        subject: "Environmental Engg",
        dept: "Civil",
        email: "nandhini@gmail.com",
        availability: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        max_hrs_day: 5,
        prefer_morning: true,
      },
    ];

    const { data: tData, error: tErr } = await client
      .from("staff")
      .insert(staffRows.map((row) => ({ id: crypto.randomUUID(), ...row })))
      .select();

    if (tErr) throw tErr;

    const classRows = [
      {
        name: "CSE",
        year: 1,
        section: "A",
        dept: "Computer Science & Engineering",
        capacity: 60,
      },
      {
        name: "DS",
        year: 1,
        section: "A",
        dept: "Computer Science & Engineering",
        capacity: 60,
      },
      {
        name: "IT",
        year: 1,
        section: "A",
        dept: "Information Technology",
        capacity: 55,
      },
      {
        name: "EEE",
        year: 1,
        section: "A",
        dept: "Electrical Engineering",
        capacity: 55,
      },
      {
        name: "ECE",
        year: 1,
        section: "A",
        dept: "Electronics & Communication Engineering",
        capacity: 60,
      },
      {
        name: "MECH",
        year: 1,
        section: "A",
        dept: "Mechanical Engineering",
        capacity: 60,
      },
      {
        name: "CIVIL",
        year: 1,
        section: "A",
        dept: "Civil Engineering",
        capacity: 55,
      },
      {
        name: "C&S",
        year: 1,
        section: "A",
        dept: "Civil Engineering",
        capacity: 55,
      },
    ];

    const { data: cData, error: cErr } = await client
      .from("classes")
      .insert(classRows.map((row) => ({ id: crypto.randomUUID(), ...row })))
      .select();

    if (cErr) throw cErr;

    const teacherId = Object.fromEntries(
      tData.map((teacher) => [teacher.name, teacher.id])
    );
    const classId = Object.fromEntries(
      cData.map((classItem) => [classItem.name, classItem.id])
    );

    const subjectRows = [
      // CSE
      { class_id: classId.CSE, teacher_id: teacherId["Dr. S.Palanivel"], name: "Data Structures", hours_per_week: 5, is_lab: false },
      { class_id: classId.CSE, teacher_id: teacherId["Dr. R.Priya"], name: "Computer Networks", hours_per_week: 4, is_lab: false },
      { class_id: classId.CSE, teacher_id: teacherId["Dr. N.J.Nalini"], name: "Operating Systems", hours_per_week: 4, is_lab: false },
      { class_id: classId.CSE, teacher_id: teacherId["Dr. S.Mohan"], name: "Database Management", hours_per_week: 4, is_lab: false },
      { class_id: classId.CSE, teacher_id: teacherId["Dr. P. Sivakumar"], name: "Engineering Physics", hours_per_week: 4, is_lab: false },
      { class_id: classId.CSE, teacher_id: teacherId["Mr. E. Ramasamy"], name: "English", hours_per_week: 3, is_lab: false },
      { class_id: classId.CSE, teacher_id: teacherId["Dr. S.Palanivel"], name: "DS Lab", hours_per_week: 4, is_lab: true },
      { class_id: classId.CSE, teacher_id: teacherId["Dr. P. Sivakumar"], name: "Physics Lab", hours_per_week: 4, is_lab: true },

      // DS
      { class_id: classId.DS, teacher_id: teacherId["Dr. S.Palanivel"], name: "Data Structures", hours_per_week: 5, is_lab: false },
      { class_id: classId.DS, teacher_id: teacherId["Dr. R.Priya"], name: "Computer Networks", hours_per_week: 4, is_lab: false },
      { class_id: classId.DS, teacher_id: teacherId["Dr. N.J.Nalini"], name: "Operating Systems", hours_per_week: 4, is_lab: false },
      { class_id: classId.DS, teacher_id: teacherId["Dr. S.Mohan"], name: "Database Management", hours_per_week: 4, is_lab: false },
      { class_id: classId.DS, teacher_id: teacherId["Prof. Q. Meenakshi"], name: "Engineering Chemistry", hours_per_week: 4, is_lab: false },
      { class_id: classId.DS, teacher_id: teacherId["Mr. E. Ramasamy"], name: "English", hours_per_week: 3, is_lab: false },
      { class_id: classId.DS, teacher_id: teacherId["Dr. S.Mohan"], name: "DBMS Lab", hours_per_week: 4, is_lab: true },
      { class_id: classId.DS, teacher_id: teacherId["Prof. Q. Meenakshi"], name: "Chemistry Lab", hours_per_week: 4, is_lab: true },

      // IT
      { class_id: classId.IT, teacher_id: teacherId["Dr. A. Rajendran"], name: "Engg Mathematics", hours_per_week: 5, is_lab: false },
      { class_id: classId.IT, teacher_id: teacherId["Prof. K. Prabhakaran"], name: "Manufacturing Tech", hours_per_week: 4, is_lab: false },
      { class_id: classId.IT, teacher_id: teacherId["Dr. V. Sundaram"], name: "Thermodynamics", hours_per_week: 4, is_lab: false },
      { class_id: classId.IT, teacher_id: teacherId["Ms. R. Gayathri"], name: "Engineering Drawing", hours_per_week: 4, is_lab: false },
      { class_id: classId.IT, teacher_id: teacherId["Dr. P. Sivakumar"], name: "Engineering Physics", hours_per_week: 4, is_lab: false },
      { class_id: classId.IT, teacher_id: teacherId["Mr. E. Ramasamy"], name: "English", hours_per_week: 3, is_lab: false },
      { class_id: classId.IT, teacher_id: teacherId["Prof. K. Prabhakaran"], name: "Manufacturing Lab", hours_per_week: 4, is_lab: true },
      { class_id: classId.IT, teacher_id: teacherId["Dr. P. Sivakumar"], name: "Physics Lab", hours_per_week: 4, is_lab: true },

      // EEE
      { class_id: classId.EEE, teacher_id: teacherId["Dr. A. Rajendran"], name: "Engg Mathematics", hours_per_week: 5, is_lab: false },
      { class_id: classId.EEE, teacher_id: teacherId["Prof. K. Prabhakaran"], name: "Manufacturing Tech", hours_per_week: 4, is_lab: false },
      { class_id: classId.EEE, teacher_id: teacherId["Dr. V. Sundaram"], name: "Thermodynamics", hours_per_week: 4, is_lab: false },
      { class_id: classId.EEE, teacher_id: teacherId["Ms. R. Gayathri"], name: "Engineering Drawing", hours_per_week: 4, is_lab: false },
      { class_id: classId.EEE, teacher_id: teacherId["Prof. Q. Meenakshi"], name: "Engineering Chemistry", hours_per_week: 4, is_lab: false },
      { class_id: classId.EEE, teacher_id: teacherId["Mr. E. Ramasamy"], name: "English", hours_per_week: 3, is_lab: false },
      { class_id: classId.EEE, teacher_id: teacherId["Dr. V. Sundaram"], name: "Thermo Lab", hours_per_week: 4, is_lab: true },
      { class_id: classId.EEE, teacher_id: teacherId["Prof. Q. Meenakshi"], name: "Chemistry Lab", hours_per_week: 4, is_lab: true },

      // ECE
      { class_id: classId.ECE, teacher_id: teacherId["Dr. B. Murugan"], name: "Fluid Mechanics", hours_per_week: 5, is_lab: false },
      { class_id: classId.ECE, teacher_id: teacherId["Prof. C. Anand"], name: "Strength of Materials", hours_per_week: 4, is_lab: false },
      { class_id: classId.ECE, teacher_id: teacherId["Dr. N. Vijayalakshmi"], name: "Machine Design", hours_per_week: 4, is_lab: false },
      { class_id: classId.ECE, teacher_id: teacherId["Dr. A. Rajendran"], name: "Engg Mathematics", hours_per_week: 4, is_lab: false },
      { class_id: classId.ECE, teacher_id: teacherId["Dr. P. Sivakumar"], name: "Engineering Physics", hours_per_week: 4, is_lab: false },
      { class_id: classId.ECE, teacher_id: teacherId["Mr. E. Ramasamy"], name: "English", hours_per_week: 3, is_lab: false },
      { class_id: classId.ECE, teacher_id: teacherId["Dr. B. Murugan"], name: "Fluid Mechanics Lab", hours_per_week: 4, is_lab: true },
      { class_id: classId.ECE, teacher_id: teacherId["Mr. T. Balasubramani"], name: "Metrology Lab", hours_per_week: 4, is_lab: true },

      // MECH
      { class_id: classId.MECH, teacher_id: teacherId["Dr. B. Murugan"], name: "Fluid Mechanics", hours_per_week: 5, is_lab: false },
      { class_id: classId.MECH, teacher_id: teacherId["Prof. C. Anand"], name: "Strength of Materials", hours_per_week: 4, is_lab: false },
      { class_id: classId.MECH, teacher_id: teacherId["Dr. N. Vijayalakshmi"], name: "Machine Design", hours_per_week: 4, is_lab: false },
      { class_id: classId.MECH, teacher_id: teacherId["Dr. A. Rajendran"], name: "Engg Mathematics", hours_per_week: 4, is_lab: false },
      { class_id: classId.MECH, teacher_id: teacherId["Prof. Q. Meenakshi"], name: "Engineering Chemistry", hours_per_week: 4, is_lab: false },
      { class_id: classId.MECH, teacher_id: teacherId["Mr. E. Ramasamy"], name: "English", hours_per_week: 3, is_lab: false },
      { class_id: classId.MECH, teacher_id: teacherId["Prof. C. Anand"], name: "SOM Lab", hours_per_week: 4, is_lab: true },
      { class_id: classId.MECH, teacher_id: teacherId["Prof. Q. Meenakshi"], name: "Chemistry Lab", hours_per_week: 4, is_lab: true },

      // CIVIL
      { class_id: classId.CIVIL, teacher_id: teacherId["Dr. G. Chellapandi"], name: "Structural Analysis", hours_per_week: 5, is_lab: false },
      { class_id: classId.CIVIL, teacher_id: teacherId["Prof. H. Saraswathi"], name: "Surveying", hours_per_week: 4, is_lab: false },
      { class_id: classId.CIVIL, teacher_id: teacherId["Dr. J. Krishnamurthy"], name: "Geotechnical Engg", hours_per_week: 4, is_lab: false },
      { class_id: classId.CIVIL, teacher_id: teacherId["Dr. A. Rajendran"], name: "Engg Mathematics", hours_per_week: 4, is_lab: false },
      { class_id: classId.CIVIL, teacher_id: teacherId["Dr. P. Sivakumar"], name: "Engineering Physics", hours_per_week: 4, is_lab: false },
      { class_id: classId.CIVIL, teacher_id: teacherId["Mr. E. Ramasamy"], name: "English", hours_per_week: 3, is_lab: false },
      { class_id: classId.CIVIL, teacher_id: teacherId["Prof. H. Saraswathi"], name: "Survey Lab", hours_per_week: 4, is_lab: true },
      { class_id: classId.CIVIL, teacher_id: teacherId["Dr. P. Sivakumar"], name: "Physics Lab", hours_per_week: 4, is_lab: true },

      // C&S
      { class_id: classId["C&S"], teacher_id: teacherId["Dr. G. Chellapandi"], name: "Structural Analysis", hours_per_week: 5, is_lab: false },
      { class_id: classId["C&S"], teacher_id: teacherId["Prof. H. Saraswathi"], name: "Surveying", hours_per_week: 4, is_lab: false },
      { class_id: classId["C&S"], teacher_id: teacherId["Dr. J. Krishnamurthy"], name: "Geotechnical Engg", hours_per_week: 4, is_lab: false },
      { class_id: classId["C&S"], teacher_id: teacherId["Ms. L. Nandhini"], name: "Environmental Engg", hours_per_week: 4, is_lab: false },
      { class_id: classId["C&S"], teacher_id: teacherId["Prof. Q. Meenakshi"], name: "Engineering Chemistry", hours_per_week: 4, is_lab: false },
      { class_id: classId["C&S"], teacher_id: teacherId["Mr. E. Ramasamy"], name: "English", hours_per_week: 3, is_lab: false },
      { class_id: classId["C&S"], teacher_id: teacherId["Dr. J. Krishnamurthy"], name: "Geotech Lab", hours_per_week: 4, is_lab: true },
      { class_id: classId["C&S"], teacher_id: teacherId["Prof. Q. Meenakshi"], name: "Chemistry Lab", hours_per_week: 4, is_lab: true },
    ];

    const { error: sErr } = await client
      .from("subjects")
      .insert(subjectRows.map((row) => ({ id: crypto.randomUUID(), ...row })));

    if (sErr) throw sErr;

    const roomRows = [
      // Dedicated Class Lecture Halls
      { name: "LH-101 (CSE)", capacity: 65, is_lab: false },
      { name: "LH-102 (DS)", capacity: 65, is_lab: false },
      { name: "LH-201 (IT)", capacity: 65, is_lab: false },
      { name: "LH-202 (EEE)", capacity: 65, is_lab: false },
      { name: "LH-301 (ECE)", capacity: 65, is_lab: false },
      { name: "LH-302 (MECH)", capacity: 65, is_lab: false },
      { name: "LH-401 (CIVIL)", capacity: 65, is_lab: false },
      { name: "LH-402 (C&S)", capacity: 65, is_lab: false },

      // Tutorial and Smart Rooms
      { name: "Room 101 (Smart Seminar)", capacity: 65, is_lab: false },
      { name: "Room 102 (Tutorial Room 1)", capacity: 65, is_lab: false },
      { name: "Room 201 (Tutorial Room 2)", capacity: 65, is_lab: false },
      { name: "Room 202 (AV Seminar Hall)", capacity: 65, is_lab: false },

      // Specialized Lab Rooms
      { name: "CS Lab 1 (Programming & DS)", capacity: 70, is_lab: true },
      { name: "CS Lab 2 (Database & Systems)", capacity: 70, is_lab: true },
      { name: "Physics Lab 1 (Optics & Modern)", capacity: 70, is_lab: true },
      { name: "Physics Lab 2 (General Physics)", capacity: 70, is_lab: true },
      { name: "Chemistry Lab 1 (Analytical)", capacity: 35, is_lab: true },
      { name: "Chemistry Lab 2 (Polymer & Chem)", capacity: 70, is_lab: true },
      { name: "Mechanical Workshop Lab", capacity: 35, is_lab: true },
      { name: "SOM & Fluid Mechanics Lab", capacity: 35, is_lab: true },
      { name: "Civil Survey & Geotech Lab", capacity: 35, is_lab: true },
      { name: "CAD & Simulation Lab", capacity: 35, is_lab: true },
    ];

    const { error: rErr } = await client
      .from("rooms")
      .insert(roomRows.map((row) => ({ id: crypto.randomUUID(), ...row })));

    if (rErr) throw rErr;

    const { data: freshStaff, error: freshStaffError } = await client
      .from("staff")
      .select("*")
      .order("created_at");
    if (freshStaffError) throw freshStaffError;

    const { data: freshClasses, error: freshClassesError } = await client
      .from("classes")
      .select("*")
      .order("created_at");
    if (freshClassesError) throw freshClassesError;

    const { data: freshSubjects, error: freshSubjectsError } = await client
      .from("subjects")
      .select("*")
      .order("created_at");
    if (freshSubjectsError) throw freshSubjectsError;

    const { data: freshRooms, error: freshRoomsError } = await client
      .from("rooms")
      .select("*")
      .order("created_at");
    if (freshRoomsError) throw freshRoomsError;

    const mappedStaff = (freshStaff || []).map(mapStaff);
    const mappedClasses = (freshClasses || []).map(mapClass);
    const mappedSubjects = (freshSubjects || []).map(mapSubject);
    const mappedRooms = (freshRooms || []).map(mapRoom);

    setStaff?.(mappedStaff);
    setClasses?.(mappedClasses);
    setSubjects?.(mappedSubjects);
    setRooms?.(mappedRooms);

    try {
      const generated = runIntegratedEngine({
        teachers: mappedStaff,
        classes: mappedClasses,
        subjects: mappedSubjects,
        rooms: mappedRooms,
        days: DEFAULT_DAYS,
        slots: DEFAULT_SLOTS,
        batchLabEnabled: true,
      });

      const { data: timetableData, error: timetableError } = await client
        .from("timetables")
        .insert({
          timetable_data: generated.timetable,
          teacher_view: generated.teacherView,
          utilization: generated.utilization,
          violations: generated.violations || [],
          conflicts: generated.conflicts || 0,
          algorithm: "integrated-batch",
        })
        .select()
        .single();

      if (timetableError) throw timetableError;

      if (setResult && timetableData) {
        setResult({
          ...mapTimetable(timetableData),
          batchMeta: generated.batchMeta || {},
        });
      }
    } catch (generationError) {
      console.warn("Auto generation during seed warning:", generationError);
    }

    toast(
      "Sample data loaded — 19 faculty, 8 classes, 64 subjects (theory & labs), 22 rooms & complete timetable ready!",
      "success"
    );
  } catch (error) {
    toast("Seed failed: " + (error?.message || String(error)), "error");
  }
}

export function Dashboard({
  staff,
  classes,
  subjects,
  rooms,
  result,
  setResult,
  setPage,
  loading,
  setStaff,
  setClasses,
  setSubjects,
  setRooms,
  showToast,
  isAdmin,
}) {
  const [seeding, setSeeding] = useState(false);

  const totalHours = subjects.reduce(
    (total, subject) => total + subject.hoursPerWeek,
    0
  );
  const labCount = subjects.filter((subject) => subject.isLab).length;

  const handleSeed = async () => {
    if (!setStaff || !showToast) return;

    if (
      staff.length > 0 &&
      !window.confirm(
        "This will replace all existing data with complete sample data (theory, labs, rooms, and timetable). Continue?"
      )
    ) {
      return;
    }

    setSeeding(true);

    try {
      await seedDatabase(
        setStaff,
        setClasses,
        setSubjects,
        setRooms,
        showToast,
        setResult
      );
    } finally {
      setSeeding(false);
    }
  };

  const stats = [
    { value: staff.length, label: "Faculty", color: C.indigo, background: C.indigoLt, border: C.indigoBd, icon: "◉" },
    { value: classes.length, label: "Classes", color: C.sky, background: "#E0F2FE", border: "#BAE6FD", icon: "◫" },
    { value: subjects.length, label: "Subjects", color: C.amber, background: C.amberLt, border: C.amberBd, icon: "◎" },
    { value: labCount, label: "Lab Sessions", color: "#7C3AED", background: "#F5F3FF", border: "#DDD6FE", icon: "⚗" },
    { value: totalHours, label: "Weekly Hours", color: C.green, background: C.greenLt, border: C.greenBd, icon: "⏱" },
  ];

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 28,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <Heading
          sub={new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        >
          {isAdmin ? "Admin Dashboard" : "My Dashboard"}
        </Heading>

        {isAdmin && setStaff && (
          <button
            style={btn(C.indigo, "#fff", { fontSize: 13, padding: "8px 18px" })}
            onClick={handleSeed}
            disabled={seeding}
          >
            {seeding ? "⏳ Loading..." : "⚡ Load Sample Data"}
          </button>
        )}
      </div>

      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="grid-stats">
            {stats.map((stat) => (
              <div
                key={stat.label}
                style={{
                  background: stat.background,
                  border: `1.5px solid ${stat.border}`,
                  borderRadius: 12,
                  padding: "18px 20px",
                }}
              >
                <div style={{ fontSize: 13, marginBottom: 8 }}>{stat.icon}</div>
                <div
                  style={{
                    fontFamily: "'Playfair Display',serif",
                    fontSize: 30,
                    fontWeight: 700,
                    color: stat.color,
                  }}
                >
                  {stat.value}
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: stat.color,
                    fontWeight: 600,
                    textTransform: "uppercase",
                    marginTop: 6,
                  }}
                >
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          <div className="grid-2col">
            <div style={card()}>
              <h3
                style={{
                  fontFamily: "'Playfair Display',serif",
                  fontSize: 17,
                  fontWeight: 700,
                  margin: "0 0 16px",
                }}
              >
                Faculty Overview
              </h3>

              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={thStyle}>Name</th>
                    <th style={thStyle}>Dept</th>
                    <th style={thStyle}>Subject</th>
                    <th style={thStyle}>Load</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((teacher) => (
                    <tr key={teacher.id}>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: 600 }}>{teacher.name}</div>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontSize: 11, color: C.textSm }}>
                          {teacher.dept}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <span style={tag(subjectColor(teacher.subject))}>
                          {teacher.subject}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        {result
                          ? `${result.utilization?.[teacher.id] || 0}%`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}