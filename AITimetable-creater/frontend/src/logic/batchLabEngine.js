/**
 * batchLabEngine.js
 * Assigns each class's lab subject to one batch containing the full class.
 */

import { runIntegratedEngine } from "./integratedEngine.js";

export function runBatchLabEngine({
  classes,
  subjects,
  rooms,
  staff,
  days,
  slots,
}) {
  // Keep the main timetable from creating additional split lab batches.
  const fullResult = runIntegratedEngine({
    teachers: staff,
    classes,
    subjects,
    rooms,
    days,
    slots,
    batchLabEnabled: false,
  });

  // Lunch and breaks are never teaching periods.
  const usableSlots = slots.filter(
    (slot) => !slot.isLunch && !slot.isBreak
  );

  const labRooms = [...rooms]
    .filter((room) => room.isLab)
    .sort((a, b) => (b.capacity || 0) - (a.capacity || 0));

  const labSubjects = subjects.filter((subject) => subject.isLab);
  const allocations = [];
  const conflicts = [];

  const teacherBusy = {};
  const roomBusy = {};
  const classBusy = {};

  const markBusy = (teacherId, roomId, classKey, day, slotIds) => {
    slotIds.forEach((slotId) => {
      if (teacherId) {
        teacherBusy[`${teacherId}|${day}|${slotId}`] = true;
      }

      if (roomId) {
        roomBusy[`${roomId}|${day}|${slotId}`] = true;
      }

      classBusy[`${classKey}|${day}|${slotId}`] = true;
    });
  };

  const isFree = (teacherId, roomId, classKey, day, slotIds) =>
    slotIds.every(
      (slotId) =>
        (!teacherId || !teacherBusy[`${teacherId}|${day}|${slotId}`]) &&
        (!roomId || !roomBusy[`${roomId}|${day}|${slotId}`]) &&
        !classBusy[`${classKey}|${day}|${slotId}`]
    );

  // Find the requested number of teaching periods, skipping lunch and breaks.
  const findTeachingSlots = (
    day,
    teacherId,
    roomId,
    classKey,
    numberOfSlots
  ) => {
    const blockLength = Math.min(numberOfSlots, usableSlots.length);

    for (
      let startIndex = 0;
      startIndex <= usableSlots.length - blockLength;
      startIndex++
    ) {
      const block = usableSlots.slice(
        startIndex,
        startIndex + blockLength
      );
      const slotIds = block.map((slot) => slot.id);

      if (isFree(teacherId, roomId, classKey, day, slotIds)) {
        return { block, slotIds };
      }
    }

    return null;
  };

  for (const subject of labSubjects) {
    const classItem = classes.find(
      (item) => item.id === subject.classId
    );
    if (!classItem) continue;

    const teacher = staff.find(
      (item) => item.id === subject.teacherId
    );
    const classSize = classItem.capacity || 60;

    const availableRooms =
      labRooms.length > 0
        ? labRooms
        : [
            {
              id: null,
              name: "Lab (unassigned)",
              capacity: classSize,
              isLab: true,
            },
          ];

    const selectedRoom = availableRooms[0];

    if (
      selectedRoom.capacity &&
      selectedRoom.capacity < classSize
    ) {
      conflicts.push(
        `${classItem.name} — ${subject.name}: one batch has ${classSize} students, but the largest lab room holds ${selectedRoom.capacity}.`
      );
    }

    const labHours = subject.hoursPerWeek || 4;
    const batch = {
      batchIndex: 1,
      label: `One Batch (${classSize})`,
      studentCount: classSize,
      classId: classItem.id,
      className: classItem.name,
      subjectId: subject.id,
      subjectName: subject.name,
      teacherId: subject.teacherId,
      teacherName: teacher?.name || "TBA",
      sessions: [],
    };

    const availableDays = teacher?.availability?.length
      ? days.filter((day) => teacher.availability.includes(day))
      : days;

    let sessionAssigned = false;

    for (const day of availableDays) {
      if (sessionAssigned) break;

      for (const room of availableRooms) {
        const classKey = `${classItem.id}_one_batch`;
        const allocation = findTeachingSlots(
          day,
          subject.teacherId,
          room.id,
          classKey,
          labHours
        );

        if (!allocation) continue;

        markBusy(
          subject.teacherId,
          room.id,
          classKey,
          day,
          allocation.slotIds
        );

        batch.sessions.push({
          day,
          slotIds: allocation.slotIds,
          slotLabels: allocation.block.map((slot) => slot.label),
          startTime: allocation.block[0].start,
          endTime: allocation.block[allocation.block.length - 1].end,
          roomId: room.id,
          roomName: room.name,
          totalHours: labHours,
        });

        sessionAssigned = true;
        break;
      }
    }

    if (!sessionAssigned) {
      conflicts.push(
        `${classItem.name} — ${subject.name} — One Batch: no available ${labHours}-period lab session could be assigned.`
      );
    }

    allocations.push(batch);
  }

  const timetablePatch = {};

  for (const batch of allocations) {
    const key = `${batch.classId}_batch1`;
    if (!timetablePatch[key]) timetablePatch[key] = {};

    for (const session of batch.sessions) {
      if (!timetablePatch[key][session.day]) {
        timetablePatch[key][session.day] = {};
      }

      session.slotIds.forEach((slotId, index) => {
        timetablePatch[key][session.day][slotId] = {
          subject: `${batch.subjectName} (${batch.label})`,
          teacherId: batch.teacherId,
          teacherName: batch.teacherName,
          roomId: session.roomId,
          roomName: session.roomName,
          isLab: true,
          isBatch: true,
          batchLabel: batch.label,
          batchIndex: 1,
          studentCount: batch.studentCount,
          hourIndex: index + 1,
          totalHours: session.totalHours,
          isLunch: false,
          isBreak: false,
        };
      });
    }
  }

  return {
    allocations,
    conflicts,
    timetablePatch,
    fullResult,
  };
}