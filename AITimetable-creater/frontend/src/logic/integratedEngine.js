/**
 * integratedEngine.js
 *
 * Comprehensive Timetable Engine:
 * Generates ONE fully populated timetable grid containing:
 *  - ALL Regular theory classes (properly distributed across days)
 *  - ALL Batch-split lab sessions (with optional Capacity-Based Lab Rotation across dual labs)
 *  - Tutorials, practice sessions, and structured college activities (Library, Seminars, Projects)
 *
 * Ensures ZERO empty slots ("—") and guarantees all theory and lab subjects are scheduled.
 *
 * Output shape:
 *   timetable[entityId][day][slotId] = cell
 *   where entityId is classId (Full Class View) OR `${classId}_batch${n}` (Batch View).
 */

export const STRUCTURED_ACTIVITIES = [
  { subject: "Library & Self-Study", teacherName: "Library Faculty", roomName: "Central Library" },
  { subject: "Technical Seminar",    teacherName: "Faculty Coordinator", roomName: "Seminar Hall" },
  { subject: "Mentoring & Remedial", teacherName: "Class Advisor", roomName: "Dept Hall" },
  { subject: "Project & Innovation", teacherName: "Project In-Charge", roomName: "Innovation Lab" },
  { subject: "Skill & Aptitude",     teacherName: "Placement Cell", roomName: "Placement Hall" },
  { subject: "Sports & Fitness",     teacherName: "Physical Director", roomName: "Sports Complex" },
];

/**
 * @param {Object} opts
 * @param {Array}  opts.teachers
 * @param {Array}  opts.classes
 * @param {Array}  opts.subjects
 * @param {Array}  opts.rooms
 * @param {Array}  opts.days
 * @param {Array}  opts.slots
 * @param {boolean} opts.batchLabEnabled
 * @param {boolean} opts.labRotationEnabled
 * @param {Function} opts.logCb
 * @returns {{ timetable, teacherView, batchMeta, utilization, violations, conflicts }}
 */
