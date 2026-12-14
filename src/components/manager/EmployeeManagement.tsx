import React, { useMemo, useState } from 'react';
import { Check, Eye, UserCheck, Users, X } from 'lucide-react';
import { useMeetFlow } from '../../context/MeetFlowContext';
import { User } from '../../types';
import { formatReadableDate, isTaskOverdue } from '../../utils/dateUtils';
import { Avatar } from '../common/Avatar';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';

type EmployeeFilter = 'ALL' | 'PENDING' | 'APPROVED';

export const EmployeeManagement: React.FC = () => {
  const { state, currentUser, approveEmployee, rejectEmployee } = useMeetFlow();
  const [filter, setFilter] = useState<EmployeeFilter>('ALL');
  const [selectedEmp, setSelectedEmp] = useState<User | null>(null);

  if (!currentUser) return null;

  const companyEmployees = state.users.filter(
    (u) => u.companyId === currentUser.companyId && u.role === 'EMPLOYEE'
  );

  const pendingCount = companyEmployees.filter((e) => e.status === 'PENDING').length;
  const approvedCount = companyEmployees.filter((e) => e.status === 'APPROVED').length;

  const filteredEmployees = useMemo(() => {
    return companyEmployees.filter((emp) => {
      if (filter === 'PENDING' && emp.status !== 'PENDING') return false;
      if (filter === 'APPROVED' && emp.status !== 'APPROVED') return false;
      return true;
    });
  }, [companyEmployees, filter]);

  const selectedEmpTasks = selectedEmp
    ? state.tasks.filter((t) => t.assignedToId === selectedEmp.id)
    : [];

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-[22px] p-6 shadow-[0_12px_32px_rgba(17,8,45,0.16)] border border-[#EAE8F3]">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EAE8F3]">
          <div>
            <h2 className="font-display text-xl font-bold text-[#21113F]">
              Employee Directory &amp; Approvals
            </h2>
            <p className="text-sm text-[#6E6A85] mt-0.5">
              Review registration requests, approve team access, and monitor individual task progress.
            </p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter('ALL')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              filter === 'ALL'
                ? 'bg-[#4B19B8] text-white shadow-sm'
                : 'bg-[#F4F2FA] text-[#6E6A85] hover:text-[#21113F]'
            }`}
          >
            All Employees ({companyEmployees.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('PENDING')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              filter === 'PENDING'
                ? 'bg-[#4B19B8] text-white shadow-sm'
                : 'bg-[#F4F2FA] text-[#6E6A85] hover:text-[#21113F]'
            }`}
          >
            Pending Approvals ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('APPROVED')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              filter === 'APPROVED'
                ? 'bg-[#4B19B8] text-white shadow-sm'
                : 'bg-[#F4F2FA] text-[#6E6A85] hover:text-[#21113F]'
            }`}
          >
            Approved Employees ({approvedCount})
          </button>
        </div>

        {/* Table */}
        <div className="mt-5 overflow-x-auto">
          {filteredEmployees.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="w-10 h-10 text-[#A899D6] mx-auto mb-3" />
              <div className="font-display text-base font-bold text-[#21113F]">
                No employees match this view
              </div>
              <p className="text-sm text-[#6E6A85] mt-1">
                Try switching filters or invite employees to register.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-[#EAE8F3] text-xs font-semibold text-[#6E6A85]">
                  <th className="py-3 pr-4">Employee Name</th>
                  <th className="py-3 pr-4">Employee ID</th>
                  <th className="py-3 pr-4">Designation</th>
                  <th className="py-3 pr-4">Email</th>
                  <th className="py-3 pr-4">Registration Date</th>
                  <th className="py-3 pr-4">Account Status</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F1FA] text-sm">
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[#FAF9FE] transition-colors">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <Avatar src={emp.avatarUrl} name={emp.fullName} size="sm" />
                        <span className="font-semibold text-[#21113F] whitespace-nowrap">
                          {emp.fullName}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 font-mono-num text-xs text-[#4D4766] whitespace-nowrap">
                      {emp.employeeId || '—'}
                    </td>
                    <td className="py-3.5 pr-4 text-[#4D4766]">{emp.designation}</td>
                    <td className="py-3.5 pr-4 text-[#6E6A85]">{emp.companyEmail}</td>
                    <td className="py-3.5 pr-4 font-mono-num text-xs text-[#6E6A85] whitespace-nowrap">
                      {formatReadableDate(emp.registrationDate)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <StatusBadge status={emp.status} compact />
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center gap-2 justify-end">
                        {emp.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              onClick={() => approveEmployee(emp.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#20C55E] hover:bg-[#19AF51] text-white text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => rejectEmployee(emp.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedEmp(emp)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F2ECFF] hover:bg-[#E5DAFD] text-[#4B19B8] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Profile</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Employee Profile & Task Progress Modal */}
      <Modal
        open={Boolean(selectedEmp)}
        onClose={() => setSelectedEmp(null)}
        title={selectedEmp?.fullName || 'Employee Profile'}
        subtitle={selectedEmp ? `${selectedEmp.designation} · ${selectedEmp.employeeId}` : ''}
        maxWidth="xl"
      >
        {selectedEmp && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#FAFAFD] border border-[#EAE8F3]">
              <div className="flex items-center gap-4">
                <Avatar src={selectedEmp.avatarUrl} name={selectedEmp.fullName} size="lg" />
                <div>
                  <div className="font-display text-lg font-bold text-[#21113F]">
                    {selectedEmp.fullName}
                  </div>
                  <div className="text-sm text-[#6E6A85]">{selectedEmp.designation}</div>
                  <div className="text-xs text-[#6E6A85] mt-1">
                    {selectedEmp.companyEmail} · Joined {formatReadableDate(selectedEmp.registrationDate)}
                  </div>
                </div>
              </div>
              <StatusBadge status={selectedEmp.status} />
            </div>

            {selectedEmp.status === 'PENDING' && (
              <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#F3EEFF] border border-[#DFD2FA]">
                <div className="flex items-center gap-2 text-sm text-[#32146D] font-medium">
                  <UserCheck className="w-4 h-4 text-[#4B19B8]" />
                  <span>This employee is awaiting manager approval.</span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      approveEmployee(selectedEmp.id);
                      setSelectedEmp({ ...selectedEmp, status: 'APPROVED' });
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#20C55E] text-white text-xs font-semibold"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      rejectEmployee(selectedEmp.id);
                      setSelectedEmp({ ...selectedEmp, status: 'REJECTED' });
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] text-xs font-semibold"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            <div>
              <h3 className="font-display text-sm font-bold text-[#21113F] mb-3">
                Assigned Tasks Progress ({selectedEmpTasks.length})
              </h3>
              {selectedEmpTasks.length === 0 ? (
                <p className="text-sm text-[#6E6A85] py-4 text-center bg-[#FAFAFD] rounded-xl border border-[#EAE8F3]">
                  No tasks currently assigned to {selectedEmp.fullName}.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedEmpTasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-3.5 rounded-xl border border-[#EAE8F3] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#21113F] truncate">
                          {t.title}
                        </div>
                        <div className="text-xs text-[#6E6A85] mt-0.5">
                          Due {formatReadableDate(t.deadline)} · {t.priority} Priority
                        </div>
                      </div>
                      <StatusBadge status={isTaskOverdue(t) ? 'OVERDUE' : t.status} compact />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
