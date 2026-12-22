export type UserRole = 'admin' | 'assistant' | 'parent';

export type SectionId =
  | 'adminOverview'
  | 'duties'
  | 'annualPlan'
  | 'selfEducation'
  | 'studentProfile'
  | 'correctionalClasses'
  | 'supportTeam'
  | 'teamMeetings'
  | 'schedule'
  | 'attendance'
  | 'diary'
  | 'dynamics'
  | 'socialEmotional'
  | 'parentWork'
  | 'notes';

export type SelfEducationCategory = 'publishing' | 'courses' | 'webinars' | 'literature';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

export type AttendanceStatus =
  | 'present'
  | 'absent_illness'
  | 'absent_family'
  | 'absent_other'
  | 'partial';

export type MaterialMastery = 'good' | 'mild' | 'moderate' | 'severe' | '';

export type SkillLevel = 'mastered' | 'partial' | 'not_mastered' | '';

export interface AssistantInfo {
  id: string;
  fullName: string;
  email: string;
  schoolName: string;
  institutionName?: string;
  educationLevel?: string;
  academicYear: string;
}

export interface AnnualPlanItem {
  id: string;
  order: number;
  content: string;
  deadline: string;
  completed: boolean;
}

export interface SelfEducationItem {
  id: string;
  category: SelfEducationCategory;
  title: string;
  date: string;
  details: string;
}

export interface ManagedUser {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  studentIds: string[];
  institutionName?: string;
  educationLevel?: string;
  academicYear?: string;
  createdAt?: string;
}

export interface StudentProfile {
  id: string;
  assistantId: string;
  parentUid?: string;
  parentUids?: string[];
  parentEmail?: string;
  fullName: string;
  birthDate: string;
  grade: string;
  classTeacher: string;
  assistantName: string;
  ircConclusionNumber: string;
  ircConclusionDate: string;
  difficultyCategory: string;
  supportLevel: string;
}

export interface CorrectionalClass {
  id: string;
  title: string;
  specialistRole: string;
  specialistName: string;
  schedule: string;
  location: string;
}

export interface SupportTeamMember {
  id: string;
  order: number;
  fullName: string;
  position: string;
}

export interface TeamMeeting {
  id: string;
  order: number;
  content: string;
  dateLabel: string;
}

export interface ScheduleLessonSlot {
  subject: string;
  teacher: string;
  adaptationType: 'none' | 'adaptation' | 'modification' | 'both';
}

export type WeeklySchedule = Record<DayKey, Record<number, ScheduleLessonSlot>>;

export interface AttendanceRecord {
  date: string; // YYYY-MM-DD
  semester: 1 | 2;
  status: AttendanceStatus;
  missedLessons: number;
  note: string;
}

export interface LessonObservation {
  lessonNumber: number; // 1..6
  subject: string;
  topic: string;
  taskContent: string[]; // ['adapted', 'modified']
  behavior: string[];
  learningActivity: string[];
  mastery: MaterialMastery;
  teacherInteraction: string[];
  assistantInteraction: string[];
  peerInteraction: string[];
  comment: string;
}

export interface DiaryDayRecord {
  date: string; // YYYY-MM-DD
  lessons: Record<number, LessonObservation>;
  daySummary: string;
  updatedAt?: string;
}

export interface DynamicsSphereRow {
  sphereKey: string;
  goal: string;
  expectedResults: string;
  achievedLevel: string;
}

export type DynamicsData = {
  1: Record<string, DynamicsSphereRow>;
  2: Record<string, DynamicsSphereRow>;
};

export type SocialEmotionalRatings = Record<string, SkillLevel>;

export interface ParentWorkItem {
  id: string;
  order: number;
  date: string;
  activityType: string;
  topic: string;
}

export interface PrivateNote {
  id: string;
  date: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface StudentJournalBundle {
  profile: StudentProfile;
  correctionalClasses: CorrectionalClass[];
  supportTeam: SupportTeamMember[];
  teamMeetings: TeamMeeting[];
  schedule: WeeklySchedule;
  attendance: Record<string, AttendanceRecord>; // keyed by YYYY-MM-DD
  diary: Record<string, DiaryDayRecord>; // keyed by YYYY-MM-DD
  dynamics: DynamicsData;
  socialEmotional: SocialEmotionalRatings;
  parentWork: ParentWorkItem[];
  notes: PrivateNote[];
}

export interface AssistantJournalData {
  assistant: AssistantInfo;
  annualPlan: AnnualPlanItem[];
  selfEducation: SelfEducationItem[];
}

export interface AppDataset {
  assistants: Record<string, AssistantJournalData>;
  students: Record<string, StudentJournalBundle>;
  users: ManagedUser[];
}
