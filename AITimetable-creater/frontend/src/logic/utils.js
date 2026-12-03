export const PALETTE = [
  "#4338CA", "#0891B2", "#059669", "#D97706", "#DC2626",
  "#7C3AED", "#0284C7", "#16A34A", "#CA8A04", "#E11D48",
  "#6D28D9", "#0369A1", "#15803D", "#B45309", "#BE185D",
];

export const subjectColor = (name) => {
  if (!name) return PALETTE[0];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) & 0xffffffff;
  }

  return PALETTE[Math.abs(hash) % PALETTE.length];
};

export const DEFAULT_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

export const DEFAULT_SLOTS = [
  { id: "sl1", label: "9:00 AM", start: "09:00", end: "10:00", isLunch: false, isBreak: false, isMorning: true },
  { id: "sl2", label: "10:00 AM", start: "10:00", end: "11:00", isLunch: false, isBreak: false, isMorning: true },
  { id: "sl3", label: "11:15 AM", start: "11:15", end: "12:00", isLunch: false, isBreak: false, isMorning: true },
  { id: "sl4", label: "LUNCH",    start: "12:00", end: "13:00", isLunch: true, isBreak: false, isMorning: false },
  { id: "sl5", label: "1:00 PM", start: "13:00", end: "14:00", isLunch: false, isBreak: false, isMorning: false },
  { id: "sl6", label: "2:00 PM", start: "14:00", end: "15:00", isLunch: false, isBreak: false, isMorning: false },
  { id: "sl8", label: "3:15 PM", start: "15:15", end: "16:00", isLunch: false, isBreak: false, isMorning: false },
  { id: "sl9", label: "4:00 PM", start: "16:00", end: "17:00", isLunch: false, isBreak: false, isMorning: false },
];
export function formatTime12(time) {
  if (!time) return "";

  const [hourString, minuteString] = time.split(":");
  let hour = parseInt(hourString, 10);

  if (isNaN(hour)) return time;

  const minute = minuteString || "00";
  const ampm = hour >= 12 ? "PM" : "AM";

  hour = hour % 12;
  if (hour === 0) hour = 12;

  return `${hour}:${minute} ${ampm}`;
}

export function getSlotTimeRange(slot) {
  if (!slot) return "";

  if (slot.start && slot.end) {
    return `${formatTime12(slot.start)} – ${formatTime12(slot.end)}`;
  }

  return slot.label || "";
}

export const STRUCTURED_ACTIVITIES = [
  {
    subject: "Library & Self-Study",
    teacherName: "Library Faculty",
    roomName: "Central Library",
  },
  {
    subject: "Technical Seminar",
    teacherName: "Faculty Coordinator",
    roomName: "Seminar Hall",
  },
  {
    subject: "Mentoring & Remedial",
    teacherName: "Class Advisor",
    roomName: "Dept Hall",
  },
  {
    subject: "Project & Innovation",
    teacherName: "Project In-Charge",
    roomName: "Innovation Lab",
  },
  {
    subject: "Skill & Aptitude",
    teacherName: "Placement Cell",
    roomName: "Placement Hall",
  },
  {
    subject: "Sports & Fitness",
    teacherName: "Physical Director",
    roomName: "Sports Complex",
  },
];

/**
 * Resolves the display information for one timetable cell.
 * Lunch and break slots are returned as non-teaching cells.
 */
