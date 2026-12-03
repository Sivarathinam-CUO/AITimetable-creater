import React, { useState, useMemo } from "react";
import {
  C,
  card,
  btn,
  ghostBtn,
  tag,
  thStyle,
  tdStyle,
} from "../styles/theme";
import { Heading } from "./Common";
import { runBatchLabEngine } from "../logic/batchLabEngine";
import { subjectColor } from "../logic/utils";
import { supabase, mapTimetable } from "../api/supabase";

const LAB_HOURS = 3;

export function BatchLabPage({
  classes,
  subjects,
  rooms,
  staff,
  days,
  slots,
  result,
  setResult,
  show,
}) {
  const [enabled, setEnabled] = useState(false);
  const [allocation, setAllocation] = useState(null);
  const [running, setRunning] = useState(false);
  const [approved, setApproved] = useState(false);

  const labSubjects = subjects.filter((subject) => subject.isLab);
  const labRooms = rooms.filter((room) => room.isLab);

  const preview = useMemo(() => {
    const largestLab = [...labRooms].sort(
      (a, b) => (b.capacity || 0) - (a.capacity || 0)
    )[0];

    return labSubjects.map((subject) => {
      const classItem = classes.find(
        (item) => item.id === subject.classId
      );
      const teacher = staff.find(
        (item) => item.id === subject.teacherId
      );
      const classSize = classItem?.capacity || 60;

      return {
        subjectName: subject.name,
        className: classItem?.name || "?",
        teacherName: teacher?.name || "TBA",
        classSize,
        labCapacity: largestLab?.capacity || 30,
        numberOfBatches: 1,
        batchSize: classSize,
        sessionsPerWeek: 1,
        labName: largestLab?.name || "No lab room",
      };
    });
  }, [labSubjects, classes, staff, labRooms]);

  const hasRoomCapacityConflict = preview.some(
    (item) => item.labCapacity < item.classSize
  );

  const generate = () => {
    if (labSubjects.length === 0) {
      show("No lab subjects found. Mark subjects as lab first.", "error");
      return;
    }

    if (labRooms.length === 0) {
      show("No lab rooms configured. Add rooms and mark them as Lab.", "error");
      return;
    }

    setRunning(true);
    setApproved(false);
    setAllocation(null);

    try {
      // Tell the lab engine to schedule each lab as a three-hour session.
      const threeHourSubjects = subjects.map((subject) =>
        subject.isLab
          ? { ...subject, hoursPerWeek: LAB_HOURS }
          : subject
      );

      const generated = runBatchLabEngine({
        classes,
        subjects: threeHourSubjects,
        rooms,
        staff,
        days,
        slots,
      });

      setAllocation(generated);

      if (generated.conflicts.length > 0) {
        show(
          `${generated.conflicts.length} conflict(s) detected. Review below.`,
          "error"
        );
      } else {
        show("One-batch, three-hour lab allocation generated!", "success");
      }
    } catch (error) {
      show(error.message || "Could not generate the lab allocation.", "error");
    } finally {
      setRunning(false);
    }
  };

  const approve = async () => {
    if (!allocation) return;

    try {
      const fullResult = allocation.fullResult;
      const timetableData =
        fullResult?.timetable || allocation.timetablePatch;
      const teacherView = fullResult?.teacherView || {};
      const utilization = fullResult?.utilization || {};
      const batchMeta = fullResult?.batchMeta || {};

      const { data, error } = await supabase
        .from("timetables")
        .insert({
          timetable_data: timetableData,
          teacher_view: teacherView,
          utilization,
          violations: allocation.conflicts || [],
          conflicts: allocation.conflicts?.length || 0,
          algorithm: "integrated-batch",
        })
        .select()
        .single();

      if (error) throw error;

      setApproved(true);

      if (setResult && data) {
        setResult({
          ...mapTimetable(data),
          batchMeta,
        });
      }

      show("One-batch, three-hour lab allocation approved and saved!", "success");
    } catch (error) {
      show(error.message || "Could not save the lab allocation.", "error");
    }
  };

  return (
    <div>
      <Heading sub="One full-class batch for each three-hour lab">
        Batch Lab Allocation
      </Heading>

      <div
        style={card({
          borderTop: `3px solid ${C.indigo}`,
          marginBottom: 20,
        })}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h3
              style={{
                margin: "0 0 6px",
                fontSize: 15,
                fontWeight: 700,
                color: C.text,
              }}
            >
              One-Batch Lab Mode
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: C.textMd }}>
              Each lab subject is assigned to one batch containing the full
              class for three hours.
              {!enabled && " Enable this mode to configure the allocation."}
            </p>
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              cursor: "pointer",
              userSelect: "none",
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: enabled ? C.indigo : C.textSm,
              }}
            >
              {enabled ? "Enabled" : "Disabled"}
            </span>

            <div
              onClick={() => {
                setEnabled((current) => !current);
                setAllocation(null);
                setApproved(false);
              }}
              style={{
                width: 44,
                height: 24,
                borderRadius: 12,
                background: enabled ? C.indigo : C.bg3,
                border: `1.5px solid ${
                  enabled ? C.indigoBd : C.border
                }`,
                position: "relative",
                transition: "all .2s",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 3,
                  left: enabled ? 22 : 3,
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  background: "#fff",
                  transition: "left .2s",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                }}
              />
            </div>
          </label>
        </div>
      </div>

      {enabled && (
        <>
          <div style={card()}>
            <h3
              style={{
                margin: "0 0 16px",
                fontSize: 14,
                fontWeight: 700,
                color: C.text,
              }}
            >
              Lab Subject Overview
            </h3>

            {labSubjects.length === 0 ? (
              <div
                style={{
                  color: C.textSm,
                  fontSize: 13,
                  padding: "12px 0",
                }}
              >
                No lab subjects found. Go to Subjects and mark subjects as
                “Lab”.
              </div>
            ) : labRooms.length === 0 ? (
              <div
                style={{
                  color: C.amber,
                  fontSize: 13,
                  padding: "12px 0",
                }}
              >
                No lab rooms configured. Go to Rooms and add rooms marked as
                “Lab”.
              </div>
            ) : (
              <>
                <div className="table-scroll">
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                    }}
                  >
                    <thead>
                      <tr>
                        {[
                          "Class",
                          "Lab Subject",
                          "Teacher",
                          "Class Size",
                          "Lab Room",
                          "Lab Capacity",
                          "Batches",
                          "Batch Size",
                          "Sessions/Week",
                        ].map((heading) => (
                          <th key={heading} style={thStyle}>
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {preview.map((item, index) => (
                        <tr
                          key={`${item.className}-${item.subjectName}-${index}`}
                        >
                          <td style={tdStyle}>
                            <b>{item.className}</b>
                          </td>

                          <td style={tdStyle}>
                            <span style={tag(subjectColor(item.subjectName))}>
                              {item.subjectName}
                            </span>
                          </td>

                          <td style={tdStyle}>{item.teacherName}</td>
                          <td style={tdStyle}>{item.classSize} students</td>
                          <td style={tdStyle}>{item.labName}</td>

                          <td
                            style={{
                              ...tdStyle,
                              color:
                                item.labCapacity < item.classSize
                                  ? C.red
                                  : C.text,
                              fontWeight:
                                item.labCapacity < item.classSize
                                  ? 700
                                  : 400,
                            }}
                          >
                            {item.labCapacity} seats
                          </td>

                          <td
                            style={{
                              ...tdStyle,
                              fontWeight: 700,
                              color: C.indigo,
                            }}
                          >
                            1 batch
                          </td>

                          <td style={tdStyle}>{item.batchSize} students</td>
                          <td style={tdStyle}>
                            {item.sessionsPerWeek} × {LAB_HOURS}h
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {hasRoomCapacityConflict && (
                  <p
                    style={{
                      margin: "12px 0 0",
                      color: C.red,
                      fontSize: 12,
                    }}
                  >
                    Some lab rooms have fewer seats than the full class size.
                    The page will show one batch, but those rooms cannot seat
                    the entire class.
                  </p>
                )}
              </>
            )}
          </div>

          {labSubjects.length > 0 && labRooms.length > 0 && (
            <div
              style={{
                display: "flex",
                gap: 12,
                marginBottom: 20,
                flexWrap: "wrap",
              }}
            >
              <button
                style={{
                  ...btn(C.indigo),
                  padding: "10px 24px",
                  fontSize: 14,
                }}
                onClick={generate}
                disabled={running}
              >
                {running
                  ? "⏳ Generating..."
                  : "⚡ Generate One-Batch Allocation"}
              </button>

              {allocation && !approved && (
                <button
                  style={{
                    ...btn(C.green),
                    padding: "10px 24px",
                    fontSize: 14,
                  }}
                  onClick={approve}
                >
                  ✓ Approve & Save
                </button>
              )}

              {allocation && (
                <button
                  style={{
                    ...ghostBtn(),
                    padding: "10px 24px",
                    fontSize: 14,
                  }}
                  onClick={() => {
                    setAllocation(null);
                    setApproved(false);
                  }}
                >
                  Reset
                </button>
              )}
            </div>
          )}

          {approved && (
            <div
              style={{
                background: C.greenLt,
                border: `1.5px solid ${C.greenBd}`,
                borderRadius: 10,
                padding: "12px 18px",
                marginBottom: 20,
                fontSize: 13,
                color: C.green,
                fontWeight: 600,
              }}
            >
              ✓ One-batch, three-hour lab allocation approved and saved.
            </div>
          )}

          {allocation?.conflicts?.length > 0 && (
            <div style={card({ borderTop: `3px solid ${C.red}` })}>
              <h3
                style={{
                  margin: "0 0 12px",
                  color: C.red,
                  fontSize: 14,
                  fontWeight: 700,
                }}
              >
                ⚠ Conflicts ({allocation.conflicts.length})
              </h3>

              {allocation.conflicts.map((conflict, index) => (
                <div
                  key={index}
                  style={{
                    fontSize: 12,
                    color: C.red,
                    padding: "6px 10px",
                    background: C.redLt,
                    borderRadius: 6,
                    marginBottom: 6,
                    border: `1px solid ${C.redBd}`,
                  }}
                >
                  {conflict}
                </div>
              ))}

              <p
                style={{
                  fontSize: 12,
                  color: C.textSm,
                  marginTop: 10,
                }}
              >
                Check room capacity, teacher availability, and available lab
                periods.
              </p>
            </div>
          )}

          {allocation?.allocations?.length > 0 && (
            <div style={card()}>
              <h3
                style={{
                  margin: "0 0 16px",
                  fontSize: 14,
                  fontWeight: 700,
                  color: C.text,
                }}
              >
                Generated One-Batch Allocation
              </h3>

              {Object.entries(
                allocation.allocations.reduce((groups, batch) => {
                  const key = `${batch.className} — ${batch.subjectName}`;
                  if (!groups[key]) groups[key] = [];
                  groups[key].push(batch);
                  return groups;
                }, {})
              ).map(([groupKey, batches]) => (
                <div key={groupKey} style={{ marginBottom: 24 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 10,
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <h4
                      style={{
                        margin: 0,
                        fontSize: 13,
                        fontWeight: 700,
                        color: C.indigo,
                      }}
                    >
                      {groupKey}
                    </h4>

                    <span
                      style={{
                        fontSize: 11,
                        color: C.textSm,
                        background: C.bg2,
                        padding: "3px 10px",
                        borderRadius: 20,
                        border: `1px solid ${C.border}`,
                      }}
                    >
                      1 batch ·{" "}
                      {batches.reduce(
                        (total, batch) => total + batch.studentCount,
                        0
                      )}{" "}
                      students
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))",
                      gap: 12,
                    }}
                  >
                    {batches.map((batch) => (
                      <div
                        key={`${batch.classId}-${batch.subjectId}-${batch.batchIndex}`}
                        style={{
                          border: `1.5px solid ${C.indigoBd}`,
                          borderRadius: 12,
                          overflow: "hidden",
                          background: C.bg1,
                          boxShadow: "0 1px 4px rgba(67,56,202,.08)",
                        }}
                      >
                        <div
                          style={{
                            background: C.indigoLt,
                            padding: "10px 14px",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 700,
                              fontSize: 14,
                              color: C.indigo,
                            }}
                          >
                            {batch.label}
                          </span>

                          <span
                            style={{
                              fontSize: 11,
                              background: C.indigo,
                              color: "#fff",
                              padding: "2px 8px",
                              borderRadius: 20,
                            }}
                          >
                            {batch.studentCount} students
                          </span>
                        </div>

                        <div style={{ padding: "12px 14px" }}>
                          <div
                            style={{
                              fontSize: 12,
                              color: C.textMd,
                              marginBottom: 6,
                            }}
                          >
                            <b>Teacher:</b> {batch.teacherName}
                          </div>

                          {batch.sessions.length === 0 ? (
                            <div style={{ fontSize: 12, color: C.red }}>
                              No session assigned
                            </div>
                          ) : (
                            batch.sessions.map((session, index) => (
                              <div
                                key={index}
                                style={{
                                  fontSize: 12,
                                  background: C.bg2,
                                  borderRadius: 8,
                                  padding: "8px 10px",
                                  marginBottom: 6,
                                  border: `1px solid ${C.border}`,
                                }}
                              >
                                <div
                                  style={{
                                    fontWeight: 700,
                                    color: C.text,
                                  }}
                                >
                                  📅 {session.day}
                                </div>
                                <div
                                  style={{
                                    color: C.textMd,
                                    marginTop: 2,
                                  }}
                                >
                                  🕒 {session.startTime} – {session.endTime} (
                                  {session.totalHours} teaching hours)
                                </div>
                                <div style={{ color: C.textMd }}>
                                  🏛 {session.roomName}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <h4
                style={{
                  margin: "20px 0 12px",
                  fontSize: 13,
                  fontWeight: 700,
                  color: C.text,
                }}
              >
                Weekly Batch Timetable
              </h4>

              <div className="table-scroll">
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    minWidth: 600,
                  }}
                >
                  <thead>
                    <tr>
                      <th style={thStyle}>Batch</th>
                      <th style={thStyle}>Class</th>
                      <th style={thStyle}>Subject</th>
                      {days.map((day) => (
                        <th key={day} style={thStyle}>
                          {day.slice(0, 3)}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {allocation.allocations.map((batch) => (
                      <tr key={`${batch.classId}_${batch.batchIndex}`}>
                        <td
                          style={{
                            ...tdStyle,
                            fontWeight: 700,
                            color: C.indigo,
                          }}
                        >
                          {batch.label}
                        </td>

                        <td style={tdStyle}>{batch.className}</td>

                        <td style={tdStyle}>
                          <span style={tag(subjectColor(batch.subjectName))}>
                            {batch.subjectName}
                          </span>
                        </td>

                        {days.map((day) => {
                          const session = batch.sessions.find(
                            (item) => item.day === day
                          );

                          return (
                            <td
                              key={day}
                              style={{
                                ...tdStyle,
                                background: session ? "#FAF5FF" : C.bg2,
                                border: `1px solid ${
                                  session ? "#DDD6FE" : C.border
                                }`,
                              }}
                            >
                              {session ? (
                                <div>
                                  <div
                                    style={{
                                      fontSize: 11,
                                      fontWeight: 700,
                                      color: "#7C3AED",
                                    }}
                                  >
                                    🔬 Lab ({session.totalHours}h)
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 10,
                                      color: C.textSm,
                                    }}
                                  >
                                    {session.startTime}–{session.endTime}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: 10,
                                      color: C.textSm,
                                    }}
                                  >
                                    {session.roomName}
                                  </div>
                                </div>
                              ) : (
                                <span
                                  style={{
                                    color: C.textSm,
                                    fontSize: 11,
                                  }}
                                >
                                  —
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {!enabled && (
        <div
          style={card({
            background: C.bg2,
            border: `1.5px dashed ${C.border}`,
          })}
        >
          <div
            style={{
              textAlign: "center",
              padding: "24px 0",
              color: C.textSm,
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 12 }}>⚗</div>
            <p
              style={{
                fontSize: 14,
                margin: "0 0 8px",
                color: C.textMd,
                fontWeight: 600,
              }}
            >
              One-Batch Lab Mode is disabled
            </p>
            <p style={{ fontSize: 13, margin: 0 }}>
              Enable above to assign each class as one full batch with a
              three-hour lab.
              <br />
              Regular timetable generation is unaffected when this is off.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}