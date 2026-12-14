import { AIAnalysisReport, AIExtractedTask, Meeting, TaskPriority, Transcript, User } from '../types';
import { addDaysISO, getNowTimestamp } from './dateUtils';

export function simulateAIAnalysis(
  meeting: Meeting,
  transcript: Transcript,
  companyEmployees: User[]
): AIAnalysisReport {
  const approvedEmployees = companyEmployees.filter(
    (u) => u.role === 'EMPLOYEE' && u.status === 'APPROVED'
  );
  const participantPool = approvedEmployees.filter((e) =>
    meeting.participantIds.includes(e.id)
  );
  const fallbackPool = participantPool.length > 0 ? participantPool : approvedEmployees;

  const lines = transcript.content
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const actionKeywords = [
    'will',
    'need to',
    'please',
    'by ',
    'build',
    'design',
    'implement',
    'review',
    'finalize',
    'audit',
    'deploy',
    'update',
    'prepare',
    'create',
    'fix',
  ];

  const extractedTasks: AIExtractedTask[] = [];
  const discussionPoints: string[] = [];
  const decisionsMade: string[] = [];

  lines.forEach((line, idx) => {
    const cleanLine = line.replace(/^\[[^\]]+\]\s*/, '');
    const colonIdx = cleanLine.indexOf(':');
    const speaker = colonIdx > 0 ? cleanLine.slice(0, colonIdx).trim() : '';
    const spokenText = colonIdx > 0 ? cleanLine.slice(colonIdx + 1).trim() : cleanLine;

    const lower = spokenText.toLowerCase();

    if (
      lower.includes('approved') ||
      lower.includes('agreed') ||
      lower.includes('lock') ||
      lower.includes('decided') ||
      lower.includes('target')
    ) {
      decisionsMade.push(spokenText);
    } else if (spokenText.length > 25 && discussionPoints.length < 4) {
      discussionPoints.push(spokenText);
    }

    const hasActionIntent = actionKeywords.some((kw) => lower.includes(kw));
    if (hasActionIntent && extractedTasks.length < 5) {
      // Match mentioned employee or speaker
      const matchedEmployee =
        fallbackPool.find(
          (emp) =>
            lower.includes(emp.fullName.split(' ')[0].toLowerCase()) ||
            speaker.toLowerCase() === emp.fullName.toLowerCase()
        ) || fallbackPool[idx % Math.max(1, fallbackPool.length)];

      if (matchedEmployee) {
        const priority: TaskPriority =
          lower.includes('priority') ||
          lower.includes('blocker') ||
          lower.includes('critical') ||
          lower.includes('urgent') ||
          lower.includes('top')
            ? 'HIGH'
            : lower.includes('optional') || lower.includes('minor')
            ? 'LOW'
            : 'MEDIUM';

        const shortTitle =
          spokenText.length > 58
            ? spokenText
                .replace(/^(please|we should|i will|let's|once [^,]+,)\s+/i, '')
                .slice(0, 56)
                .trim() + '...'
            : spokenText;

        extractedTasks.push({
          id: `ai-task-${Date.now()}-${idx}`,
          meetingId: meeting.id,
          title: shortTitle.charAt(0).toUpperCase() + shortTitle.slice(1),
          description: spokenText,
          suggestedEmployeeId: matchedEmployee.id,
          priority,
          suggestedDeadline: addDaysISO(4 + extractedTasks.length * 2),
          meetingReference: meeting.title,
          approved: false,
          assigned: false,
        });
      }
    }
  });

  if (discussionPoints.length === 0) {
    discussionPoints.push(
      `Reviewed ${meeting.title} agenda items with ${fallbackPool.length} team participant(s).`,
      'Aligned on execution milestones and clear ownership across engineering and design.'
    );
  }

  if (decisionsMade.length === 0) {
    decisionsMade.push(
      `Proceed with action items discussed during ${meeting.title} under manager review.`,
      'Track all approved deliverables inside MeetFlow Tasks with explicit deadlines.'
    );
  }

  if (extractedTasks.length === 0 && fallbackPool.length > 0) {
    extractedTasks.push({
      id: `ai-task-${Date.now()}-default-1`,
      meetingId: meeting.id,
      title: `Execute follow-up deliverable from ${meeting.title}`,
      description:
        meeting.notes ||
        `Follow up on key objectives outlined in "${meeting.title}" and report status.`,
      suggestedEmployeeId: fallbackPool[0].id,
      priority: 'HIGH',
      suggestedDeadline: addDaysISO(5),
      meetingReference: meeting.title,
      approved: false,
      assigned: false,
    });
    if (fallbackPool.length > 1) {
      extractedTasks.push({
        id: `ai-task-${Date.now()}-default-2`,
        meetingId: meeting.id,
        title: `Review and validate QA checklist for ${meeting.title}`,
        description: `Perform stakeholder validation and document readiness checklist following ${meeting.title}.`,
        suggestedEmployeeId: fallbackPool[1].id,
        priority: 'MEDIUM',
        suggestedDeadline: addDaysISO(7),
        meetingReference: meeting.title,
        approved: false,
        assigned: false,
      });
    }
  }

  return {
    id: `ai-rep-${Date.now()}`,
    meetingId: meeting.id,
    companyId: meeting.companyId,
    generatedAt: getNowTimestamp(),
    summary: `AI meeting summary for "${meeting.title}": Identified ${decisionsMade.length} key decision(s) and ${extractedTasks.length} actionable task candidate(s) requiring manager review before assignment.`,
    discussionPoints: discussionPoints.slice(0, 4),
    decisionsMade: decisionsMade.slice(0, 4),
    suggestedTasks: extractedTasks,
  };
}