export function getResolvedSlotCell(
  grid,
  day,
  slot,
  allSlots = [],
  isTeacherView = false
) {
  if (!grid || !day || !slot) return null;

  const dayGrid = grid[day] || {};
  let cell = dayGrid[slot.id];
  const timeRange = getSlotTimeRange(slot);

  if (slot.isLunch || cell?.isLunch) {
    return { isLunch: true, subject: "LUNCH", timeRange };
  }

  if (slot.isBreak || cell?.isBreak) {
    return { isBreak: true, subject: "BREAK", timeRange };
  }

  if (isTeacherView) {
    if (cell) {
      return {
        ...cell,
        isTeacherClass: true,
        displaySubject: `${cell.className || "Class"} — ${cell.subject}`,
        timeRange,
      };
    }

    return {
      subject: "Research & Course Prep",
      className: "Dept Duty",
      roomName: "Faculty Lounge",
      isTeacherDuty: true,
      isLunch: false,
      isBreak: false,
      timeRange,
    };
  }

  // If this cell is empty, check whether it continues an earlier lab.
  if (!cell) {
    const usableSlots = allSlots.filter(
      (item) => !item.isLunch && !item.isBreak
    );
    const currentIndex = usableSlots.findIndex(
      (item) => item.id === slot.id
    );

    if (currentIndex > 0) {
      for (let offset = 1; offset <= 3; offset++) {
        const previousSlot = usableSlots[currentIndex - offset];
        if (!previousSlot) break;

        const previousCell = dayGrid[previousSlot.id];
        const span =
          previousCell?.duration ||
          previousCell?.hours ||
          previousCell?.sessionSize ||
          (previousCell?.isLab ? previousCell?.totalHours : 0);

        if (previousCell && previousCell.isLab && span && span > offset) {
          cell = {
            ...previousCell,
            hourIndex: offset + 1,
            totalHours: span,
          };
          break;
        }
      }
    }
  }

  // Fill remaining teaching periods with a structured activity.
  if (!cell) {
    const daySeed = day
      .split("")
      .reduce((total, character) => total + character.charCodeAt(0), 0);

    const slotIndex = allSlots.findIndex((item) => item.id === slot.id);
    const activityIndex =
      (daySeed + (slotIndex >= 0 ? slotIndex : 0)) %
      STRUCTURED_ACTIVITIES.length;
    const activity = STRUCTURED_ACTIVITIES[activityIndex];

    cell = {
      subject: activity.subject,
      teacherName: activity.teacherName,
      roomName: activity.roomName,
      isLab: false,
      isLunch: false,
      isBreak: false,
      isActivity: true,
    };
  }

  if (!cell) return null;

  const isLab = Boolean(
    cell.isLab || (cell.subject && /lab/i.test(cell.subject))
  );

  if (!isLab) {
    return {
      ...cell,
      isLab: false,
      displaySubject: cell.subject,
      timeRange,
    };
  }

  let hourIndex = cell.hourIndex;
  let totalHours = cell.totalHours || cell.duration || cell.sessionSize;

  if (!hourIndex || !totalHours) {
    const usableSlots = allSlots.filter(
      (item) => !item.isLunch && !item.isBreak
    );
    const currentIndex = usableSlots.findIndex(
      (item) => item.id === slot.id
    );

    let startIndex = currentIndex >= 0 ? currentIndex : 0;

    while (startIndex > 0) {
      const previousSlot = usableSlots[startIndex - 1];
      const previousCell = dayGrid[previousSlot.id];

      if (
        previousCell &&
        (previousCell.subject === cell.subject ||
          (previousCell.isLab && previousCell.teacherId === cell.teacherId))
      ) {
        startIndex--;
      } else {
        break;
      }
    }

    let endIndex = currentIndex >= 0 ? currentIndex : 0;

    while (endIndex < usableSlots.length - 1) {
      const nextSlot = usableSlots[endIndex + 1];
      const nextCell = dayGrid[nextSlot.id];

      if (
        nextCell &&
        (nextCell.subject === cell.subject ||
          (nextCell.isLab && nextCell.teacherId === cell.teacherId))
      ) {
        endIndex++;
      } else {
        break;
      }
    }

    const consecutiveCount = endIndex - startIndex + 1;
    hourIndex = currentIndex - startIndex + 1;
    totalHours = Math.max(
      consecutiveCount,
      cell.duration || 1,
      cell.hours || 1,
      2
    );
  }

  return {
    ...cell,
    isLab: true,
    hourIndex,
    totalHours,
    displaySubject: `${cell.subject} – Hour ${hourIndex}`,
    durationLabel: `${totalHours} Hours`,
    timeRange,
  };
}

// Timetable engine

