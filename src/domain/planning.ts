export type PlanningType = 'saving' | 'dream' | 'plan';
export type PlanStatus = 'planned' | 'progress' | 'done';

export interface PlanningItem {
  id: string;
  type: PlanningType;
  title: string;
  targetAmount?: number;
  savedAmount?: number;
  targetDate?: string;
  status?: PlanStatus;
  note?: string;
}
