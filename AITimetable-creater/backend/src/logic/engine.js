/**
 * AI Logic Engines for Timetable Generation
 * Optimized for Annamalai Faculty of Engineering & Technology
 */

export const DEFAULT_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
export const DEFAULT_SLOTS = [
  { id: "sl1", label: "9:00 AM",  start: "09:00", end: "10:00", isLunch: false, isMorning: true  },
  { id: "sl2", label: "10:00 AM", start: "10:00", end: "11:00", isLunch: false, isMorning: true  },
  { id: "sl3", label: "11:00 AM", start: "11:00", end: "12:00", isLunch: false, isMorning: true  },
  { id: "sl4", label: "12:00 PM", start: "12:00", end: "13:00", isLunch: true,  isMorning: false },
  { id: "sl5", label: "1:00 PM",  start: "13:00", end: "14:00", isLunch: false, isMorning: false },
  { id: "sl6", label: "2:00 PM",  start: "14:00", end: "15:00", isLunch: false, isMorning: false },
  { id: "sl7", label: "3:00 PM",  start: "15:00", end: "16:00", isLunch: false, isMorning: false },
  { id: "sl8", label: "4:00 PM",  start: "16:00", end: "17:00", isLunch: false, isMorning: false },
];

/**
 * Advanced CSP Optimizer with Backtracking & Session Clipping
 */
export function runCSP(teachers, classes, subjects, days, slots, rooms, logCb) {
  const usable = slots.filter(s => !s.isLunch);
  const logs = [];
  const emit = (m) => { logs.push(m); logCb?.(m); };

  // 1. Prepare Tasks with "Session Clipping" for Labs
  const tasks = [];
  subjects.forEach(sub => {
    if (sub.isLab) {
      // Lab periods cannot be split: schedule all hours (e.g. 4 hrs) as a single continuous block in one day
      tasks.push({ ...sub, sessionSize: sub.hoursPerWeek || 4, id: sub.id });
    } else {
      let remaining = sub.hoursPerWeek || 3;
      while (remaining > 0) {
        tasks.push({ ...sub, sessionSize: 1, id: sub.id });
        remaining -= 1;
      }
    }
  });

  // 2. Sort tasks by Heuristics
  const teacherLoad = {};
  teachers.forEach(t => { teacherLoad[t.id] = (t.availability?.length || 5); });
  
  tasks.sort((a, b) => {
    // 1st: Session size (larger sessions are harder to place)
    if (a.sessionSize !== b.sessionSize) return b.sessionSize - a.sessionSize;
    // 2nd: Lab status
    if (a.isLab !== b.isLab) return b.isLab ? 1 : -1;
    // 3rd: Teacher constraint (fewer days first)
    return (teacherLoad[a.teacherId] || 5) - (teacherLoad[b.teacherId] || 5);
  });

  emit(`[CSP] Solver starting with ${tasks.length} sessions. Search depth: ${tasks.length}`);

  const tBusy = {}; 
  const cBusy = {}; 
  const rBusy = {}; 
  const tDayCount = {}; 
  const cDaySubject = {};
  const solution = [];
  let iterations = 0;
  const MAX_ITERATIONS = 50000;

  function solve(taskIndex) {
    iterations++;
    if (iterations > MAX_ITERATIONS) return false;
    if (taskIndex >= tasks.length) return true;

    const task = tasks[taskIndex];
    const teacher = teachers.find(t => t.id === task.teacherId);
    const availDays = teacher?.availability?.length ? teacher.availability : days;
    const maxHrsPerDay = teacher?.maxHrsDay || 5;

    // Shuffle days for variety 
    const tryDays = [...availDays].sort(() => Math.random() - 0.5);

    for (const day of tryDays) {
      if (!days.includes(day)) continue;

      // Do not repeat the same theory subject on the same day for this class
      if (!task.isLab && (cDaySubject[`${task.classId}|${day}|${task.name}`] || 0) >= 1) continue;

      // For each day, try to find a starting slot
      for (let i = 0; i <= usable.length - task.sessionSize; i++) {
        const sessionSlots = usable.slice(i, i + task.sessionSize);
        
        // CHECK: Are all slots in this session actually consecutive in time?
        let consecutive = true;
        for (let j = 1; j < sessionSlots.length; j++) {
           const prevIdx = slots.indexOf(sessionSlots[j-1]);
           const currIdx = slots.indexOf(sessionSlots[j]);
           if (currIdx !== prevIdx + 1) { consecutive = false; break; }
        }
        if (!consecutive) continue;

        // Prevent placing back-to-back adjacent to the same subject on the same day
        const prevSlotId = i > 0 ? usable[i - 1].id : null;
        const nextSlotId = (i + task.sessionSize < usable.length) ? usable[i + task.sessionSize].id : null;
        if (!task.isLab) {
          const isAdj = solution.some(s => s.classId === task.classId && s.day === day && s.name === task.name && (s.slotId === prevSlotId || s.slotId === nextSlotId));
          if (isAdj) continue;
        }

        // CHECK: Are all slots free for teacher and class?
        const canPlace = sessionSlots.every(slot => {
          const tk = `${task.teacherId}|${day}|${slot.id}`;
          const ck = `${task.classId}|${day}|${slot.id}`;
          return !tBusy[tk] && !cBusy[ck];
        });
        if (!canPlace) continue;

        // CHECK: Daily hour limit
        if ((tDayCount[`${task.teacherId}|${day}`] || 0) + task.sessionSize > maxHrsPerDay) continue;

        // CHECK: Find a room available for all slots in session (rooms are optional)
        const cls = classes.find(c => c.id === task.classId);
        const hasRooms = (rooms || []).length > 0;
        let room = hasRooms
          ? (rooms || []).find(r =>
              r.isLab === task.isLab &&
              sessionSlots.every(s => !rBusy[`${r.id}|${day}|${s.id}`])
            )
          : null;
        if (!room && !task.isLab) {
          room = { id: `lh_${task.classId}`, name: `${cls?.name || "Dept"} LH`, isLab: false };
        }
        // If rooms are configured but none are available/matching, skip this slot
        if (hasRooms && !room) continue;

        // --- ASSIGN ---
        sessionSlots.forEach((s, idx) => {
          tBusy[`${task.teacherId}|${day}|${s.id}`] = true;
          cBusy[`${task.classId}|${day}|${s.id}`] = true;
          if (room) rBusy[`${room.id}|${day}|${s.id}`] = true;
          solution.push({
            ...task,
            day,
            slotId: s.id,
            roomId: room?.id || null,
            roomName: room?.name || null,
            hourIndex: idx + 1,
            totalHours: task.sessionSize
          });
        });
        tDayCount[`${task.teacherId}|${day}`] = (tDayCount[`${task.teacherId}|${day}`] || 0) + task.sessionSize;
        if (!task.isLab) {
          cDaySubject[`${task.classId}|${day}|${task.name}`] = (cDaySubject[`${task.classId}|${day}|${task.name}`] || 0) + 1;
        }

        if (solve(taskIndex + 1)) return true;

        // --- BACKTRACK ---
        sessionSlots.forEach(s => {
          tBusy[`${task.teacherId}|${day}|${s.id}`] = false;
          cBusy[`${task.classId}|${day}|${s.id}`] = false;
          if (room) rBusy[`${room.id}|${day}|${s.id}`] = false;
          solution.pop();
        });
        tDayCount[`${task.teacherId}|${day}`] -= task.sessionSize;
        if (!task.isLab) {
          cDaySubject[`${task.classId}|${day}|${task.name}`] = (cDaySubject[`${task.classId}|${day}|${task.name}`] || 1) - 1;
        }
      }
    }
    return false;
  }

  const success = solve(0);
  if (!success) emit("[WARN] Complex constraints detected. Some sessions may be missing.");
  
  emit(`[CSP] Finished in ${iterations} iterations.`);
  return buildGrids(solution, teachers, classes, subjects, days, slots);
}