function buildGrids(assigned, teachers, classes, subjects, days, slots) {
  const timetable = {};

  classes.forEach((classItem) => {
    timetable[classItem.id] = {};

    days.forEach((day) => {
      timetable[classItem.id][day] = {};

      slots.forEach((slot) => {
        if (slot.isLunch) {
          timetable[classItem.id][day][slot.id] = {
            subject: "LUNCH",
            isLunch: true,
          };
        } else if (slot.isBreak) {
          timetable[classItem.id][day][slot.id] = {
            subject: "BREAK",
            isBreak: true,
          };
        } else {
          timetable[classItem.id][day][slot.id] = null;
        }
      });
    });
  });

  assigned.forEach((assignment) => {
    const teacher = teachers.find(
      (item) => item.id === assignment.teacherId
    );

    if (timetable[assignment.classId]?.[assignment.day]) {
      timetable[assignment.classId][assignment.day][assignment.slotId] = {
        subject: assignment.name,
        teacherId: assignment.teacherId,
        teacherName: teacher?.name || "TBA",
        isLab: assignment.isLab,
        roomName: assignment.roomName || null,
        isLunch: false,
        isBreak: false,
        hourIndex:
          assignment.hourIndex || (assignment.isLab ? 1 : null),
        totalHours:
          assignment.totalHours || (assignment.isLab ? 2 : 1),
      };
    }
  });

  // Fill remaining teaching periods with tutorials or structured activities.
  classes.forEach((classItem) => {
    const classSubjects = (subjects || []).filter(
      (subject) => subject.classId === classItem.id
    );

    let subjectIndex = 0;
    let activityCounter = 0;

    days.forEach((day) => {
      slots.forEach((slot) => {
        const isTeachingSlot = !slot.isLunch && !slot.isBreak;
        const isEmpty =
          timetable[classItem.id][day][slot.id] === null;

        if (isTeachingSlot && isEmpty) {
          if (classSubjects.length > 0 && activityCounter % 2 === 0) {
            const subject =
              classSubjects[subjectIndex % classSubjects.length];
            const teacher = teachers.find(
              (item) => item.id === subject.teacherId
            );

            timetable[classItem.id][day][slot.id] = {
              subject: `${subject.name} (Tutorial / Practice)`,
              teacherId: subject.teacherId,
              teacherName: teacher?.name || "Faculty Mentor",
              isLab: false,
              roomName: "Dept Lecture Hall",
              isLunch: false,
              isBreak: false,
              isTutorial: true,
            };

            subjectIndex++;
          } else {
            const activity =
              STRUCTURED_ACTIVITIES[
                activityCounter % STRUCTURED_ACTIVITIES.length
              ];

            timetable[classItem.id][day][slot.id] = {
              subject: activity.subject,
              teacherId: null,
              teacherName: activity.teacherName,
              isLab: false,
              roomName: activity.roomName,
              isLunch: false,
              isBreak: false,
              isActivity: true,
            };
          }

          activityCounter++;
        }
      });
    });
  });

  const teacherView = {};

  teachers.forEach((teacher) => {
    teacherView[teacher.id] = {};

    days.forEach((day) => {
      teacherView[teacher.id][day] = {};

      slots.forEach((slot) => {
        teacherView[teacher.id][day][slot.id] = null;
      });
    });
  });

  assigned.forEach((assignment) => {
    if (teacherView[assignment.teacherId]) {
      const classItem = classes.find(
        (item) => item.id === assignment.classId
      );

      teacherView[assignment.teacherId][assignment.day][
        assignment.slotId
      ] = {
        className: classItem?.name || "?",
        subject: assignment.name,
        isLab: assignment.isLab,
        roomName: assignment.roomName || null,
        hourIndex:
          assignment.hourIndex || (assignment.isLab ? 1 : null),
        totalHours:
          assignment.totalHours || (assignment.isLab ? 2 : 1),
      };
    }
  });

  const utilization = {};

  teachers.forEach((teacher) => {
    const assignedCount = assigned.filter(
      (item) => item.teacherId === teacher.id
    ).length;
    const teachingSlotCount = slots.filter(
      (slot) => !slot.isLunch && !slot.isBreak
    ).length;

    utilization[teacher.id] = Math.round(
      (assignedCount / (days.length * teachingSlotCount)) * 100
    );
  });

  return {
    timetable,
    teacherView,
    utilization,
    violations: [],
    conflicts: 0,
  };
}

