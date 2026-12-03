/**
 * localDB.js - Offline-first localStorage mock of supabase-js
 * Pre-seeded with complete Annamalai faculty of engineering and technology demo data (theory, labs, rooms & timetables).
 */

import { runIntegratedEngine } from "../logic/integratedEngine.js";
import { DEFAULT_DAYS, DEFAULT_SLOTS } from "../logic/utils.js";

const uuid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      });

function buildInitialDemoData() {
  const staffRows = [
    { name:"Dr. S.Palanivel",       subject:"Data Structures",       dept:"CSE",    email:"spal_yughu@yahoo.com",   availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:true  },
    { name:"Dr. R.Priya",           subject:"Computer Networks",     dept:"CSE",    email:"prykndn@yahoo.com",   availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Dr. N.J.Nalini",       subject:"Operating Systems",     dept:"CSE",    email:"njncse78@gmail.com",   availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Dr. S.Mohan",          subject:"Database Management",   dept:"CSE",    email:"mohancseau@gmail.com",   availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:true  },
    { name:"Dr. A. Rajendran",     subject:"Engg Mathematics",      dept:"IT",    email:"rajendran@gmail.com", availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:true  },
    { name:"Prof. K. Prabhakaran", subject:"Manufacturing Tech",    dept:"IT",    email:"prabha@gmail.com",    availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Dr. V. Sundaram",      subject:"Thermodynamics",        dept:"IT",    email:"sundaram@gmail.com",  availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Ms. R. Gayathri",      subject:"Engineering Drawing",   dept:"IT",    email:"gayathri@gmail.com",  availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:true  },
    { name:"Dr. B. Murugan",       subject:"Fluid Mechanics",       dept:"Mech",   email:"murugan@gmail.com",   availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Prof. C. Anand",       subject:"Strength of Materials", dept:"Mech",   email:"anand@gmail.com",     availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:true  },
    { name:"Dr. N. Vijayalakshmi", subject:"Machine Design",        dept:"Mech",   email:"vijaya@gmail.com",    availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Mr. T. Balasubramani", subject:"Metrology",             dept:"Mech",   email:"bala@gmail.com",      availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Dr. G. Chellapandi",   subject:"Structural Analysis",   dept:"Civil",  email:"chella@gmail.com",    availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:true  },
    { name:"Prof. H. Saraswathi",  subject:"Surveying",             dept:"Civil",  email:"sara@gmail.com",      availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Dr. J. Krishnamurthy", subject:"Geotechnical Engg",     dept:"Civil",  email:"krishna@gmail.com",   availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Ms. L. Nandhini",      subject:"Environmental Engg",    dept:"Civil",  email:"nandhini@gmail.com",  availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:true  },
    { name:"Dr. P. Sivakumar",     subject:"Engineering Physics",   dept:"Common", email:"siva@gmail.com",      availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:true  },
    { name:"Prof. Q. Meenakshi",   subject:"Engineering Chemistry", dept:"Common", email:"meena@gmail.com",     availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:false },
    { name:"Mr. E. Ramasamy",      subject:"English",               dept:"Common", email:"rama@gmail.com",      availability:["Monday","Tuesday","Wednesday","Thursday","Friday"], max_hrs_day:5, prefer_morning:true  },
  ];

  const now = new Date().toISOString();
  const staff = staffRows.map(s => ({ id: uuid(), created_at: now, ...s }));

  const classRows = [
    { name:"CSE",  year:1, section:"A", dept:"Computer Science & Engineering", capacity:60 },
    { name:"DS",  year:1, section:"A", dept:"Computer Science & Engineering", capacity:60 },
    { name:"IT",  year:1, section:"A", dept:"Information Technology", capacity:55 },
    { name:"EEE",  year:1, section:"A", dept:"Electrical Engineering", capacity:55 },
    { name:"ECE", year:1, section:"A", dept:"Electronics & Communication Engineering", capacity:60 },
    { name:"MECH", year:1, section:"A", dept:"Mechanical Engineering", capacity:60 },
    { name:"CIVIL",year:1, section:"A", dept:"Civil Engineering", capacity:55 },
    { name:"C&S",year:1, section:"A", dept:"Civil Engineering", capacity:55 },
  ];
  const classes = classRows.map(c => ({ id: uuid(), created_at: now, ...c }));

  const T  = Object.fromEntries(staff.map(t => [t.name, t.id]));
  const CL = Object.fromEntries(classes.map(c => [c.name, c.id]));

  const subjectRows = [
    // CSE
    { class_id:CL["CSE"], teacher_id:T["Dr. S.Palanivel"],       name:"Data Structures",       hours_per_week:5, is_lab:false },
    { class_id:CL["CSE"], teacher_id:T["Dr. R.Priya"],           name:"Computer Networks",     hours_per_week:4, is_lab:false },
    { class_id:CL["CSE"], teacher_id:T["Dr. N.J.Nalini"],        name:"Operating Systems",     hours_per_week:4, is_lab:false },
    { class_id:CL["CSE"], teacher_id:T["Dr. S.Mohan"],           name:"Database Management",   hours_per_week:4, is_lab:false },
    { class_id:CL["CSE"], teacher_id:T["Dr. P. Sivakumar"],      name:"Engineering Physics",   hours_per_week:4, is_lab:false },
    { class_id:CL["CSE"], teacher_id:T["Mr. E. Ramasamy"],       name:"English",               hours_per_week:3, is_lab:false },
    { class_id:CL["CSE"], teacher_id:T["Dr. S.Palanivel"],        name:"DS Lab",                hours_per_week:4, is_lab:true  },
    { class_id:CL["CSE"], teacher_id:T["Dr. P. Sivakumar"],      name:"Physics Lab",           hours_per_week:4, is_lab:true  },
    // DS
    { class_id:CL["DS"], teacher_id:T["Dr. S.Palanivel"],       name:"Data Structures",       hours_per_week:5, is_lab:false },
    { class_id:CL["DS"], teacher_id:T["Dr. R.Priya"],           name:"Computer Networks",     hours_per_week:4, is_lab:false },
    { class_id:CL["DS"], teacher_id:T["Dr. N.J.Nalini"],        name:"Operating Systems",     hours_per_week:4, is_lab:false },
    { class_id:CL["DS"], teacher_id:T["Dr. S.Mohan"],           name:"Database Management",   hours_per_week:4, is_lab:false },
    { class_id:CL["DS"], teacher_id:T["Prof. Q. Meenakshi"],    name:"Engineering Chemistry", hours_per_week:4, is_lab:false },
    { class_id:CL["DS"], teacher_id:T["Mr. E. Ramasamy"],       name:"English",               hours_per_week:3, is_lab:false },
    { class_id:CL["DS"], teacher_id:T["Dr. S.Mohan"],          name:"DBMS Lab",              hours_per_week:4, is_lab:true  },
    { class_id:CL["DS"], teacher_id:T["Prof. Q. Meenakshi"],   name:"Chemistry Lab",         hours_per_week:4, is_lab:true  },
    // IT
    { class_id:CL["IT"], teacher_id:T["Dr. A. Rajendran"],     name:"Engg Mathematics",      hours_per_week:5, is_lab:false },
    { class_id:CL["IT"], teacher_id:T["Prof. K. Prabhakaran"], name:"Manufacturing Tech",    hours_per_week:4, is_lab:false },
    { class_id:CL["IT"], teacher_id:T["Dr. V. Sundaram"],      name:"Thermodynamics",        hours_per_week:4, is_lab:false },
    { class_id:CL["IT"], teacher_id:T["Ms. R. Gayathri"],      name:"Engineering Drawing",   hours_per_week:4, is_lab:false },
    { class_id:CL["IT"], teacher_id:T["Dr. P. Sivakumar"],     name:"Engineering Physics",   hours_per_week:4, is_lab:false },
    { class_id:CL["IT"], teacher_id:T["Mr. E. Ramasamy"],      name:"English",               hours_per_week:3, is_lab:false },
    { class_id:CL["IT"], teacher_id:T["Prof. K. Prabhakaran"], name:"Manufacturing Lab",     hours_per_week:4, is_lab:true  },
    { class_id:CL["IT"], teacher_id:T["Dr. P. Sivakumar"],     name:"Physics Lab",           hours_per_week:4, is_lab:true  },
    // EEE
    { class_id:CL["EEE"], teacher_id:T["Dr. A. Rajendran"],     name:"Engg Mathematics",      hours_per_week:5, is_lab:false },
    { class_id:CL["EEE"], teacher_id:T["Prof. K. Prabhakaran"], name:"Manufacturing Tech",    hours_per_week:4, is_lab:false },
    { class_id:CL["EEE"], teacher_id:T["Dr. V. Sundaram"],      name:"Thermodynamics",        hours_per_week:4, is_lab:false },
    { class_id:CL["EEE"], teacher_id:T["Ms. R. Gayathri"],      name:"Engineering Drawing",   hours_per_week:4, is_lab:false },
    { class_id:CL["EEE"], teacher_id:T["Prof. Q. Meenakshi"],   name:"Engineering Chemistry", hours_per_week:4, is_lab:false },
    { class_id:CL["EEE"], teacher_id:T["Mr. E. Ramasamy"],      name:"English",               hours_per_week:3, is_lab:false },
    { class_id:CL["EEE"], teacher_id:T["Dr. V. Sundaram"],      name:"Thermo Lab",            hours_per_week:4, is_lab:true  },
    { class_id:CL["EEE"], teacher_id:T["Prof. Q. Meenakshi"],   name:"Chemistry Lab",         hours_per_week:4, is_lab:true  },
    // ECE
    { class_id:CL["ECE"], teacher_id:T["Dr. B. Murugan"],       name:"Fluid Mechanics",       hours_per_week:5, is_lab:false },
    { class_id:CL["ECE"], teacher_id:T["Prof. C. Anand"],       name:"Strength of Materials", hours_per_week:4, is_lab:false },
    { class_id:CL["ECE"], teacher_id:T["Dr. N. Vijayalakshmi"], name:"Machine Design",        hours_per_week:4, is_lab:false },
    { class_id:CL["ECE"], teacher_id:T["Dr. A. Rajendran"],     name:"Engg Mathematics",      hours_per_week:4, is_lab:false },
    { class_id:CL["ECE"], teacher_id:T["Dr. P. Sivakumar"],     name:"Engineering Physics",   hours_per_week:4, is_lab:false },
    { class_id:CL["ECE"], teacher_id:T["Mr. E. Ramasamy"],      name:"English",               hours_per_week:3, is_lab:false },
    { class_id:CL["ECE"], teacher_id:T["Dr. B. Murugan"],       name:"Fluid Mechanics Lab",   hours_per_week:4, is_lab:true  },
    { class_id:CL["ECE"], teacher_id:T["Mr. T. Balasubramani"], name:"Metrology Lab",         hours_per_week:4, is_lab:true  },
    // MECH
    { class_id:CL["MECH"],teacher_id:T["Dr. B. Murugan"],       name:"Fluid Mechanics",       hours_per_week:5, is_lab:false },
    { class_id:CL["MECH"],teacher_id:T["Prof. C. Anand"],       name:"Strength of Materials", hours_per_week:4, is_lab:false },
    { class_id:CL["MECH"],teacher_id:T["Dr. N. Vijayalakshmi"], name:"Machine Design",        hours_per_week:4, is_lab:false },
    { class_id:CL["MECH"],teacher_id:T["Dr. A. Rajendran"],     name:"Engg Mathematics",      hours_per_week:4, is_lab:false },
    { class_id:CL["MECH"],teacher_id:T["Prof. Q. Meenakshi"],   name:"Engineering Chemistry", hours_per_week:4, is_lab:false },
    { class_id:CL["MECH"],teacher_id:T["Mr. E. Ramasamy"],      name:"English",               hours_per_week:3, is_lab:false },
    { class_id:CL["MECH"],teacher_id:T["Prof. C. Anand"],       name:"SOM Lab",               hours_per_week:4, is_lab:true  },
    { class_id:CL["MECH"],teacher_id:T["Prof. Q. Meenakshi"],   name:"Chemistry Lab",         hours_per_week:4, is_lab:true  },
    // CIVIL
    { class_id:CL["CIVIL"],teacher_id:T["Dr. G. Chellapandi"],  name:"Structural Analysis",   hours_per_week:5, is_lab:false },
    { class_id:CL["CIVIL"],teacher_id:T["Prof. H. Saraswathi"], name:"Surveying",             hours_per_week:4, is_lab:false },
    { class_id:CL["CIVIL"],teacher_id:T["Dr. J. Krishnamurthy"],name:"Geotechnical Engg",     hours_per_week:4, is_lab:false },
    { class_id:CL["CIVIL"],teacher_id:T["Dr. A. Rajendran"],    name:"Engg Mathematics",      hours_per_week:4, is_lab:false },
    { class_id:CL["CIVIL"],teacher_id:T["Dr. P. Sivakumar"],    name:"Engineering Physics",   hours_per_week:4, is_lab:false },
    { class_id:CL["CIVIL"],teacher_id:T["Mr. E. Ramasamy"],     name:"English",               hours_per_week:3, is_lab:false },
    { class_id:CL["CIVIL"],teacher_id:T["Prof. H. Saraswathi"], name:"Survey Lab",            hours_per_week:4, is_lab:true  },
    { class_id:CL["CIVIL"],teacher_id:T["Dr. P. Sivakumar"],    name:"Physics Lab",           hours_per_week:4, is_lab:true  },
    // C&S
    { class_id:CL["C&S"],teacher_id:T["Dr. G. Chellapandi"],  name:"Structural Analysis",   hours_per_week:5, is_lab:false },
    { class_id:CL["C&S"],teacher_id:T["Prof. H. Saraswathi"], name:"Surveying",             hours_per_week:4, is_lab:false },
    { class_id:CL["C&S"],teacher_id:T["Dr. J. Krishnamurthy"],name:"Geotechnical Engg",     hours_per_week:4, is_lab:false },
    { class_id:CL["C&S"],teacher_id:T["Ms. L. Nandhini"],     name:"Environmental Engg",    hours_per_week:4, is_lab:false },
    { class_id:CL["C&S"],teacher_id:T["Prof. Q. Meenakshi"],  name:"Engineering Chemistry", hours_per_week:4, is_lab:false },
    { class_id:CL["C&S"],teacher_id:T["Mr. E. Ramasamy"],     name:"English",               hours_per_week:3, is_lab:false },
    { class_id:CL["C&S"],teacher_id:T["Dr. J. Krishnamurthy"],name:"Geotech Lab",           hours_per_week:4, is_lab:true  },
    { class_id:CL["C&S"],teacher_id:T["Prof. Q. Meenakshi"],  name:"Chemistry Lab",         hours_per_week:4, is_lab:true  },
  ];
  const subjects = subjectRows.map(s => ({ id: uuid(), created_at: now, ...s }));

  const roomRows = [
    // 8 Dedicated Class Lecture Halls
    { name:"LH-101 (CSE)",                  capacity:65, is_lab:false },
    { name:"LH-102 (DS)",                  capacity:65, is_lab:false },
    { name:"LH-201 (IT)",                  capacity:65, is_lab:false },
    { name:"LH-202 (EEE)",                  capacity:65, is_lab:false },
    { name:"LH-301 (ECE)",                 capacity:65, is_lab:false },
    { name:"LH-302 (MECH)",                 capacity:65, is_lab:false },
    { name:"LH-401 (CIVIL)",                capacity:65, is_lab:false },
    { name:"LH-402 (C&S)",                capacity:65, is_lab:false },
    // Tutorial & Smart Rooms
    { name:"Room 101 (Smart Seminar)",        capacity:65, is_lab:false },
    { name:"Room 102 (Tutorial Room 1)",      capacity:65, is_lab:false },
    { name:"Room 201 (Tutorial Room 2)",      capacity:65, is_lab:false },
    { name:"Room 202 (AV Seminar Hall)",      capacity:65, is_lab:false },
    // Specialized Lab Rooms (capacities 35 for 30-student batches)
    { name:"CS Lab 1 (Programming & DS)",     capacity:35, is_lab:true  },
    { name:"CS Lab 2 (Database & Systems)",   capacity:35, is_lab:true  },
    { name:"Physics Lab 1 (Optics & Modern)", capacity:35, is_lab:true  },
    { name:"Physics Lab 2 (General Physics)", capacity:35, is_lab:true  },
    { name:"Chemistry Lab 1 (Analytical)",    capacity:35, is_lab:true  },
    { name:"Chemistry Lab 2 (Polymer & Chem)",capacity:35, is_lab:true  },
    { name:"Mechanical Workshop Lab",         capacity:35, is_lab:true  },
    { name:"SOM & Fluid Mechanics Lab",       capacity:35, is_lab:true  },
    { name:"Civil Survey & Geotech Lab",      capacity:35, is_lab:true  },
    { name:"CAD & Simulation Lab",            capacity:35, is_lab:true  },
  ];
  const rooms = roomRows.map(r => ({ id: uuid(), created_at: now, ...r }));

  // Pre-generate a complete timetable with theory + batch lab
  let timetables = [];
  try {
    const mappedS = staff.map(r => ({
      id: r.id, name: r.name, subject: r.subject, dept: r.dept,
      availability: r.availability, maxHrsDay: r.max_hrs_day, preferMorning: r.prefer_morning
    }));
    const mappedC = classes.map(r => ({
      id: r.id, name: r.name, year: r.year, section: r.section, dept: r.dept, capacity: r.capacity
    }));
    const mappedSub = subjects.map(r => ({
      id: r.id, classId: r.class_id, teacherId: r.teacher_id, name: r.name,
      hoursPerWeek: r.hours_per_week, isLab: r.is_lab
    }));
    const mappedR = rooms.map(r => ({
      id: r.id, name: r.name, capacity: r.capacity, isLab: r.is_lab
    }));

    const gen = runIntegratedEngine({
      teachers: mappedS,
      classes: mappedC,
      subjects: mappedSub,
      rooms: mappedR,
      days: DEFAULT_DAYS,
      slots: DEFAULT_SLOTS,
      batchLabEnabled: true,
    });

    timetables.push({
      id: uuid(),
      timetable_data: gen.timetable,
      teacher_view: gen.teacherView,
      utilization: gen.utilization,
      violations: gen.violations || [],
      conflicts: gen.conflicts || 0,
      algorithm: "integrated-batch",
      created_at: now,
      generated_at: now,
    });
  } catch (e) {
    console.warn("Could not pre-generate timetable for DEMO:", e);
  }

  return { staff, classes, subjects, rooms, timetables };
}

let cachedDemo = null;
function getDemo() {
  if (!cachedDemo) {
    cachedDemo = buildInitialDemoData();
  }
  return cachedDemo;
}

const memoryStore = {};

const getStorage = () => {
  try {
    if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
    if (typeof localStorage !== "undefined") return localStorage;
  } catch {}
  return null;
};

// Clean up any oversized legacy stored timetables on startup to reclaim storage quota
try {
  const st = getStorage();
  if (st) {
    const raw = st.getItem("AU(FEAT)_timetables");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 2) {
        st.setItem("AU(FEAT)_timetables", JSON.stringify(parsed.slice(-2)));
      }
    }
  }
} catch (purgeErr) {
  try {
    getStorage()?.removeItem("AU(FEAT)_timetables");
  } catch {}
}