/**
 * Genetic Algorithm (Fallback / Stochastic)
 */
export function runGA(teachers, classes, subjects, days, slots, params, logCb) {
  const { generations = 80, popSize = 40 } = params;
  const usable = slots.filter(s => !s.isLunch);
  const emit = m => logCb?.(m);
  
  // GA logic remains similar but simplified for speed
  let pop = Array.from({ length: popSize }, () => {
    return subjects.flatMap(sub => {
       const t = teachers.find(x => x.id === sub.teacherId);
       const avail = t?.availability || days;
       return Array.from({ length: sub.hoursPerWeek }, () => ({
         ...sub, day: avail[Math.floor(Math.random() * avail.length)],
         slotId: usable[Math.floor(Math.random() * usable.length)].id
       }));
    });
  });

  let best = pop[0];
  let bestScore = Infinity;

  emit(`[GA] Meta-heuristic started...`);

  for (let g = 0; g < generations; g++) {
    const scored = pop.map(genes => {
       let p = 0; const tb = {}, cb = {};
       genes.forEach(gn => {
         const tk = `${gn.teacherId}|${gn.day}|${gn.slotId}`, ck = `${gn.classId}|${gn.day}|${gn.slotId}`;
         if (tb[tk]) p += 100; if (cb[ck]) p += 100;
         tb[tk] = cb[ck] = true;
       });
       return { genes, score: p };
    }).sort((a, b) => a.score - b.score);

    if (scored[0].score < bestScore) {
      bestScore = scored[0].score; best = scored[0].genes;
      emit(`[GA] Gen ${g+1}: Fitness ${bestScore}`);
    }
    if (bestScore === 0) break;

    const next = [scored[0].genes, scored[1].genes];
    while (next.length < popSize) {
      const p = scored[Math.floor(Math.random() * 5)].genes;
      next.push(p.map(bit => Math.random() < 0.1 ? { ...bit, day: days[Math.floor(Math.random() * days.length)], slotId: usable[Math.floor(Math.random() * usable.length)].id } : bit));
    }
    pop = next;
  }

  return buildGrids(best, teachers, classes, subjects, days, slots);
}