export function runCSP(
  teachers,
  classes,
  subjects,
  days,
  slots,
  rooms,
  logCb
) {
  const usableSlots = slots.filter(
    (slot) => !slot.isLunch && !slot.isBreak
  );
  const emit = (message) => logCb?.(message);

  const tasks = [];

  subjects.forEach((subject) => {
    if (subject.isLab) {
      // Split lab hours into continuous blocks of at most two periods.
      let remainingHours = subject.hoursPerWeek || 4;

      while (remainingHours > 0) {
        const sessionSize = Math.min(2, remainingHours);
        tasks.push({ ...subject, sessionSize });
        remainingHours -= sessionSize;
      }
    } else {
      let remainingHours = subject.hoursPerWeek || 3;

      while (remainingHours > 0) {
        tasks.push({ ...subject, sessionSize: 1 });
        remainingHours -= 1;
      }
    }
  });

  const teacherLoad = {};
  teachers.forEach((teacher) => {
    teacherLoad[teacher.id] = teacher.availability?.length || 5;
  });

  tasks.sort((a, b) => {
    if (a.sessionSize !== b.sessionSize) {
      return b.sessionSize - a.sessionSize;
    }

    if (a.isLab !== b.isLab) {
      return b.isLab ? 1 : -1;
    }

    return (
      (teacherLoad[a.teacherId] || 5) -
      (teacherLoad[b.teacherId] || 5)
    );
  });

  emit(`[CSP] Solver starting with ${tasks.length} sessions.`);

  const teacherBusy = {};
  const classBusy = {};
  const roomBusy = {};
  const teacherDayCount = {};
  const classDaySubject = {};
  const solution = [];

  let iterations = 0;
  const MAX_ITERATIONS = 50000;

  function solve(taskIndex) {
    iterations++;

    if (iterations > MAX_ITERATIONS) return false;
    if (taskIndex >= tasks.length) return true;

    const task = tasks[taskIndex];
    const teacher = teachers.find(
      (item) => item.id === task.teacherId
    );
    const availableDays = teacher?.availability?.length
      ? teacher.availability
      : days;
    const maxHoursPerDay = teacher?.maxHrsDay || 5;
    const daysToTry = [...availableDays]
      .filter((day) => days.includes(day))
      .sort(() => Math.random() - 0.5);

    for (const day of daysToTry) {
      const subjectKey = `${task.classId}|${day}|${task.name}`;

      if (
        !task.isLab &&
        (classDaySubject[subjectKey] || 0) >= 1
      ) {
        continue;
      }

      for (
        let startIndex = 0;
        startIndex <= usableSlots.length - task.sessionSize;
        startIndex++
      ) {
        const sessionSlots = usableSlots.slice(
          startIndex,
          startIndex + task.sessionSize
        );

        let areConsecutive = true;

        for (let index = 1; index < sessionSlots.length; index++) {
          const previousPosition = slots.indexOf(
            sessionSlots[index - 1]
          );
          const currentPosition = slots.indexOf(sessionSlots[index]);

          if (currentPosition !== previousPosition + 1) {
            areConsecutive = false;
            break;
          }
        }

        if (!areConsecutive) continue;

        const previousSlotId =
          startIndex > 0 ? usableSlots[startIndex - 1].id : null;
        const nextSlotId =
          startIndex + task.sessionSize < usableSlots.length
            ? usableSlots[startIndex + task.sessionSize].id
            : null;

        if (!task.isLab) {
          const isAdjacentToSameSubject = solution.some(
            (item) =>
              item.classId === task.classId &&
              item.day === day &&
              item.name === task.name &&
              (item.slotId === previousSlotId ||
                item.slotId === nextSlotId)
          );

          if (isAdjacentToSameSubject) continue;
        }

        const canPlace = sessionSlots.every((slot) => {
          return (
            !teacherBusy[`${task.teacherId}|${day}|${slot.id}`] &&
            !classBusy[`${task.classId}|${day}|${slot.id}`]
          );
        });

        if (!canPlace) continue;

        const currentTeacherHours =
          teacherDayCount[`${task.teacherId}|${day}`] || 0;

        if (currentTeacherHours + task.sessionSize > maxHoursPerDay) {
          continue;
        }

        const classItem = classes.find(
          (item) => item.id === task.classId
        );
        const hasRooms = (rooms || []).length > 0;

        let room = hasRooms
          ? rooms.find(
              (candidate) =>
                candidate.isLab === task.isLab &&
                sessionSlots.every(
                  (slot) =>
                    !roomBusy[
                      `${candidate.id}|${day}|${slot.id}`
                    ]
                )
            )
          : null;

        if (!room && !task.isLab) {
          room = {
            id: `lh_${task.classId}`,
            name: `${classItem?.name || "Dept"} LH`,
            isLab: false,
          };
        }

        if (hasRooms && !room) continue;

        sessionSlots.forEach((slot, slotIndex) => {
          teacherBusy[`${task.teacherId}|${day}|${slot.id}`] = true;
          classBusy[`${task.classId}|${day}|${slot.id}`] = true;

          if (room) {
            roomBusy[`${room.id}|${day}|${slot.id}`] = true;
          }

          solution.push({
            ...task,
            day,
            slotId: slot.id,
            roomId: room?.id || null,
            roomName: room?.name || null,
            hourIndex: slotIndex + 1,
            totalHours: task.sessionSize,
          });
        });

        teacherDayCount[`${task.teacherId}|${day}`] =
          currentTeacherHours + task.sessionSize;

        if (!task.isLab) {
          classDaySubject[subjectKey] =
            (classDaySubject[subjectKey] || 0) + 1;
        }

        if (solve(taskIndex + 1)) return true;

        sessionSlots.forEach(() => {
          const lastAssignment = solution.pop();

          teacherBusy[
            `${task.teacherId}|${day}|${lastAssignment.slotId}`
          ] = false;
          classBusy[
            `${task.classId}|${day}|${lastAssignment.slotId}`
          ] = false;

          if (room) {
            roomBusy[
              `${room.id}|${day}|${lastAssignment.slotId}`
            ] = false;
          }
        });

        teacherDayCount[`${task.teacherId}|${day}`] -=
          task.sessionSize;

        if (!task.isLab) {
          classDaySubject[subjectKey] =
            (classDaySubject[subjectKey] || 1) - 1;
        }
      }
    }

    return false;
  }

  const success = solve(0);

  if (!success) {
    emit("[WARN] Some sessions could not be placed due to constraints.");
  }

  emit(`[CSP] Finished in ${iterations} iterations.`);

  return buildGrids(
    solution,
    teachers,
    classes,
    subjects,
    days,
    slots
  );
}