function safeSetItem(key, jsonString) {
  const st = getStorage();
  if (!st) return false;
  try {
    st.setItem(key, jsonString);
    return true;
  } catch (e) {
    console.warn(`[Storage] Quota or access error for ${key}:`, e.message);
    if (key === "AU(FEAT)_timetables") {
      try {
        const parsed = JSON.parse(jsonString);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Keep only the single most recent timetable if quota is tight
          const single = JSON.stringify([parsed[parsed.length - 1]]);
          st.setItem(key, single);
          return true;
        }
      } catch {}
      try {
        st.removeItem("AU(FEAT)_timetables");
      } catch {}
    }
    return false;
  }
}

function getTable(name) {
  const key = `AU(FEAT)_${name}`;
  if (memoryStore[name] && Array.isArray(memoryStore[name]) && memoryStore[name].length > 0) {
    return memoryStore[name];
  }

  let stored = null;
  const st = getStorage();
  if (st) {
    try {
      stored = st.getItem(key);
    } catch (readErr) {
      console.warn(`[Storage] Failed to read ${key}:`, readErr);
    }
  }

  if (stored !== null) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        memoryStore[name] = parsed;
        return parsed;
      }
    } catch {}
  }

  const demo = getDemo()[name] || [];
  memoryStore[name] = demo;
  safeSetItem(key, JSON.stringify(demo));
  return demo;
}