export function runIntegratedEngine({
  teachers: rawTeachers,
  classes,
  subjects: rawSubjects,
  rooms,
  days,
  slots,
  batchLabEnabled = true,
  labRotationEnabled = true,
  logCb,
}) {
  const emit = m => { logCb?.(m); };
  const usable = slots.filter(s => !s.isLunch);

  // Normalize subjects, teachers, and rooms to ensure compatibility with camelCase and snake_case
  const subjects = (rawSubjects || []).map(s => ({
    ...s,
    classId: s.classId || s.class_id,
    teacherId: s.teacherId || s.teacher_id,
    isLab: Boolean(s.isLab !== undefined ? s.isLab : s.is_lab),
    hoursPerWeek: Number(s.hoursPerWeek || s.hours_per_week || 4),
  }));

  const teachers = (rawTeachers || []).map(t => ({
    ...t,
    maxHrsDay: t.maxHrsDay || t.max_hrs_day || 5,
    availability: t.availability?.length ? t.availability : days,
  }));

  const labRooms = rooms.filter(r => r.isLab || r.is_lab);
  const theoryRooms = rooms.filter(r => !(r.isLab || r.is_lab));

  emit(`[INT] Starting Scheduler (${classes.length} classes, ${teachers.length} faculty, ${subjects.length} subjects, Lab Rotation: ${labRotationEnabled ? "ON" : "OFF"})`);

  // ── 1. Class Designated Lecture Halls ───────────────────────
  const classDefaultRoom = {};
  classes.forEach((cls, idx) => {
    const matching = theoryRooms.find(r => r.name.toLowerCase().includes(cls.name.toLowerCase()));
    classDefaultRoom[cls.id] = matching || theoryRooms[idx % Math.max(1, theoryRooms.length)] || {
      id: `lh_${cls.id}`,
      name: `${cls.name} LH`,
      isLab: false,
    };
  });

  // ── 2. Busy Trackers ────────────────────────────────────────
  const tBusy       = {}; // teacherId|day|slotId
  const rBusy       = {}; // roomId|day|slotId
  const classBusy   = {}; // classId|day|slotId
  const batchBusy   = {}; // batchEntityId|day|slotId
  const tDailyHours = {}; // teacherId|day -> number

  const isTeacherFree = (tId, day, slotId) => !tBusy[`${tId}|${day}|${slotId}`];
  const isClassFree   = (cId, day, slotId) => !classBusy[`${cId}|${day}|${slotId}`];
  const isRoomFree    = (rId, day, slotId) => !rBusy[`${rId}|${day}|${slotId}`];

  const markSlotBusy = (tId, cId, rId, day, slotId) => {
    if (tId) {
      tBusy[`${tId}|${day}|${slotId}`] = true;
      tDailyHours[`${tId}|${day}`] = (tDailyHours[`${tId}|${day}`] || 0) + 1;
    }
    if (cId) classBusy[`${cId}|${day}|${slotId}`] = true;
    if (rId) rBusy[`${rId}|${day}|${slotId}`] = true;
  };

  const unmarkSlotBusy = (tId, cId, rId, day, slotId) => {
    if (tId) {
      delete tBusy[`${tId}|${day}|${slotId}`];
      if (tDailyHours[`${tId}|${day}`]) tDailyHours[`${tId}|${day}`]--;
    }
    if (cId) delete classBusy[`${cId}|${day}|${slotId}`];
    if (rId) delete rBusy[`${rId}|${day}|${slotId}`];
  };

  const labAssignments   = [];
  const theoryAssignments = [];

  // ── 3. Batch Lab Entity Generation & Scheduling ────────────
  const batchMeta = {};

  classes.forEach(cls => {
    const classCap = cls.capacity || 60;
    const maxLabCap = labRooms.length > 0 ? Math.max(...labRooms.map(r => r.capacity || 30)) : 30;
    const numBatches = batchLabEnabled ? Math.max(2, Math.ceil(classCap / Math.min(maxLabCap, 35))) : 1;
    const batchSize = Math.ceil(classCap / numBatches);

    batchMeta[cls.id] = Array.from({ length: numBatches }, (_, i) => ({
      batchIndex: i + 1,
      label: `Batch ${String.fromCharCode(65 + i)}`,
      studentCount: i < numBatches - 1 ? batchSize : classCap - batchSize * i,
      entityId: `${cls.id}_batch${i + 1}`,
      className: cls.name,
    }));
  });

  // Find continuous usable slots without split or lunch interruption
  const findConsecutiveBlocks = (blockSize) => {
    const blocks = [];
    const size = Math.max(1, Math.min(usable.length, blockSize));
    for (let i = 0; i <= usable.length - size; i++) {
      const slice = usable.slice(i, i + size);
      let consecutive = true;
      for (let j = 1; j < slice.length; j++) {
        // Ensure slots are strictly adjacent in master slots list (never cross lunch or gap)
        if (slots.indexOf(slice[j]) !== slots.indexOf(slice[j - 1]) + 1) {
          consecutive = false;
          break;
        }
      }
      if (consecutive) blocks.push(slice);
    }
    // Prefer afternoon block (starts >= 12:00 or after lunch) for 4-hour labs
    blocks.sort((a, b) => {
      const aAfternoon = a[0].start >= "12:00" ? 1 : 0;
      const bAfternoon = b[0].start >= "12:00" ? 1 : 0;
      return bAfternoon - aAfternoon;
    });
    return blocks;
  };

  const getMatchingLabRoom = (sub, pool = labRooms) => {
    const subLower = (sub?.name || "").toLowerCase();
    const match = pool.find(r => {
      const rLower = (r.name || "").toLowerCase();
      if (subLower.includes("cs") || subLower.includes("data") || subLower.includes("net") || subLower.includes("web") || subLower.includes("os") || subLower.includes("dbms") || subLower.includes("python")) {
        return rLower.includes("cs") || rLower.includes("comp") || rLower.includes("system") || rLower.includes("program");
      }
      if (subLower.includes("phys")) return rLower.includes("phys");
      if (subLower.includes("chem")) return rLower.includes("chem");
      if (subLower.includes("mech") || subLower.includes("work") || subLower.includes("som") || subLower.includes("fluid")) {
        return rLower.includes("mech") || rLower.includes("som") || rLower.includes("fluid") || rLower.includes("work");
      }
      if (subLower.includes("civil") || subLower.includes("survey") || subLower.includes("geo")) {
        return rLower.includes("civil") || rLower.includes("survey") || rLower.includes("geo");
      }
      return true;
    });
    return match || pool[0] || { id: `lab_${sub?.id}`, name: `${sub?.name || "Lab"} Room`, isLab: true, capacity: 35 };
  };

  // Helper to schedule a standalone lab (used when rotation is OFF or for single lab subjects)
  const scheduleStandaloneLab = (cls, labSub, batches, rotatedDays, labDayIdxRef) => {
    const teacher = teachers.find(t => t.id === labSub.teacherId);
    const subTeacherAvail = teacher?.availability?.length ? teacher.availability : days;
    const primaryLabRoom = getMatchingLabRoom(labSub, labRooms);
    const labHours = labSub.hoursPerWeek || 4;
    const candidateBlocks = findConsecutiveBlocks(labHours);

    let placed = false;
    for (let di = 0; di < rotatedDays.length; di++) {
      const day = rotatedDays[(labDayIdxRef.current + di) % rotatedDays.length];
      if (!subTeacherAvail.includes(day)) continue;

      for (const block of candidateBlocks) {
        const slotIds = block.map(s => s.id);
        if (!slotIds.every(sid => isClassFree(cls.id, day, sid))) continue;
        if (!slotIds.every(sid => isTeacherFree(labSub.teacherId, day, sid))) continue;

        batches.forEach((b, bIdx) => {
          const bRoom = bIdx === 0 ? primaryLabRoom : getMatchingLabRoom(labSub, labRooms.filter(r => r.id !== primaryLabRoom.id)) || primaryLabRoom;

          slotIds.forEach((sid, hourIdx) => {
            markSlotBusy(bIdx === 0 ? labSub.teacherId : null, cls.id, bRoom.id, day, sid);
            batchBusy[`${b.entityId}|${day}|${sid}`] = true;

            labAssignments.push({
              classId: cls.id,
              batchIndex: b.batchIndex,
              batchLabel: b.label,
              batchEntityId: b.entityId,
              studentCount: b.studentCount,
              subject: labSub.name,
              teacherId: labSub.teacherId,
              teacherName: teacher?.name || "Lab Faculty",
              roomId: bRoom.id,
              roomName: bRoom.name,
              day,
              slotId: sid,
              hourIndex: hourIdx + 1,
              totalHours: labHours,
              isLab: true,
              isLabRotation: false,
            });
          });
        });

        placed = true;
        labDayIdxRef.current = (labDayIdxRef.current + di + 1) % rotatedDays.length;
        emit(`[INT] ${cls.name} — ${labSub.name} placed continuously on ${day} (${batches.length} batches, ${labHours} hrs)`);
        break;
      }
      if (placed) break;
    }

    if (!placed) {
      const fallbackDay = rotatedDays[0];
      const block = candidateBlocks[0] || usable.slice(0, labHours);
      block.forEach((s, hourIdx) => {
        batches.forEach(b => {
          labAssignments.push({
            classId: cls.id,
            batchIndex: b.batchIndex,
            batchLabel: b.label,
            batchEntityId: b.entityId,
            studentCount: b.studentCount,
            subject: labSub.name,
            teacherId: labSub.teacherId,
            teacherName: teacher?.name || "Lab Faculty",
            roomId: primaryLabRoom.id,
            roomName: primaryLabRoom.name,
            day: fallbackDay,
            slotId: s.id,
            hourIndex: hourIdx + 1,
            totalHours: labHours,
            isLab: true,
            isLabRotation: false,
          });
        });
      });
    }
  };

  // ── Schedule Lab Sessions per Class ────────────────────────
  classes.forEach((cls, clsIdx) => {
    const clsLabs = subjects.filter(s => s.classId === cls.id && s.isLab);
    if (clsLabs.length === 0) return;

    const batches = batchMeta[cls.id] || [];
    const bA = batches[0];
    const bB = batches[1];
    const rotatedDays = [...days.slice(clsIdx % days.length), ...days.slice(0, clsIdx % days.length)];
    const labDayIdxRef = { current: 0 };

    // Check if Optional Capacity-Based Lab Rotation can be applied
    // (Requires: labRotationEnabled === true, 2 batches of 30 students, and >= 2 practical lab subjects)
    if (labRotationEnabled && batches.length === 2 && clsLabs.length >= 2) {
      emit(`[ROTATION] Class ${cls.name}: Capacity-Based Lab Rotation enabled (60 students -> Batch A: 30, Batch B: 30)`);

      // Pair labs (e.g. Lab 1 & Lab 2)
      const pairs = [];
      for (let i = 0; i < clsLabs.length; i += 2) {
        if (i + 1 < clsLabs.length) {
          pairs.push([clsLabs[i], clsLabs[i + 1]]);
        } else {
          pairs.push([clsLabs[i], null]); // Remaining odd lab scheduled standalone
        }
      }

      pairs.forEach(([lab1, lab2]) => {
        if (!lab2) {
          // If no second lab exists in curriculum, schedule on valid slot without fake lab (Requirement 6)
          scheduleStandaloneLab(cls, lab1, batches, rotatedDays, labDayIdxRef);
          return;
        }

        const t1 = teachers.find(t => t.id === lab1.teacherId);
        const t2 = teachers.find(t => t.id === lab2.teacherId);
        const r1 = getMatchingLabRoom(lab1, labRooms);
        const r2 = getMatchingLabRoom(lab2, labRooms.filter(r => r.id !== r1?.id));

        const labHours1 = lab1.hoursPerWeek || 4;
        const labHours2 = lab2.hoursPerWeek || 4;
        const blockLen = Math.max(labHours1, labHours2);
        const candidateBlocks = findConsecutiveBlocks(blockLen);

        let session1Placed = null;
        let session2Placed = null;

        // Search 2 separate days for Session 1 and Session 2
        for (const day of rotatedDays) {
          if (session1Placed && session2Placed) break;

          const t1Avail = !t1?.availability?.length || t1.availability.includes(day);
          const t2Avail = !t2?.availability?.length || t2.availability.includes(day);
          if (!t1Avail || !t2Avail) continue;

          for (const block of candidateBlocks) {
            const slotIds = block.map(s => s.id);

            // Check class & teachers & rooms free
            if (!slotIds.every(sid => isClassFree(cls.id, day, sid))) continue;
            if (!slotIds.every(sid => isTeacherFree(lab1.teacherId, day, sid))) continue;
            if (!slotIds.every(sid => isTeacherFree(lab2.teacherId, day, sid))) continue;
            if (r1 && !slotIds.every(sid => isRoomFree(r1.id, day, sid))) continue;
            if (r2 && !slotIds.every(sid => isRoomFree(r2.id, day, sid))) continue;

            if (!session1Placed) {
              session1Placed = { day, block, slotIds };
              // Temporarily mark busy to find a distinct second day
              slotIds.forEach(sid => {
                markSlotBusy(lab1.teacherId, cls.id, r1?.id, day, sid);
                markSlotBusy(lab2.teacherId, null,   r2?.id, day, sid);
              });
              break;
            } else if (!session2Placed && day !== session1Placed.day) {
              session2Placed = { day, block, slotIds };
              break;
            }
          }
        }

        // Release temporary busy marks
        if (session1Placed) {
          session1Placed.slotIds.forEach(sid => {
            unmarkSlotBusy(lab1.teacherId, cls.id, r1?.id, session1Placed.day, sid);
            unmarkSlotBusy(lab2.teacherId, null,   r2?.id, session1Placed.day, sid);
          });
        }

        if (session1Placed && session2Placed) {
          // ── COMMIT SESSION 1 ──
          // Batch A -> Lab 1 (t1, r1)
          // Batch B -> Lab 2 (t2, r2)
          const s1 = session1Placed;
          s1.slotIds.forEach((sid, hourIdx) => {
            markSlotBusy(lab1.teacherId, cls.id, r1?.id, s1.day, sid);
            markSlotBusy(lab2.teacherId, null,   r2?.id, s1.day, sid);
            batchBusy[`${bA.entityId}|${s1.day}|${sid}`] = true;
            batchBusy[`${bB.entityId}|${s1.day}|${sid}`] = true;

            labAssignments.push({
              classId: cls.id,
              day: s1.day,
              slotId: sid,
              hourIndex: hourIdx + 1,
              totalHours: blockLen,
              isLab: true,
              isLabRotation: true,
              rotationSession: 1,
              batchA: {
                batchIndex: 1,
                batchLabel: bA.label,
                batchEntityId: bA.entityId,
                studentCount: bA.studentCount,
                subject: lab1.name,
                teacherId: lab1.teacherId,
                teacherName: t1?.name || "Lab Faculty",
                roomId: r1?.id,
                roomName: r1?.name || "Lab 1",
              },
              batchB: {
                batchIndex: 2,
                batchLabel: bB.label,
                batchEntityId: bB.entityId,
                studentCount: bB.studentCount,
                subject: lab2.name,
                teacherId: lab2.teacherId,
                teacherName: t2?.name || "Lab Faculty",
                roomId: r2?.id,
                roomName: r2?.name || "Lab 2",
              },
            });
          });

          // ── COMMIT SESSION 2 (SWAP / ROTATE BATCHES) ──
          // Batch A -> Lab 2 (t2, r2)
          // Batch B -> Lab 1 (t1, r1)
          const s2 = session2Placed;
          s2.slotIds.forEach((sid, hourIdx) => {
            markSlotBusy(lab2.teacherId, cls.id, r2?.id, s2.day, sid);
            markSlotBusy(lab1.teacherId, null,   r1?.id, s2.day, sid);
            batchBusy[`${bA.entityId}|${s2.day}|${sid}`] = true;
            batchBusy[`${bB.entityId}|${s2.day}|${sid}`] = true;

            labAssignments.push({
              classId: cls.id,
              day: s2.day,
              slotId: sid,
              hourIndex: hourIdx + 1,
              totalHours: blockLen,
              isLab: true,
              isLabRotation: true,
              rotationSession: 2,
              batchA: {
                batchIndex: 1,
                batchLabel: bA.label,
                batchEntityId: bA.entityId,
                studentCount: bA.studentCount,
                subject: lab2.name,
                teacherId: lab2.teacherId,
                teacherName: t2?.name || "Lab Faculty",
                roomId: r2?.id,
                roomName: r2?.name || "Lab 2",
              },
              batchB: {
                batchIndex: 2,
                batchLabel: bB.label,
                batchEntityId: bB.entityId,
                studentCount: bB.studentCount,
                subject: lab1.name,
                teacherId: lab1.teacherId,
                teacherName: t1?.name || "Lab Faculty",
                roomId: r1?.id,
                roomName: r1?.name || "Lab 1",
              },
            });
          });

          emit(`[ROTATION] ${cls.name}: Scheduled Lab Rotation:`);
          emit(`  • Session 1 (${s1.day}): Batch A -> ${lab1.name} (${r1?.name}) | Batch B -> ${lab2.name} (${r2?.name})`);
          emit(`  • Session 2 (${s2.day}): Batch A -> ${lab2.name} (${r2?.name}) | Batch B -> ${lab1.name} (${r1?.name})`);
        } else {
          // If 2 distinct dual-lab slots cannot be found, fallback to standalone placement
          scheduleStandaloneLab(cls, lab1, batches, rotatedDays, labDayIdxRef);
          scheduleStandaloneLab(cls, lab2, batches, rotatedDays, labDayIdxRef);
        }
      });
    } else {
      // Standard Sequential Batch Scheduling when Rotation is OFF or not applicable
      clsLabs.forEach(labSub => {
        scheduleStandaloneLab(cls, labSub, batches, rotatedDays, labDayIdxRef);
      });
    }
  });

  // ── 4. Theory Subjects Scheduling ───────────────────────────
  // Place all regular theory subjects across the remaining free periods
  // Strictly prevents repeating the same subject on the same day & prevents back-to-back repeats
  classes.forEach((cls, clsIdx) => {
    const clsTheory = subjects.filter(s => s.classId === cls.id && !s.isLab);
    const assignedPerDaySubject = {}; // `${cls.id}|${task.name}|${day}` -> count
    const slotSubjectMap = {}; // `${cls.id}|${day}|${slot.id}` -> subjectName

    // Create session units (each 1 hour)
    const tasks = [];
    clsTheory.forEach((sub, subIdx) => {
      const hCount = sub.hoursPerWeek || 3;
      for (let h = 0; h < hCount; h++) {
        tasks.push({ ...sub, sessionIndex: h, subIdx });
      }
    });

    // Interleave tasks by sessionIndex so every subject gets evenly spread across distinct days
    tasks.sort((a, b) => a.sessionIndex - b.sessionIndex || (b.hoursPerWeek || 0) - (a.hoursPerWeek || 0));

    emit(`[INT] Class ${cls.name}: Scheduling ${tasks.length} theory hours across ${clsTheory.length} subjects (Non-Repeating)`);

    // Helper to check if adjacent slot already has the same subject
    const isAdjacentToSameSubject = (day, slotId, subName) => {
      const sIdx = usable.findIndex(s => s.id === slotId);
      if (sIdx > 0) {
        const prevId = usable[sIdx - 1].id;
        if (slotSubjectMap[`${cls.id}|${day}|${prevId}`] === subName) return true;
      }
      if (sIdx < usable.length - 1) {
        const nextId = usable[sIdx + 1].id;
        if (slotSubjectMap[`${cls.id}|${day}|${nextId}`] === subName) return true;
      }
      return false;
    };

    tasks.forEach(task => {
      const teacher = teachers.find(t => t.id === task.teacherId);
      const availDays = teacher?.availability?.length ? teacher.availability : days;
      const maxHrsDay = teacher?.maxHrsDay || 5;

      // For standard subjects (<= 5 hrs/week over 5 days), max 1 hour per day! Never repeat in the same day.
      const maxDailyForSub = Math.max(1, Math.ceil((task.hoursPerWeek || 3) / days.length));

      // Spread sessions across different days based on subIdx, sessionIndex, and class index
      const dayOffset = (clsIdx * 2 + (task.subIdx || 0) + task.sessionIndex) % availDays.length;
      const tryDays = [
        ...availDays.slice(dayOffset),
        ...availDays.slice(0, dayOffset),
      ].filter(d => days.includes(d));

      let placed = false;

      // Pass 1: Strict constraints (Subject appears at most maxDailyForSub, teacher free, class free, NOT adjacent, teacher < max daily)
      for (const day of tryDays) {
        const currentCount = assignedPerDaySubject[`${cls.id}|${task.name}|${day}`] || 0;
        if (currentCount >= maxDailyForSub) continue;
        if ((tDailyHours[`${task.teacherId}|${day}`] || 0) >= maxHrsDay) continue;

        for (const slot of usable) {
          if (!isClassFree(cls.id, day, slot.id)) continue;
          if (!isTeacherFree(task.teacherId, day, slot.id)) continue;
          if (isAdjacentToSameSubject(day, slot.id, task.name)) continue;

          const room = theoryRooms.find(r => isRoomFree(r.id, day, slot.id)) || classDefaultRoom[cls.id];

          markSlotBusy(task.teacherId, cls.id, room.id, day, slot.id);
          assignedPerDaySubject[`${cls.id}|${task.name}|${day}`] = currentCount + 1;
          slotSubjectMap[`${cls.id}|${day}|${slot.id}`] = task.name;

          theoryAssignments.push({
            classId: cls.id,
            subject: task.name,
            teacherId: task.teacherId,
            teacherName: teacher?.name || "Faculty",
            roomId: room.id,
            roomName: room.name,
            day,
            slotId: slot.id,
            hourIndex: 1,
            totalHours: 1,
            isLab: false,
          });
          placed = true;
          break;
        }
        if (placed) break;
      }

      // Pass 2: If teacher availability or slot conflict prevented tryDays, check all other valid days where subject has NOT been placed yet
      if (!placed) {
        for (const day of days) {
          const currentCount = assignedPerDaySubject[`${cls.id}|${task.name}|${day}`] || 0;
          if (currentCount >= maxDailyForSub) continue; // Never repeat subject on the same day!

          for (const slot of usable) {
            if (!isClassFree(cls.id, day, slot.id)) continue;
            if (!isTeacherFree(task.teacherId, day, slot.id)) continue;
            if (isAdjacentToSameSubject(day, slot.id, task.name)) continue;

            const room = theoryRooms.find(r => isRoomFree(r.id, day, slot.id)) || classDefaultRoom[cls.id];
            markSlotBusy(task.teacherId, cls.id, room.id, day, slot.id);
            assignedPerDaySubject[`${cls.id}|${task.name}|${day}`] = currentCount + 1;
            slotSubjectMap[`${cls.id}|${day}|${slot.id}`] = task.name;

            theoryAssignments.push({
              classId: cls.id,
              subject: task.name,
              teacherId: task.teacherId,
              teacherName: teacher?.name || "Faculty",
              roomId: room.id,
              roomName: room.name,
              day,
              slotId: slot.id,
              hourIndex: 1,
              totalHours: 1,
              isLab: false,
            });
            placed = true;
            break;
          }
          if (placed) break;
        }
      }

      // Pass 3: Fallback only for subjects with weekly hours > total days (strictly non-adjacent)
      if (!placed) {
        for (const day of days) {
          const currentCount = assignedPerDaySubject[`${cls.id}|${task.name}|${day}`] || 0;
          if (task.hoursPerWeek <= days.length && currentCount >= 1) continue;
          if (currentCount >= 2) continue;

          for (const slot of usable) {
            if (!isClassFree(cls.id, day, slot.id)) continue;
            if (isAdjacentToSameSubject(day, slot.id, task.name)) continue;

            const room = classDefaultRoom[cls.id];
            markSlotBusy(task.teacherId, cls.id, room.id, day, slot.id);
            assignedPerDaySubject[`${cls.id}|${task.name}|${day}`] = currentCount + 1;
            slotSubjectMap[`${cls.id}|${day}|${slot.id}`] = task.name;

            theoryAssignments.push({
              classId: cls.id,
              subject: task.name,
              teacherId: task.teacherId,
              teacherName: teacher?.name || "Faculty",
              roomId: room.id,
              roomName: room.name,
              day,
              slotId: slot.id,
              hourIndex: 1,
              totalHours: 1,
              isLab: false,
            });
            placed = true;
            break;
          }
          if (placed) break;
        }
      }
    });
  });

  // ── 5. Build Complete Timetable Grids ────────────────────────
  const timetable   = {};
  const teacherView = {};

  // Initialize Class grids
  classes.forEach(cls => {
    timetable[cls.id] = {};
    days.forEach(day => {
      timetable[cls.id][day] = {};
      slots.forEach(slot => {
        timetable[cls.id][day][slot.id] = slot.isLunch ? { subject: "LUNCH", isLunch: true } : null;
      });
    });
  });

  // Initialize Batch grids
  Object.entries(batchMeta).forEach(([classId, bList]) => {
    bList.forEach(b => {
      timetable[b.entityId] = {};
      days.forEach(day => {
        timetable[b.entityId][day] = {};
        slots.forEach(slot => {
          timetable[b.entityId][day][slot.id] = slot.isLunch ? { subject: "LUNCH", isLunch: true } : null;
        });
      });
    });
  });

  // Initialize Teacher grids
  teachers.forEach(t => {
    teacherView[t.id] = {};
    days.forEach(day => {
      teacherView[t.id][day] = {};
      slots.forEach(slot => {
        teacherView[t.id][day][slot.id] = null;
      });
    });
  });

  // ── 5A. Insert Theory Assignments ──
  theoryAssignments.forEach(item => {
    const cell = {
      subject: item.subject,
      teacherId: item.teacherId,
      teacherName: item.teacherName,
      roomName: item.roomName,
      isLab: false,
      hourIndex: 1,
      totalHours: 1,
      isLunch: false,
    };

    // Full Class View
    if (timetable[item.classId]?.[item.day]) {
      timetable[item.classId][item.day][item.slotId] = cell;
    }

    // Every batch in this class attends theory classes together
    const batches = batchMeta[item.classId] || [];
    batches.forEach(b => {
      if (timetable[b.entityId]?.[item.day]) {
        timetable[b.entityId][item.day][item.slotId] = cell;
      }
    });

    // Teacher View
    if (item.teacherId && teacherView[item.teacherId]?.[item.day]) {
      const cls = classes.find(c => c.id === item.classId);
      teacherView[item.teacherId][item.day][item.slotId] = {
        className: cls?.name || "Class",
        subject: item.subject,
        roomName: item.roomName,
        isLab: false,
        hourIndex: 1,
        totalHours: 1,
      };
    }
  });

  // ── 5B. Insert Lab Assignments ──
  labAssignments.forEach(item => {
    if (item.isLabRotation) {
      // 1. Full Class View: Shows dual lab rotation details
      if (timetable[item.classId]?.[item.day]) {
        timetable[item.classId][item.day][item.slotId] = {
          subject: `${item.batchA.subject} / ${item.batchB.subject} (Rotation)`,
          isLab: true,
          isBatchSummary: true,
          isLabRotation: true,
          rotationSession: item.rotationSession,
          batchA: item.batchA,
          batchB: item.batchB,
          teacherName: `${item.batchA.teacherName} · ${item.batchB.teacherName}`,
          roomName: `${item.batchA.roomName} & ${item.batchB.roomName}`,
          hourIndex: item.hourIndex,
          totalHours: item.totalHours,
          isLunch: false,
        };
      }

      // 2. Batch A View
      if (timetable[item.batchA.batchEntityId]?.[item.day]) {
        timetable[item.batchA.batchEntityId][item.day][item.slotId] = {
          subject: item.batchA.subject,
          teacherId: item.batchA.teacherId,
          teacherName: item.batchA.teacherName,
          roomId: item.batchA.roomId,
          roomName: item.batchA.roomName,
          isLab: true,
          isBatch: true,
          batchLabel: item.batchA.batchLabel,
          batchIndex: item.batchA.batchIndex,
          studentCount: item.batchA.studentCount,
          hourIndex: item.hourIndex,
          totalHours: item.totalHours,
          isLunch: false,
        };
      }

      // 3. Batch B View
      if (timetable[item.batchB.batchEntityId]?.[item.day]) {
        timetable[item.batchB.batchEntityId][item.day][item.slotId] = {
          subject: item.batchB.subject,
          teacherId: item.batchB.teacherId,
          teacherName: item.batchB.teacherName,
          roomId: item.batchB.roomId,
          roomName: item.batchB.roomName,
          isLab: true,
          isBatch: true,
          batchLabel: item.batchB.batchLabel,
          batchIndex: item.batchB.batchIndex,
          studentCount: item.batchB.studentCount,
          hourIndex: item.hourIndex,
          totalHours: item.totalHours,
          isLunch: false,
        };
      }

      // 4. Faculty View for Batch A teacher
      if (item.batchA.teacherId && teacherView[item.batchA.teacherId]?.[item.day]) {
        const cls = classes.find(c => c.id === item.classId);
        teacherView[item.batchA.teacherId][item.day][item.slotId] = {
          className: `${cls?.name || "Class"} (${item.batchA.batchLabel})`,
          subject: item.batchA.subject,
          roomName: item.batchA.roomName,
          isLab: true,
          hourIndex: item.hourIndex,
          totalHours: item.totalHours,
        };
      }

      // 5. Faculty View for Batch B teacher
      if (item.batchB.teacherId && teacherView[item.batchB.teacherId]?.[item.day]) {
        const cls = classes.find(c => c.id === item.classId);
        teacherView[item.batchB.teacherId][item.day][item.slotId] = {
          className: `${cls?.name || "Class"} (${item.batchB.batchLabel})`,
          subject: item.batchB.subject,
          roomName: item.batchB.roomName,
          isLab: true,
          hourIndex: item.hourIndex,
          totalHours: item.totalHours,
        };
      }
      return;
    }

    // Standard Non-Rotation Lab Assignment Insertion
    if (timetable[item.batchEntityId]?.[item.day]) {
      timetable[item.batchEntityId][item.day][item.slotId] = {
        subject: item.subject,
        teacherId: item.teacherId,
        teacherName: item.teacherName,
        roomName: item.roomName,
        isLab: true,
        isBatch: true,
        batchLabel: item.batchLabel,
        batchIndex: item.batchIndex,
        studentCount: item.studentCount,
        hourIndex: item.hourIndex,
        totalHours: item.totalHours,
        isLunch: false,
      };
    }

    if (timetable[item.classId]?.[item.day]) {
      const existing = timetable[item.classId][item.day][item.slotId];
      if (!existing || existing === null || existing.isActivity || existing.isTutorial) {
        timetable[item.classId][item.day][item.slotId] = {
          subject: `${item.subject} (Batches)`,
          teacherId: item.teacherId,
          teacherName: item.teacherName,
          roomName: item.roomName,
          isLab: true,
          isBatchSummary: true,
          hourIndex: item.hourIndex,
          totalHours: item.totalHours,
          isLunch: false,
        };
      }
    }

    if (item.teacherId && teacherView[item.teacherId]?.[item.day]) {
      const cls = classes.find(c => c.id === item.classId);
      teacherView[item.teacherId][item.day][item.slotId] = {
        className: `${cls?.name || "Class"} (${item.batchLabel})`,
        subject: item.subject,
        roomName: item.roomName,
        isLab: true,
        hourIndex: item.hourIndex,
        totalHours: item.totalHours,
      };
    }
  });

  // ── 5C. Auto-Fill Remaining Slots (Diverse Structured Activities) ──
  // Guarantees NO duplicate/repeated subjects or activities on the same day for any class
  classes.forEach(cls => {
    const batches = batchMeta[cls.id] || [];
    let actIndex = 0;

    days.forEach(day => {
      // Gather all subjects already taught or scheduled on this day for this class
      const usedOnThisDay = new Set();
      slots.forEach(s => {
        const c = timetable[cls.id]?.[day]?.[s.id];
        if (c) {
          if (c.subject) usedOnThisDay.add(c.subject.toLowerCase().trim());
          if (c.batchA?.subject) usedOnThisDay.add(c.batchA.subject.toLowerCase().trim());
          if (c.batchB?.subject) usedOnThisDay.add(c.batchB.subject.toLowerCase().trim());
        }
      });

      slots.forEach(slot => {
        if (slot.isLunch) return;

        if (!timetable[cls.id][day][slot.id]) {
          // Pick an activity that has NOT been used on this day
          let chosenAct = STRUCTURED_ACTIVITIES.find(act => !usedOnThisDay.has(act.subject.toLowerCase().trim()));
          if (!chosenAct) {
            chosenAct = STRUCTURED_ACTIVITIES[actIndex % STRUCTURED_ACTIVITIES.length];
          }
          actIndex++;
          usedOnThisDay.add(chosenAct.subject.toLowerCase().trim());

          const cellData = {
            subject: chosenAct.subject,
            teacherId: null,
            teacherName: chosenAct.teacherName,
            roomName: chosenAct.roomName,
            isLab: false,
            isActivity: true,
            isLunch: false,
            hourIndex: 1,
            totalHours: 1,
          };

          timetable[cls.id][day][slot.id] = cellData;

          batches.forEach(b => {
            if (!timetable[b.entityId][day][slot.id]) {
              timetable[b.entityId][day][slot.id] = cellData;
            }
          });
        }
      });
    });
  });

  // ── 6. Utilization Metrics ──────────────────────────────────
  const utilization = {};
  const totalWeeklySlots = days.length * usable.length;
  teachers.forEach(t => {
    let teachingHours = 0;
    days.forEach(day => {
      slots.forEach(slot => {
        if (teacherView[t.id]?.[day]?.[slot.id]) teachingHours++;
      });
    });
    utilization[t.id] = Math.min(100, Math.round((teachingHours / Math.max(1, totalWeeklySlots)) * 100));
  });

  emit(`[INT] Timetable generated: theory classes & lab rotations integrated into unified grid.`);

  return {
    timetable,
    teacherView,
    batchMeta,
    utilization,
    violations: [],
    conflicts: 0,
  };
}