export function runGA(
  teachers,
  classes,
  subjects,
  days,
  slots,
  params,
  logCb
) {
  const { generations = 80, popSize = 40 } = params || {};
  const usableSlots = slots.filter(
    (slot) => !slot.isLunch && !slot.isBreak
  );
  const emit = (message) => logCb?.(message);

  let population = Array.from({ length: popSize }, () =>
    subjects.flatMap((subject) => {
      const teacher = teachers.find(
        (item) => item.id === subject.teacherId
      );
      const availableDays = (teacher?.availability || days).filter(
        (day) => days.includes(day)
      );

      return Array.from(
        { length: subject.hoursPerWeek },
        () => ({
          ...subject,
          day: availableDays[
            Math.floor(Math.random() * availableDays.length)
          ],
          slotId:
            usableSlots[
              Math.floor(Math.random() * usableSlots.length)
            ].id,
        })
      );
    })
  );

  let best = population[0];
  let bestScore = Infinity;

  emit("[GA] Meta-heuristic started...");

  for (let generation = 0; generation < generations; generation++) {
    const scored = population
      .map((genes) => {
        let penalty = 0;
        const teacherBusy = {};
        const classBusy = {};
        const subjectPerDay = {};

        genes.forEach((gene) => {
          const teacherKey = `${gene.teacherId}|${gene.day}|${gene.slotId}`;
          const classKey = `${gene.classId}|${gene.day}|${gene.slotId}`;
          const subjectKey = `${gene.classId}|${gene.day}|${gene.name}`;

          if (teacherBusy[teacherKey]) penalty += 100;
          if (classBusy[classKey]) penalty += 100;

          if (!gene.isLab) {
            if (subjectPerDay[subjectKey]) penalty += 90;
            subjectPerDay[subjectKey] = true;
          }

          teacherBusy[teacherKey] = true;
          classBusy[classKey] = true;
        });

        return { genes, score: penalty };
      })
      .sort((a, b) => a.score - b.score);

    if (scored[0].score < bestScore) {
      bestScore = scored[0].score;
      best = scored[0].genes;
      emit(`[GA] Gen ${generation + 1}: Fitness ${bestScore}`);
    }

    if (bestScore === 0) break;

    const nextPopulation = [scored[0].genes, scored[1].genes];

    while (nextPopulation.length < popSize) {
      const parent =
        scored[Math.floor(Math.random() * Math.min(5, scored.length))]
          .genes;

      nextPopulation.push(
        parent.map((gene) =>
          Math.random() < 0.1
            ? {
                ...gene,
                day: days[Math.floor(Math.random() * days.length)],
                slotId:
                  usableSlots[
                    Math.floor(Math.random() * usableSlots.length)
                  ].id,
              }
            : gene
        )
      );
    }

    population = nextPopulation;
  }

  return buildGrids(
    best,
    teachers,
    classes,
    subjects,
    days,
    slots
  );
}