function setTable(name, data) {
  // Cap timetables history to at most the latest 2 runs to never exceed browser localStorage quota
  let toSave = data;
  if (name === "timetables" && Array.isArray(data)) {
    toSave = data.slice(-2);
  }
  memoryStore[name] = toSave;
  safeSetItem(`AU(FEAT)_${name}`, JSON.stringify(toSave));
}

class SupaQuery {
  constructor(table) {
    this._table = table; this._op = 'select'; this._payload = null;
    this._conds = []; this._order = null; this._isSingle = false;
  }
  select()       { return this; }
  order(col, opts = {}) { this._order = { col, asc: opts.ascending !== false }; return this; }
  eq(col, val)   { this._conds.push({ type: 'eq',  col, val }); return this; }
  neq(col, val)  { this._conds.push({ type: 'neq', col, val }); return this; }
  single()       { this._isSingle = true; return this; }
  insert(p)      { this._op = 'insert'; this._payload = p; return this; }
  update(p)      { this._op = 'update'; this._payload = p; return this; }
  delete()       { this._op = 'delete'; return this; }

  _matches(row) {
    return this._conds.every(c =>
      c.type === 'eq'  ? row[c.col] === c.val :
      c.type === 'neq' ? row[c.col] !== c.val : true
    );
  }

