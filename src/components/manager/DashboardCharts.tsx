import React, { useState } from 'react';
import { Meeting, TaskItem, User } from '../../types';
import { isTaskOverdue } from '../../utils/dateUtils';

interface CompletionLineChartProps {
  tasks: TaskItem[];
}

function parseMeetingHours(m: Meeting): number {
  if (typeof m.durationMinutes === 'number' && m.durationMinutes > 0) {
    return m.durationMinutes / 60;
  }
  if (m.startTime && m.endTime) {
    const [sh, sm] = m.startTime.split(':').map(Number);
    const [eh, em] = m.endTime.split(':').map(Number);
    if (!Number.isNaN(sh) && !Number.isNaN(sm) && !Number.isNaN(eh) && !Number.isNaN(em)) {
      const diffMins = eh * 60 + em - (sh * 60 + sm);
      if (diffMins > 0) return diffMins / 60;
    }
  }
  return 0.5;
}

export const TaskCompletionLineChart: React.FC<CompletionLineChartProps> = ({ tasks }) => {
  const [range, setRange] = useState<'6M' | '3M'>('6M');
  const [hoveredIdx, setHoveredIdx] = useState<number>(5);

  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;

  const now = new Date();
  const allPoints = Array.from({ length: 6 }, (_, offset) => {
    const dt = new Date(now.getFullYear(), now.getMonth() - (5 - offset), 1);
    const ym = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const label = dt.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    const monthTitle = dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

    const assignedInMonth = tasks.filter(
      (t) => (t.assignedDate || '').slice(0, 7) === ym
    ).length;

    const completedInMonth = tasks.filter((t) => {
      if (t.status !== 'COMPLETED') return false;
      const compMonth = (t.updatedAt || t.assignedDate || '').slice(0, 7);
      return compMonth === ym;
    }).length;

    return {
      label,
      completed: completedInMonth,
      assigned: assignedInMonth,
      dateTip: monthTitle,
    };
  });

  const points = range === '6M' ? allPoints : allPoints.slice(3);
  const safeHover = Math.min(Math.max(0, hoveredIdx), points.length - 1);

  const width = 520;
  const height = 190;
  const padX = 28;
  const padY = 26;
  const peakValue = Math.max(
    4,
    ...points.map((p) => Math.max(p.completed, p.assigned))
  );
  const maxY = Math.ceil(peakValue / 4) * 4;
  const yTicks = [maxY * 0.25, maxY * 0.5, maxY * 0.75, maxY];

  const toCoord = (val: number, idx: number) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = height - padY - (Math.min(val, maxY) / maxY) * (height - padY * 2);
    return { x, y };
  };

  const buildSmoothPath = (vals: number[]) => {
    const coords = vals.map((v, i) => toCoord(v, i));
    if (coords.length === 0) return '';
    let d = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const cpX = (curr.x + next.x) / 2;
      d += ` C ${cpX} ${curr.y}, ${cpX} ${next.y}, ${next.x} ${next.y}`;
    }
    return d;
  };

  const completedPath = buildSmoothPath(points.map((p) => p.completed));
  const assignedPath = buildSmoothPath(points.map((p) => p.assigned));
  const activePoint = points[safeHover];
  const activeCoord = toCoord(activePoint.completed, safeHover);

  return (
    <div className="bg-white rounded-[20px] p-6 shadow-[0_10px_30px_rgba(17,8,45,0.14)] border border-[#EAE8F3] flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="font-display text-2xl sm:text-3xl font-bold text-[#21113F] tabular-nums">
            {tasks.length > 0
              ? `${Math.round((completedCount / tasks.length) * 100)}%`
              : '0%'}
          </div>
          <div className="text-xs font-medium text-[#6E6A85] mt-0.5">
            Task Completion Velocity
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-4 text-xs text-[#6E6A85]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4B19B8]" />
              Completed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#20C55E]" />
              Assigned
            </span>
          </div>

          <select
            aria-label="Task velocity timeframe"
            value={range}
            onChange={(e) => {
              const nextRange = e.target.value as '6M' | '3M';
              setRange(nextRange);
              setHoveredIdx(nextRange === '6M' ? 5 : 2);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#EAE8F3] bg-[#FAFAFD] text-xs font-medium text-[#4D4766] focus:outline-none focus:border-[#4B19B8]"
          >
            <option value="6M">6 months</option>
            <option value="3M">3 months</option>
          </select>
        </div>
      </div>

      <div className="relative mt-4">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[185px] overflow-visible">
          {yTicks.map((tick) => {
            const y = height - padY - (tick / maxY) * (height - padY * 2);
            return (
              <g key={tick}>
                <line
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="#F1EFF8"
                  strokeWidth="1"
                />
                <text
                  x={4}
                  y={y + 4}
                  fontSize="10"
                  fill="#9B96B0"
                  className="font-mono-num"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          <path
            d={assignedPath}
            fill="none"
            stroke="#20C55E"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d={completedPath}
            fill="none"
            stroke="#4B19B8"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {points.map((pt, idx) => {
            const c = toCoord(pt.completed, idx);
            const isSelected = idx === safeHover;
            return (
              <g
                key={pt.label}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onClick={() => setHoveredIdx(idx)}
              >
                <rect
                  x={c.x - 24}
                  y={0}
                  width={48}
                  height={height}
                  fill="transparent"
                />
                {isSelected && (
                  <>
                    <line
                      x1={c.x}
                      x2={c.x}
                      y1={padY}
                      y2={height - padY}
                      stroke="#DFD2FA"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r="5.5"
                      fill="#FFFFFF"
                      stroke="#4B19B8"
                      strokeWidth="3"
                    />
                  </>
                )}
                <text
                  x={c.x}
                  y={height - 4}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isSelected ? '700' : '500'}
                  fill={isSelected ? '#21113F' : '#8B85A1'}
                >
                  {pt.label}
                </text>
              </g>
            );
          })}

          <g
            transform={`translate(${Math.min(
              Math.max(activeCoord.x - 56, 24),
              width - 136
            )}, ${Math.max(activeCoord.y - 38, 2)})`}
          >
            <rect
              width="118"
              height="26"
              rx="8"
              fill="#FFFFFF"
              stroke="#EAE8F3"
              filter="drop-shadow(0 4px 10px rgba(33,17,63,0.12))"
            />
            <text x="10" y="16.5" fontSize="10" fill="#6E6A85" fontWeight="500">
              {activePoint.dateTip}
            </text>
            <text
              x="60"
              y="16.5"
              fontSize="10"
              fill="#21113F"
              fontWeight="700"
              className="font-mono-num"
            >
              {activePoint.completed} done
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};

interface WeeklyMeetingActivityProps {
  meetings: Meeting[];
}

export const WeeklyMeetingActivityChart: React.FC<WeeklyMeetingActivityProps> = ({
  meetings,
}) => {
  const [period, setPeriod] = useState<'week' | 'last'>('week');
  const [activeDay, setActiveDay] = useState<number | null>(null);

  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun..6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const currentMonday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + diffToMonday
  );
  const weekStart = new Date(
    currentMonday.getFullYear(),
    currentMonday.getMonth(),
    currentMonday.getDate() + (period === 'last' ? -7 : 0)
  );

  const dayLabels = ['M', 'T', 'W', 'Th', 'F', 'S'];
  const bars = dayLabels.map((day, idx) => {
    const target = new Date(
      weekStart.getFullYear(),
      weekStart.getMonth(),
      weekStart.getDate() + idx
    );
    const iso = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(target.getDate()).padStart(2, '0')}`;

    const hours = meetings
      .filter((m) => m.date === iso && m.status !== 'CANCELLED')
      .reduce((acc, m) => acc + parseMeetingHours(m), 0);

    return { day, hours };
  });

  const maxH = Math.max(2, ...bars.map((b) => Math.ceil(b.hours)));

  return (
    <div className="bg-white rounded-[20px] p-6 shadow-[0_10px_30px_rgba(17,8,45,0.14)] border border-[#EAE8F3] flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="font-display text-base font-bold text-[#21113F]">
          Meeting Activity
        </h3>
        <select
          aria-label="Meeting activity period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as 'week' | 'last')}
          className="px-2.5 py-1 rounded-lg border border-[#EAE8F3] bg-[#FAFAFD] text-xs font-medium text-[#4D4766] focus:outline-none"
        >
          <option value="week">This week</option>
          <option value="last">Last week</option>
        </select>
      </div>

      <div className="flex items-end justify-between gap-3 h-[145px] pt-5 px-2">
        {bars.map((b, idx) => {
          const pct = b.hours > 0 ? Math.max(8, Math.round((b.hours / maxH) * 100)) : 0;
          const isHovered = activeDay === idx;
          return (
            <div
              key={b.day}
              onMouseEnter={() => setActiveDay(idx)}
              onMouseLeave={() => setActiveDay(null)}
              className="flex-1 flex flex-col items-center h-full justify-end gap-2 group cursor-pointer"
            >
              <div className="text-[10px] font-mono-num font-semibold text-[#4B19B8] h-4">
                {isHovered ? `${b.hours.toFixed(1)}h` : ''}
              </div>
              <div className="w-full max-w-[16px] h-[100px] bg-[#F4F2FA] rounded-full flex items-end overflow-hidden">
                <div
                  className="w-full rounded-full transition-all duration-200"
                  style={{
                    height: `${pct}%`,
                    background: 'linear-gradient(180deg, #4B19B8 0%, #9E7DF7 100%)',
                  }}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#6E6A85]">{b.day}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface TaskStatusDonutProps {
  tasks: TaskItem[];
}

export const TaskStatusDonutChart: React.FC<TaskStatusDonutProps> = ({ tasks }) => {
  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
  const inProgress = tasks.filter(
    (t) => t.status === 'IN_PROGRESS' && !isTaskOverdue(t)
  ).length;
  const overdue = tasks.filter(isTaskOverdue).length;
  const pending = Math.max(0, tasks.length - completed - inProgress - overdue);

  const total = Math.max(1, tasks.length);
  const outerPct = Math.round(((completed + inProgress) / total) * 100);
  const innerPct = Math.round((completed / total) * 100);

  const outerRadius = 46;
  const innerRadius = 31;
  const outerCirc = 2 * Math.PI * outerRadius;
  const innerCirc = 2 * Math.PI * innerRadius;

  return (
    <div className="bg-white rounded-[20px] p-6 shadow-[0_10px_30px_rgba(17,8,45,0.14)] border border-[#EAE8F3] flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="font-display text-base font-bold text-[#21113F]">
          Task Status Distribution
        </h3>
        <span className="text-xs font-medium text-[#6E6A85] tabular-nums">
          {tasks.length} total
        </span>
      </div>

      <div className="flex items-center justify-between gap-4 my-auto">
        {/* Concentric Dual Ring Donut matching reference image */}
        <div className="relative w-[124px] h-[124px] shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle
              cx="60"
              cy="60"
              r={outerRadius}
              fill="none"
              stroke="#EFEBF9"
              strokeWidth="11"
            />
            <circle
              cx="60"
              cy="60"
              r={outerRadius}
              fill="none"
              stroke="#4B19B8"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={`${(outerPct / 100) * outerCirc} ${outerCirc}`}
            />
            <circle
              cx="60"
              cy="60"
              r={innerRadius}
              fill="none"
              stroke="#E9F9EF"
              strokeWidth="10"
            />
            <circle
              cx="60"
              cy="60"
              r={innerRadius}
              fill="none"
              stroke="#20C55E"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${(innerPct / 100) * innerCirc} ${innerCirc}`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-lg font-bold text-[#21113F] tabular-nums">
              {innerPct}%
            </span>
            <span className="text-[10px] text-[#6E6A85]">Done</span>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-[#4D4766]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#20C55E]" />
              Completed
            </span>
            <span className="font-bold text-[#21113F] tabular-nums">{completed}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-[#4D4766]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4B19B8]" />
              In Progress
            </span>
            <span className="font-bold text-[#21113F] tabular-nums">{inProgress}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-[#4D4766]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#A899D6]" />
              Pending
            </span>
            <span className="font-bold text-[#21113F] tabular-nums">{pending}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-[#4D4766]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
              Overdue
            </span>
            <span className="font-bold text-[#DC2626] tabular-nums">{overdue}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface EmployeeProductivityProps {
  employees: User[];
  tasks: TaskItem[];
}

export const EmployeeProductivityChart: React.FC<EmployeeProductivityProps> = ({
  employees,
  tasks,
}) => {
  const approved = employees.filter((e) => e.status === 'APPROVED');

  return (
    <div className="bg-white rounded-[20px] p-6 shadow-[0_10px_30px_rgba(17,8,45,0.14)] border border-[#EAE8F3] flex flex-col justify-between h-full">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#21113F]">
            Employee Productivity
          </h3>
          <p className="text-xs text-[#6E6A85]">Completed vs assigned tasks</p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#6E6A85]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#20C55E]" />
            Done
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#4B19B8]" />
            Active
          </span>
        </div>
      </div>

      {approved.length === 0 ? (
        <p className="text-sm text-[#6E6A85] py-6 text-center">
          No approved employees yet.
        </p>
      ) : (
        <div className="space-y-3.5">
          {approved.slice(0, 4).map((emp) => {
            const empTasks = tasks.filter((t) => t.assignedToId === emp.id);
            const done = empTasks.filter((t) => t.status === 'COMPLETED').length;
            const total = Math.max(1, empTasks.length);
            const donePct = Math.round((done / total) * 100);
            const activePct = empTasks.length === 0 ? 0 : 100 - donePct;

            return (
              <div key={emp.id}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#21113F] truncate pr-2">
                    {emp.fullName}
                  </span>
                  <span className="text-[#6E6A85] font-mono-num shrink-0">
                    {done}/{empTasks.length} tasks
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#F3F1FA] overflow-hidden flex">
                  <div
                    className="h-full bg-[#20C55E] transition-all duration-300"
                    style={{ width: `${donePct}%` }}
                  />
                  <div
                    className="h-full bg-[#4B19B8] transition-all duration-300"
                    style={{ width: `${activePct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface EmployeeWorkloadProps {
  employees: User[];
  tasks: TaskItem[];
}

function getTaskDaysGiven(task: TaskItem): number {
  if (!task.assignedDate || !task.deadline) return 1;
  const start = new Date(`${task.assignedDate}T00:00:00`).getTime();
  const end = new Date(`${task.deadline}T00:00:00`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  return Math.max(1, Math.round((end - start) / 86400000));
}

export const EmployeeWorkloadChart: React.FC<EmployeeWorkloadProps> = ({
  employees,
  tasks,
}) => {
  const approved = employees.filter((e) => e.status === 'APPROVED');

  const workloadRows = approved
    .map((emp) => {
      const empTasks = tasks.filter((t) => t.assignedToId === emp.id);
      const activeTasks = empTasks.filter((t) => t.status !== 'COMPLETED');
      const completedCount = empTasks.filter((t) => t.status === 'COMPLETED').length;

      const totalDaysGiven = activeTasks.reduce(
        (sum, t) => sum + getTaskDaysGiven(t),
        0
      );
      const avgDaysGiven =
        activeTasks.length > 0
          ? Math.round((totalDaysGiven / activeTasks.length) * 10) / 10
          : 0;

      // Higher task count and fewer days given per task increase workload pressure
      const loadUnits = activeTasks.reduce(
        (sum, t) => sum + Math.min(1.6, 7 / Math.max(1, getTaskDaysGiven(t))),
        0
      );

      const workloadPct =
        activeTasks.length === 0
          ? 0
          : Math.min(100, Math.max(12, Math.round((loadUnits / 4) * 100)));

      let level: 'Available' | 'Light' | 'Balanced' | 'Heavy' = 'Available';
      let barColor = '#20C55E';
      let badgeClass = 'bg-[#E9F9EF] text-[#15803D]';

      if (activeTasks.length > 0) {
        if (workloadPct >= 75) {
          level = 'Heavy';
          barColor = '#DC2626';
          badgeClass = 'bg-[#FEF2F2] text-[#DC2626]';
        } else if (workloadPct >= 40) {
          level = 'Balanced';
          barColor = '#4B19B8';
          badgeClass = 'bg-[#F2ECFF] text-[#4B19B8]';
        } else {
          level = 'Light';
          barColor = '#20C55E';
          badgeClass = 'bg-[#E9F9EF] text-[#15803D]';
        }
      }

      return {
        emp,
        activeCount: activeTasks.length,
        completedCount,
        totalDaysGiven,
        avgDaysGiven,
        workloadPct,
        level,
        barColor,
        badgeClass,
      };
    })
    .sort((a, b) => b.workloadPct - a.workloadPct || b.activeCount - a.activeCount);

  return (
    <div className="bg-white rounded-[18px] sm:rounded-[20px] p-4 sm:p-5 lg:p-6 shadow-[0_10px_28px_rgba(17,8,45,0.14)] border border-[#EAE8F3] flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
        <div>
          <h3 className="font-display text-base font-bold text-[#21113F]">
            Employee Workload
          </h3>
          <p className="text-xs text-[#6E6A85] mt-0.5">
            Analyzed by active tasks &amp; days given
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#6E6A85]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#20C55E]" />
            Light
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#4B19B8]" />
            Balanced
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
            Heavy
          </span>
        </div>
      </div>

      {workloadRows.length === 0 ? (
        <div className="py-8 text-center my-auto">
          <p className="text-sm font-semibold text-[#21113F]">
            No approved employees yet
          </p>
          <p className="text-xs text-[#6E6A85] mt-1 max-w-xs mx-auto">
            Approve employees and assign tasks to view team workload balance.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1 my-auto">
          {workloadRows.map((row) => (
            <div
              key={row.emp.id}
              className="p-3 rounded-xl bg-[#FAFAFD] border border-[#EAE8F3]"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#21113F] truncate">
                    {row.emp.fullName}
                  </div>
                  <div className="text-[11px] text-[#6E6A85] truncate">
                    {row.emp.designation}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 ${row.badgeClass}`}
                >
                  {row.level}
                </span>
              </div>

              <div className="w-full h-2 rounded-full bg-[#EFEBF9] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${row.workloadPct}%`,
                    backgroundColor: row.barColor,
                  }}
                />
              </div>

              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] text-[#6E6A85] font-mono-num">
                <span>
                  <strong className="text-[#21113F]">{row.activeCount}</strong> active task
                  {row.activeCount === 1 ? '' : 's'}
                  {row.completedCount > 0 ? ` · ${row.completedCount} done` : ''}
                </span>
                <span>
                  {row.activeCount > 0
                    ? `${row.totalDaysGiven}d total · ${row.avgDaysGiven}d avg`
                    : '0 days allocated'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
