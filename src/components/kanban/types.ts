export type TaskStatusType =
  | "PENDING_VALIDATION"
  | "BACKLOG"
  | "TODO"
  | "IN_PROGRESS"
  | "IN_REVIEW"
  | "DONE"
  | "REJECTED";

export type TaskPriorityType = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface TaskItem {
  id: string;
  code: string;
  internId: string;
  mentorId: string;
  createdBy: string;
  title: string;
  description: string | null;
  category: string;
  status: TaskStatusType;
  priority: TaskPriorityType;
  colorHex: string;
  isAdHoc: boolean;
  rejectionNotes: string | null;
  progressNotes: string | null;
  dueDate: string | null;
  estimatedHours: string | number | null;
  actualHours: string | number | null;
  validatedAt: string | null;
  createdAt: string;
  intern: {
    id: string;
    userId: string;
    mentorId: string;
    status: string;
    user: { id: string; fullName: string; email: string };
    candidate: { division: string };
  };
  mentor: { id: string; fullName: string; email: string };
  creator: { id: string; fullName: string; email: string; role: string };
  validator?: { id: string; fullName: string; email: string } | null;
}

export interface InternOption {
  id: string;
  fullName: string;
  division: string;
  mentorName: string;
}