  async _run() {
    try {
      const rows = getTable(this._table);
      if (this._op === 'select') {
        let data = rows.filter(r => this._matches(r));
        if (this._order) {
          const { col, asc } = this._order;
          data = [...data].sort((a, b) => {
            const av = a[col] ?? '', bv = b[col] ?? '';
            return asc ? (av < bv ? -1 : av > bv ? 1 : 0) : (bv < av ? -1 : bv > av ? 1 : 0);
          });
        }
        if (this._isSingle) return { data: data[0] ?? null, error: null };
        return { data, error: null };
      }
      if (this._op === 'insert') {
        const now = new Date().toISOString();
        const items = (Array.isArray(this._payload) ? this._payload : [this._payload])
          .map(item => ({ id: uuid(), created_at: now, ...item }));
        // When inserting into timetables, keep only the latest 2 to prevent quota overflow
        const merged = this._table === 'timetables'
          ? [...rows, ...items].slice(-2)
          : [...rows, ...items];
        setTable(this._table, merged);
        if (this._isSingle) return { data: items[0], error: null };
        return { data: items, error: null };
      }
      if (this._op === 'update') {
        const updated = rows.map(r => this._matches(r) ? { ...r, ...this._payload } : r);
        setTable(this._table, updated);
        const changed = updated.filter(r => this._matches(r));
        if (this._isSingle) return { data: changed[0] ?? null, error: null };
        return { data: changed, error: null };
      }
      if (this._op === 'delete') {
        setTable(this._table, rows.filter(r => !this._matches(r)));
        return { data: null, error: null };
      }
      return { data: null, error: { message: 'Unknown op' } };
    } catch (e) {
      return { data: null, error: { message: e.message } };
    }
  }
  then(resolve, reject) { return this._run().then(resolve, reject); }
}