export const STRUCTURED_ACTIVITIES = [
  { subject: "Library & Self-Study", teacherName: "Library Faculty", roomName: "Central Library" },
  { subject: "Technical Seminar",    teacherName: "Faculty Coordinator", roomName: "Seminar Hall" },
  { subject: "Mentoring & Remedial", teacherName: "Class Advisor", roomName: "Dept Hall" },
  { subject: "Project & Innovation", teacherName: "Project In-Charge", roomName: "Innovation Lab" },
  { subject: "Skill & Aptitude",     teacherName: "Placement Cell", roomName: "Placement Hall" },
  { subject: "Sports & Fitness",     teacherName: "Physical Director", roomName: "Sports Complex" },
];

function buildGrids(assigned, teachers, classes, subjects, days, slots) {
  const timetable = {};
  classes.forEach(cls => {
    timetable[cls.id] = {};
    days.forEach(day => {
      timetable[cls.id][day] = {};
      slots.forEach(slot => {
        timetable[cls.id][day][slot.id] = slot.isLunch ? { subject: "LUNCH", isLunch: true } : null;
      });
    });
  });

  assigned.forEach(a => {
    const t = teachers.find(x => x.id === a.teacherId);
    if (timetable[a.classId] && timetable[a.classId][a.day]) {
      timetable[a.classId][a.day][a.slotId] = {
        subject: a.name, teacherId: a.teacherId, teacherName: t?.name || "TBA",
        isLab: a.isLab, roomName: a.roomName, isLunch: false,
        hourIndex: a.hourIndex || (a.isLab ? 1 : null),
        totalHours: a.totalHours || (a.isLab ? 4 : 1),
      };
    }
  });

  // Eliminate Free Classes: Auto-fill any remaining unassigned non-lunch slot with structured activities or tutorials
  classes.forEach(cls => {
    const clsSubjects = (subjects || []).filter(s => s.classId === cls.id);
    let subIdx = 0;
    let actCounter = 0;
    days.forEach(day => {
      slots.forEach(slot => {
        if (!slot.isLunch && timetable[cls.id][day][slot.id] === null) {
          if (clsSubjects.length > 0 && actCounter % 2 === 0) {
            const sub = clsSubjects[subIdx % clsSubjects.length];
            const t = teachers.find(x => x.id === sub.teacherId);
            timetable[cls.id][day][slot.id] = {
              subject: `${sub.name} (Tutorial / Practice)`,
              teacherId: sub.teacherId,
              teacherName: t?.name || "Faculty Mentor",
              isLab: false,
              roomName: "Dept Lecture Hall",
              isLunch: false,
              isTutorial: true,
            };
            subIdx++;
          } else {
            const act = STRUCTURED_ACTIVITIES[actCounter % STRUCTURED_ACTIVITIES.length];
            timetable[cls.id][day][slot.id] = {
              subject: act.subject,
              teacherId: null,
              teacherName: act.teacherName,
              isLab: false,
              roomName: act.roomName,
              isLunch: false,
              isActivity: true,
            };
          }
          actCounter++;
        }
      });
    });
  });

  const teacherView = {};
  teachers.forEach(t => {
    teacherView[t.id] = {};
    days.forEach(day => {
      teacherView[t.id][day] = {};
      slots.forEach(slot => { teacherView[t.id][day][slot.id] = null; });
    });
  });

  assigned.forEach(a => {
    if (teacherView[a.teacherId]) {
      const cls = classes.find(c => c.id === a.classId);
      teacherView[a.teacherId][a.day][a.slotId] = {
        className: cls?.name || "?",
        subject: a.name,
        isLab: a.isLab,
        roomName: a.roomName || null,
        hourIndex: a.hourIndex || (a.isLab ? 1 : null),
        totalHours: a.totalHours || (a.isLab ? 4 : 1),
      };
    }
  });

  const utilization = {};
  teachers.forEach(t => {
    const count = assigned.filter(a => a.teacherId === t.id).length;
    utilization[t.id] = Math.round((count / (5 * 5)) * 100);
  });

  const conflicts = []; // Placeholder for real conflict detection if needed
  return { timetable, teacherView, utilization, violations: conflicts, conflicts: 0 };
}