const SESSION_KEY = 'rvs_auth_session';
const localAuth = {
  getSession: async () => {
    const st = getStorage();
    const stored = st ? st.getItem(SESSION_KEY) : null;
    return { data: { session: stored ? JSON.parse(stored) : { user: { email: 'admin@aufeat.edu', id: 'local-user' } } }, error: null };
  },
  onAuthStateChange: (callback) => {
    void callback;
    return { data: { subscription: { unsubscribe: () => {} } } };
  },
  signInWithPassword: async ({ email, password }) => {
    if (!password || password.length < 6)
      return { data: null, error: { message: 'Password must be at least 6 characters' } };
    const session = { user: { email, id: 'local-user' } };
    const st = getStorage();
    if (st) st.setItem(SESSION_KEY, JSON.stringify(session));
    return { data: { session }, error: null };
  },
  signUp: async ({ email, password }) => {
    if (!password || password.length < 6)
      return { data: null, error: { message: 'Password must be at least 6 characters' } };
    const session = { user: { email, id: 'local-user' } };
    const st = getStorage();
    if (st) st.setItem(SESSION_KEY, JSON.stringify(session));
    return { data: { session }, error: null };
  },
  signOut: async () => {
    const st = getStorage();
    if (st) st.removeItem(SESSION_KEY);
    return { error: null };
  },
};

export const localClient = {
  from: (table) => new SupaQuery(table),
  auth: localAuth,
};

export function resetLocalDB() {
  const st = getStorage();
  ['staff', 'classes', 'subjects', 'rooms', 'timetables'].forEach(name => {
    delete memoryStore[name];
    if (st) st.removeItem(`AU(FEAT)_${name}`);
  });
}