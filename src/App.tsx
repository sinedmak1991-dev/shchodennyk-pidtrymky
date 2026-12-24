import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  BookHeart,
  Check,
  ChevronDown,
  Download,
  Info,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  auth,
  formatFirebaseAuthError,
  resetPasswordByEmail,
  signOutFirebase,
} from './firebase';
import { JOURNAL_SECTIONS, ROLE_LABELS } from './data/constants';
import { DEMO_DATASET } from './data/mockData';
import {
  createEmptyStudentBundle,
  createManagedUserFs,
  deleteAnnualPlanItemFs,
  deleteCorrectionalClassFs,
  deleteManagedUserFs,
  deleteParentWorkFs,
  deletePrivateNoteFs,
  deleteSelfEducationItemFs,
  deleteStudentFs,
  deleteSupportTeamMemberFs,
  deleteTeamMeetingFs,
  ensureUserProfileInFirestore,
  generateSafeId,
  loadFirestoreDataset,
  PRIVACY_ACCEPTED_STORAGE_KEY,
  saveAnnualPlanItemFs,
  saveAttendanceFs,
  saveCorrectionalClassFs,
  saveDiaryDayFs,
  saveDynamicsFs,
  saveParentWorkFs,
  savePrivateNoteFs,
  saveScheduleDayFs,
  saveSelfEducationItemFs,
  saveSocialEmotionalFs,
  saveStudentProfileFs,
  saveSupportTeamMemberFs,
  saveTeamMeetingFs,
  updateManagedUserProfileFs,
} from './services/journalService';
import type {
  AnnualPlanItem,
  AppDataset,
  AttendanceRecord,
  CorrectionalClass,
  DayKey,
  DiaryDayRecord,
  DynamicsSphereRow,
  ManagedUser,
  ParentWorkItem,
  PrivateNote,
  ScheduleLessonSlot,
  SectionId,
  SelfEducationItem,
  SocialEmotionalRatings,
  StudentJournalBundle,
  StudentProfile,
  SupportTeamMember,
  TeamMeeting,
  UserRole,
} from './types/journal';
import type {
  CreateUserPayload,
  UpdateUserPayload,
} from './components/sections/AdminOverviewSection';

import { LoginScreen } from './components/LoginScreen';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ThemeAppearancePanel } from './components/ThemeAppearancePanel';
import { filterDiaryDaysInPeriod, type PdfReportPeriod } from './utils/pdfReportPeriod';

// Lazy-loaded journal sections & modals (not loaded on the initial login screen)
const ObservationDiarySection = lazy(() =>
  import('./components/sections/ObservationDiarySection').then((m) => ({
    default: m.ObservationDiarySection,
  }))
);
const AttendanceSection = lazy(() =>
  import('./components/sections/AttendanceSection').then((m) => ({
    default: m.AttendanceSection,
  }))
);
const ScheduleSection = lazy(() =>
  import('./components/sections/ScheduleSection').then((m) => ({
    default: m.ScheduleSection,
  }))
);
const DynamicsSection = lazy(() =>
  import('./components/sections/DynamicsSection').then((m) => ({
    default: m.DynamicsSection,
  }))
);
const SocialEmotionalSection = lazy(() =>
  import('./components/sections/SocialEmotionalSection').then((m) => ({
    default: m.SocialEmotionalSection,
  }))
);
const StudentProfileSection = lazy(() =>
  import('./components/sections/StudentProfileSection').then((m) => ({
    default: m.StudentProfileSection,
  }))
);
const AnnualPlanSection = lazy(() =>
  import('./components/sections/AssistantSections').then((m) => ({
    default: m.AnnualPlanSection,
  }))
);
const DutiesSection = lazy(() =>
  import('./components/sections/AssistantSections').then((m) => ({
    default: m.DutiesSection,
  }))
);
const SelfEducationSection = lazy(() =>
  import('./components/sections/AssistantSections').then((m) => ({
    default: m.SelfEducationSection,
  }))
);
const CorrectionalClassesSection = lazy(() =>
  import('./components/sections/StudentTablesSections').then((m) => ({
    default: m.CorrectionalClassesSection,
  }))
);
const ParentWorkSection = lazy(() =>
  import('./components/sections/StudentTablesSections').then((m) => ({
    default: m.ParentWorkSection,
  }))
);
const SupportTeamSection = lazy(() =>
  import('./components/sections/StudentTablesSections').then((m) => ({
    default: m.SupportTeamSection,
  }))
);
const TeamMeetingsSection = lazy(() =>
  import('./components/sections/StudentTablesSections').then((m) => ({
    default: m.TeamMeetingsSection,
  }))
);
const NotesSection = lazy(() =>
  import('./components/sections/NotesSection').then((m) => ({
    default: m.NotesSection,
  }))
);
const AdminOverviewSection = lazy(() =>
  import('./components/sections/AdminOverviewSection').then((m) => ({
    default: m.AdminOverviewSection,
  }))
);
const PrintJournalView = lazy(() =>
  import('./components/PrintJournalView').then((m) => ({
    default: m.PrintJournalView,
  }))
);
const AddStudentModal = lazy(() =>
  import('./components/AddStudentModal').then((m) => ({
    default: m.AddStudentModal,
  }))
);
const DeleteStudentModal = lazy(() =>
  import('./components/DeleteStudentModal').then((m) => ({
    default: m.DeleteStudentModal,
  }))
);
const PdfReportModal = lazy(() =>
  import('./components/PdfReportModal').then((m) => ({
    default: m.PdfReportModal,
  }))
);
const AboutProjectModal = lazy(() =>
  import('./components/AboutProjectModal').then((m) => ({
    default: m.AboutProjectModal,
  }))
);
const PrivacyPolicyModal = lazy(() =>
  import('./components/PrivacyPolicyModal').then((m) => ({
    default: m.PrivacyPolicyModal,
  }))
);
import {
  ACCENT_STORAGE_KEY,
  applyThemeToDocument,
  FONT_STORAGE_KEY,
  loadStoredAccent,
  loadStoredFont,
  loadStoredScale,
  loadStoredThemeMode,
  SCALE_STORAGE_KEY,
  THEME_STORAGE_KEY,
  type AccentKey,
  type FontKey,
  type ScaleKey,
  type ThemeMode,
} from './data/theme';

const DEMO_STORAGE_KEY = 'inclusive_journal_demo_v2';
const SIDEBAR_STORAGE_KEY = 'inclusive_journal_sidebar_open';
const SIDEBAR_WIDTH_STORAGE_KEY = 'sidebar_width';
const SIDEBAR_DEFAULT_WIDTH = 300;
const SIDEBAR_MIN_WIDTH = 240;
const SIDEBAR_MAX_WIDTH = 420;

function isDemoEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.includes('aistudio.google.com') ||
    host.includes('googleusercontent.com') ||
    host.includes('webcontainer') ||
    (host.endsWith('.run.app') && (host.startsWith('ais-dev-') || host.startsWith('ais-pre-')))
  );
}

const ALLOW_DEMO_MODE = isDemoEnvironment();

function loadInitialDemoDataset(): AppDataset {
  if (!ALLOW_DEMO_MODE) {
    return { assistants: {}, students: {}, users: [] };
  }
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDataset;
      if (parsed && parsed.assistants && parsed.students && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return structuredClone(DEMO_DATASET);
}

const NAV_GROUPS: {
  id: 'admin' | 'daily' | 'student' | 'evaluation' | 'assistant';
  label: string;
}[] = [
  { id: 'admin', label: 'Адміністрування' },
  { id: 'daily', label: 'Щоденна робота' },
  { id: 'student', label: 'Відомості та супровід' },
  { id: 'evaluation', label: 'Оцінювання та взаємодія' },
  { id: 'assistant', label: 'Документація асистента' },
];

function getDefaultSectionForRole(role: UserRole): SectionId {
  return role === 'admin' ? 'adminOverview' : 'diary';
}

export default function App() {
  // Theme mode, accent, font & interface scale state
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadStoredThemeMode());
  const [accent, setAccent] = useState<AccentKey>(() => loadStoredAccent());
  const [font, setFont] = useState<FontKey>(() => loadStoredFont());
  const [scale, setScale] = useState<ScaleKey>(() => loadStoredScale());

  useEffect(() => {
    applyThemeToDocument(themeMode, accent, font, scale);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
      window.localStorage.setItem(ACCENT_STORAGE_KEY, accent);
      window.localStorage.setItem(FONT_STORAGE_KEY, font);
      window.localStorage.setItem(SCALE_STORAGE_KEY, String(scale));
    } catch {
      // ignore storage errors
    }
  }, [themeMode, accent, font, scale]);

  // Auth & Mode state:
  // 'demo' = interactive demo mode (ONLY allowed in Google AI Studio preview / localhost)
  // 'firebase' = real Firebase Email/Password auth mode (mandatory on production domains)
  const [mode, setMode] = useState<'demo' | 'firebase'>(() =>
    ALLOW_DEMO_MODE ? 'demo' : 'firebase'
  );
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [pdfExporting, setPdfExporting] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!pdfNotice) return;
    const timer = window.setTimeout(() => setPdfNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [pdfNotice]);

  // Active role & cloud profile display name
  // Defense-in-depth: production hosts & authenticated Firebase sessions are strictly locked to 'firebase' mode
  const effectiveMode: 'demo' | 'firebase' =
    !ALLOW_DEMO_MODE || firebaseUser ? 'firebase' : mode;
  const [demoRole, setDemoRole] = useState<UserRole>('assistant');
  const [cloudRole, setCloudRole] = useState<UserRole>('assistant');
  const [cloudDisplayName, setCloudDisplayName] = useState<string>('');
  const [cloudStudentIds, setCloudStudentIds] = useState<string[]>([]);
  const activeRole: UserRole = effectiveMode === 'firebase' ? cloudRole : demoRole;

  // Data state
  const [demoDataset, setDemoDataset] = useState<AppDataset>(() => loadInitialDemoDataset());
  const [cloudDataset, setCloudDataset] = useState<AppDataset>({
    assistants: {},
    students: {},
    users: [],
  });

  const dataset = effectiveMode === 'firebase' ? cloudDataset : demoDataset;

  // Persist demo dataset changes to localStorage only in unauthenticated preview/local demo mode
  useEffect(() => {
    if (ALLOW_DEMO_MODE && effectiveMode === 'demo') {
      try {
        window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoDataset));
      } catch {
        // ignore quota errors
      }
    }
  }, [demoDataset, effectiveMode]);

  // Track active auth session to prevent stale async Firestore loads after sign-out
  const authSessionRef = useRef(0);

  // Listen to Firebase Email/Password auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      const sessionId = ++authSessionRef.current;
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setMode('firebase');
        setCloudLoading(true);
        setCloudError(null);
        try {
          const profile = await ensureUserProfileInFirestore(
            user.uid,
            user.email || '',
            user.displayName || ''
          );
          if (authSessionRef.current !== sessionId) return;
          setCloudRole(profile.role);
          setActiveSection(getDefaultSectionForRole(profile.role));
          setCloudDisplayName(profile.displayName);
          setCloudStudentIds(profile.studentIds);
          const loaded = await loadFirestoreDataset(
            user.uid,
            profile.role,
            user.email || '',
            profile.displayName || ROLE_LABELS[profile.role],
            profile.studentIds
          );
          if (authSessionRef.current !== sessionId) return;
          setCloudDataset(loaded);
        } catch (err) {
          if (authSessionRef.current !== sessionId) return;
          setCloudError(
            err instanceof Error
              ? err.message
              : 'Не вдалося завантажити дані з Firebase Firestore.'
          );
        } finally {
          if (authSessionRef.current === sessionId) {
            setCloudLoading(false);
          }
        }
      } else {
        setCloudLoading(false);
        setCloudDisplayName('');
        setCloudRole('assistant');
        setCloudStudentIds([]);
        setCloudDataset({ assistants: {}, students: {}, users: [] });
        setActiveSection(null);
      }
    });
    return () => {
      authSessionRef.current += 1;
      unsub();
    };
  }, []);

  // Determine current assistant ID & visible students for active role
  const activeAssistantId = useMemo(() => {
    if (effectiveMode === 'firebase' && firebaseUser) {
      return firebaseUser.uid;
    }
    return 'asst-1';
  }, [effectiveMode, firebaseUser]);

  const visibleStudents = useMemo(() => {
    const all = Object.values(dataset.students);
    if (activeRole === 'admin') return all;
    if (activeRole === 'assistant') {
      return all.filter((s) => s.profile.assistantId === activeAssistantId);
    }
    // Parent sees strictly their own linked child/children
    if (effectiveMode === 'demo') {
      const demoParent = dataset.users.find((u) => u.uid === 'demo-parent-1');
      if (demoParent && demoParent.studentIds.length > 0) {
        return all.filter((s) => demoParent.studentIds.includes(s.profile.id));
      }
      const child = dataset.students['stu-1'];
      return child ? [child] : [];
    }
    const uid = firebaseUser?.uid;
    if (!uid) return [];
    return all.filter(
      (s) =>
        s.profile.parentUid === uid ||
        (s.profile.parentUids || []).includes(uid) ||
        cloudStudentIds.includes(s.profile.id)
    );
  }, [
    dataset.students,
    dataset.users,
    activeRole,
    activeAssistantId,
    effectiveMode,
    firebaseUser,
    cloudStudentIds,
  ]);

  const [selectedStudentId, setSelectedStudentId] = useState<string>('stu-1');
  const [selectedSection, setActiveSection] = useState<SectionId | null>(null);
  const activeSection: SectionId = selectedSection ?? getDefaultSectionForRole(activeRole);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState<boolean>(() => {
    try {
      const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (stored === 'false') return false;
      if (stored === 'true') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    try {
      const parsed = parseInt(window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY) || '', 10);
      if (!Number.isNaN(parsed)) {
        return Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, parsed));
      }
    } catch {
      // ignore storage errors
    }
    return SIDEBAR_DEFAULT_WIDTH;
  });
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [studentPendingDelete, setStudentPendingDelete] = useState<StudentJournalBundle | null>(null);
  const [deletingStudent, setDeletingStudent] = useState(false);
  const [deleteStudentError, setDeleteStudentError] = useState<string | null>(null);
  const [pdfModalStudent, setPdfModalStudent] = useState<StudentJournalBundle | null>(null);
  const [diarySelectedDate, setDiarySelectedDate] = useState<string>('');
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(desktopSidebarOpen));
    } catch {
      // ignore storage errors
    }
  }, [desktopSidebarOpen]);

  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-width', `${sidebarWidth}px`);
    try {
      window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(sidebarWidth));
    } catch {
      // ignore storage errors
    }
  }, [sidebarWidth]);

  useEffect(() => {
    if (!isResizingSidebar) return;

    document.body.classList.add('select-none', 'cursor-col-resize');

    const handleMouseMove = (event: MouseEvent) => {
      const clamped = Math.min(
        SIDEBAR_MAX_WIDTH,
        Math.max(SIDEBAR_MIN_WIDTH, Math.round(event.clientX))
      );
      setSidebarWidth(clamped);
    };

    const stopResizing = () => {
      setIsResizingSidebar(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', stopResizing);
    window.addEventListener('blur', stopResizing);

    return () => {
      document.body.classList.remove('select-none', 'cursor-col-resize');
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', stopResizing);
      window.removeEventListener('blur', stopResizing);
    };
  }, [isResizingSidebar]);

  // Keep selectedStudentId valid for current role
  useEffect(() => {
    if (visibleStudents.length === 0) {
      setSelectedStudentId('');
    } else if (!visibleStudents.some((s) => s.profile.id === selectedStudentId)) {
      setSelectedStudentId(visibleStudents[0].profile.id);
    }
  }, [visibleStudents, selectedStudentId]);

  // Enforce strict section visibility per role (parents can NEVER remain on hidden sections)
  const allowedSections = useMemo(
    () => JOURNAL_SECTIONS.filter((sec) => sec.roles.includes(activeRole)),
    [activeRole]
  );

  useEffect(() => {
    if (selectedSection !== null && !allowedSections.some((s) => s.id === selectedSection)) {
      setActiveSection(getDefaultSectionForRole(activeRole));
    }
  }, [allowedSections, selectedSection, activeRole]);

  const selectedStudent = selectedStudentId ? dataset.students[selectedStudentId] || null : null;

  const currentAssistantIdForDocs =
    activeRole === 'admin'
      ? selectedStudent?.profile.assistantId ||
        Object.keys(dataset.assistants)[0] ||
        activeAssistantId ||
        ''
      : selectedStudent?.profile.assistantId ||
        activeAssistantId ||
        Object.keys(dataset.assistants)[0] ||
        '';

  const currentAssistantData = dataset.assistants[currentAssistantIdForDocs];
  const isReadOnly = activeRole === 'parent';
  const canExportPdf = activeRole === 'admin' || activeRole === 'assistant';
  const canExportBackup = activeRole === 'admin';
  const canDeleteStudent = activeRole === 'admin' || activeRole === 'assistant';

  const updateDatasetState = (updater: (prev: AppDataset) => AppDataset) => {
    if (effectiveMode === 'firebase') {
      setCloudDataset(updater);
    } else {
      setDemoDataset(updater);
    }
  };

  const runCloudWrite = async (task: () => Promise<void>, fallbackMessage: string) => {
    if (effectiveMode !== 'firebase') return;
    setCloudError(null);
    try {
      await task();
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : fallbackMessage;
      setCloudError(msg);
      throw err;
    }
  };

  // ============================================================================
  // ADMIN USER MANAGEMENT HANDLERS (Demo + Secondary Firebase App)
  // ============================================================================

  const handleCreateManagedUser = async (payload: CreateUserPayload): Promise<ManagedUser> => {
    if (effectiveMode === 'firebase') {
      try {
        const created = await createManagedUserFs(payload);
        updateDatasetState((prev) => {
          const nextStudents = { ...prev.students };
          for (const stuId of created.studentIds) {
            const stu = nextStudents[stuId];
            if (!stu) continue;
            if (created.role === 'parent') {
              const parentUids = Array.from(
                new Set([...(stu.profile.parentUids || []), created.uid])
              );
              nextStudents[stuId] = {
                ...stu,
                profile: {
                  ...stu.profile,
                  parentUid: created.uid,
                  parentUids,
                  parentEmail: created.email,
                },
              };
            } else if (created.role === 'assistant') {
              nextStudents[stuId] = {
                ...stu,
                profile: {
                  ...stu.profile,
                  assistantId: created.uid,
                  assistantName: created.fullName,
                },
              };
            }
          }
          const nextAssistants = { ...prev.assistants };
          if (created.role === 'assistant') {
            nextAssistants[created.uid] = {
              assistant: {
                id: created.uid,
                fullName: created.fullName,
                email: created.email,
                schoolName: created.institutionName || '',
                institutionName: created.institutionName || '',
                educationLevel: created.educationLevel || '',
                academicYear: created.academicYear || '2026–2027 н.р.',
              },
              annualPlan: [],
              selfEducation: [],
            };
          }
          return {
            ...prev,
            users: [created, ...prev.users],
            assistants: nextAssistants,
            students: nextStudents,
          };
        });
        return created;
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
    }

    // Demo mode user creation
    const newUid = generateSafeId(payload.role === 'assistant' ? 'asst' : 'parent');
    const created: ManagedUser = {
      uid: newUid,
      fullName: payload.fullName,
      email: payload.email,
      role: payload.role,
      studentIds: payload.studentIds,
      institutionName: payload.institutionName || '',
      educationLevel: payload.educationLevel || '',
      academicYear: payload.academicYear || '',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    updateDatasetState((prev) => {
      const nextStudents = { ...prev.students };
      for (const stuId of created.studentIds) {
        const stu = nextStudents[stuId];
        if (!stu) continue;
        if (created.role === 'parent') {
          const parentUids = Array.from(new Set([...(stu.profile.parentUids || []), created.uid]));
          nextStudents[stuId] = {
            ...stu,
            profile: {
              ...stu.profile,
              parentUid: created.uid,
              parentUids,
              parentEmail: created.email,
            },
          };
        } else {
          nextStudents[stuId] = {
            ...stu,
            profile: {
              ...stu.profile,
              assistantId: created.uid,
              assistantName: created.fullName,
            },
          };
        }
      }

      const nextAssistants = { ...prev.assistants };
      if (created.role === 'assistant') {
        nextAssistants[created.uid] = {
          assistant: {
            id: created.uid,
            fullName: created.fullName,
            email: created.email,
            schoolName: created.institutionName || '',
            institutionName: created.institutionName || '',
            educationLevel: created.educationLevel || '',
            academicYear: created.academicYear || '2026–2027 н.р.',
          },
          annualPlan: [],
          selfEducation: [],
        };
      }

      return {
        ...prev,
        users: [created, ...prev.users],
        assistants: nextAssistants,
        students: nextStudents,
      };
    });

    return created;
  };

  const handleUpdateManagedUserProfile = async (
    user: ManagedUser,
    updates: UpdateUserPayload
  ) => {
    const cleanName = updates.fullName.trim();
    const nextRole = updates.role;
    const nextStudentIds = nextRole === 'admin' ? [] : updates.studentIds;
    const cleanInstitution = (updates.institutionName || '').trim();
    const cleanEducationLevel = (updates.educationLevel || '').trim();
    const cleanAcademicYear = (updates.academicYear || '').trim();

    if (effectiveMode === 'firebase') {
      await updateManagedUserProfileFs(user, {
        fullName: cleanName,
        role: nextRole,
        studentIds: nextStudentIds,
        institutionName: cleanInstitution,
        educationLevel: cleanEducationLevel,
        academicYear: cleanAcademicYear,
      });
    }

    // Immediately sync Sidebar profile name if the signed-in user edited their own profile
    if (effectiveMode === 'firebase' && firebaseUser && user.uid === firebaseUser.uid) {
      setCloudDisplayName(cleanName);
    }

    updateDatasetState((prev) => {
      const nextUsers = prev.users.map((u) =>
        u.uid === user.uid
          ? {
              ...u,
              fullName: cleanName,
              role: nextRole,
              studentIds: nextStudentIds,
              institutionName: cleanInstitution,
              educationLevel: cleanEducationLevel,
              academicYear: cleanAcademicYear,
            }
          : u
      );

      const nextAssistants = { ...prev.assistants };
      if (nextRole === 'assistant') {
        const existingAsst = nextAssistants[user.uid];
        if (existingAsst) {
          nextAssistants[user.uid] = {
            ...existingAsst,
            assistant: {
              ...existingAsst.assistant,
              fullName: cleanName,
              schoolName: cleanInstitution,
              institutionName: cleanInstitution,
              educationLevel: cleanEducationLevel,
              academicYear: cleanAcademicYear || existingAsst.assistant.academicYear || '2026–2027 н.р.',
            },
          };
        } else {
          nextAssistants[user.uid] = {
            assistant: {
              id: user.uid,
              fullName: cleanName,
              email: user.email,
              schoolName: cleanInstitution,
              institutionName: cleanInstitution,
              educationLevel: cleanEducationLevel,
              academicYear: cleanAcademicYear || '2026–2027 н.р.',
            },
            annualPlan: [],
            selfEducation: [],
          };
        }
      }

      const nextStudents = { ...prev.students };
      Object.keys(nextStudents).forEach((stuId) => {
        const stu = nextStudents[stuId];
        const isAssignedNow = nextStudentIds.includes(stuId);
        let nextProfile = { ...stu.profile };
        let changed = false;

        // Clean up old parent links if removed or role changed from parent
        if (user.role === 'parent' && (nextRole !== 'parent' || !isAssignedNow)) {
          const filtered = (nextProfile.parentUids || []).filter((id) => id !== user.uid);
          if (
            filtered.length !== (nextProfile.parentUids || []).length ||
            nextProfile.parentUid === user.uid
          ) {
            nextProfile = {
              ...nextProfile,
              parentUids: filtered,
              parentUid:
                nextProfile.parentUid === user.uid ? filtered[0] || '' : nextProfile.parentUid,
            };
            changed = true;
          }
        }

        // Apply current parent link
        if (nextRole === 'parent' && isAssignedNow) {
          const parentUids = Array.from(new Set([...(nextProfile.parentUids || []), user.uid]));
          nextProfile = {
            ...nextProfile,
            parentUids,
            parentUid: user.uid,
            parentEmail: user.email,
          };
          changed = true;
        }

        // Apply current assistant link & updated assistantName
        if (nextRole === 'assistant' && isAssignedNow) {
          nextProfile = {
            ...nextProfile,
            assistantId: user.uid,
            assistantName: cleanName,
          };
          changed = true;
        } else if (nextProfile.assistantId === user.uid && nextRole === 'assistant') {
          nextProfile = {
            ...nextProfile,
            assistantName: cleanName,
          };
          changed = true;
        }

        if (changed) {
          nextStudents[stuId] = { ...stu, profile: nextProfile };
        }
      });

      return {
        ...prev,
        users: nextUsers,
        assistants: nextAssistants,
        students: nextStudents,
      };
    });
  };

  const handleResetUserPassword = async (email: string) => {
    if (effectiveMode === 'firebase') {
      try {
        await resetPasswordByEmail(email);
      } catch (err) {
        throw new Error(formatFirebaseAuthError(err));
      }
    }
  };

  const handleDeleteManagedUser = async (user: ManagedUser) => {
    const currentUid = effectiveMode === 'firebase' ? firebaseUser?.uid : 'demo-admin-1';
    if (currentUid && user.uid === currentUid) {
      throw new Error('Не можна видалити власний обліковий запис.');
    }

    const linkedStudentIds = Object.values(dataset.students)
      .filter(
        (stu) =>
          stu.profile.parentUid === user.uid ||
          (stu.profile.parentUids || []).includes(user.uid)
      )
      .map((stu) => stu.profile.id);

    if (effectiveMode === 'firebase') {
      try {
        await deleteManagedUserFs(user, linkedStudentIds);
      } catch (err) {
        const raw = err instanceof Error ? err.message : '';
        if (raw.toLowerCase().includes('permission-denied') || raw.toLowerCase().includes('missing or insufficient permissions')) {
          throw new Error(
            'Недостатньо прав (permission-denied) для видалення цього облікового запису.'
          );
        }
        throw new Error('Не вдалося видалити обліковий запис у Firestore. Спробуйте ще раз.');
      }
    }

    updateDatasetState((prev) => {
      const nextUsers = prev.users.filter((u) => u.uid !== user.uid);
      const nextStudents = { ...prev.students };

      if (user.role === 'parent') {
        Object.keys(nextStudents).forEach((stuId) => {
          const stu = nextStudents[stuId];
          const existingParentUids = stu.profile.parentUids || [];
          const hasUidInArray = existingParentUids.includes(user.uid);
          const isPrimaryParent = stu.profile.parentUid === user.uid;
          if (!hasUidInArray && !isPrimaryParent) return;

          const filtered = existingParentUids.filter((id) => id !== user.uid);
          const nextPrimaryParentUid = isPrimaryParent ? filtered[0] || '' : stu.profile.parentUid;
          const nextParentEmail =
            isPrimaryParent &&
            (stu.profile.parentEmail || '').toLowerCase() === (user.email || '').toLowerCase()
              ? ''
              : stu.profile.parentEmail;

          nextStudents[stuId] = {
            ...stu,
            profile: {
              ...stu.profile,
              parentUids: filtered,
              parentUid: nextPrimaryParentUid,
              parentEmail: nextParentEmail,
            },
          };
        });
      }

      return {
        ...prev,
        users: nextUsers,
        students: nextStudents,
      };
    });
  };

  // ============================================================================
  // JOURNAL MUTATION HANDLERS (Dual Demo + Live Firestore)
  // ============================================================================

  const handleCreateStudent = async (profile: StudentProfile) => {
    await runCloudWrite(
      () => saveStudentProfileFs(profile, true),
      'Не вдалося створити картку учня у базі даних.'
    );
    updateDatasetState((prev) => ({
      ...prev,
      students: {
        ...prev.students,
        [profile.id]: createEmptyStudentBundle(profile),
      },
    }));
    setSelectedStudentId(profile.id);
    setActiveSection('studentProfile');
  };

  const handleSaveStudentProfile = async (profile: StudentProfile) => {
    await runCloudWrite(
      () => saveStudentProfileFs(profile, false),
      'Не вдалося зберегти відомості про учня.'
    );
    updateDatasetState((prev) => {
      const existing = prev.students[profile.id];
      if (!existing) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [profile.id]: { ...existing, profile },
        },
      };
    });
  };

  const handleRequestDeleteStudent = (student: StudentJournalBundle | null) => {
    if (!student || !canDeleteStudent) return;
    if (activeRole === 'assistant' && student.profile.assistantId !== activeAssistantId) {
      return;
    }
    setDeleteStudentError(null);
    setStudentPendingDelete(student);
  };

  const handleConfirmDeleteStudent = async () => {
    if (!studentPendingDelete || deletingStudent || !canDeleteStudent) return;

    const target = studentPendingDelete;
    const studentId = target.profile.id;
    const studentName = target.profile.fullName?.trim() || 'Учень';

    if (activeRole === 'assistant' && target.profile.assistantId !== activeAssistantId) {
      setDeleteStudentError('Ви можете видаляти лише власних закріплених учнів.');
      return;
    }

    setDeletingStudent(true);
    setDeleteStudentError(null);

    try {
      if (effectiveMode === 'firebase') {
        const linkedUserUids =
          activeRole === 'admin'
            ? Array.from(
                new Set([
                  ...dataset.users
                    .filter((u) => (u.studentIds || []).includes(studentId))
                    .map((u) => u.uid),
                  ...(target.profile.parentUids || []),
                  ...(target.profile.parentUid ? [target.profile.parentUid] : []),
                  ...(target.profile.assistantId ? [target.profile.assistantId] : []),
                ])
              )
            : [];
        await deleteStudentFs(studentId, activeRole, linkedUserUids);
      }

      const remainingVisible = visibleStudents.filter((s) => s.profile.id !== studentId);
      const nextStudentId = remainingVisible[0]?.profile.id || '';

      updateDatasetState((prev) => {
        const nextStudents = { ...prev.students };
        delete nextStudents[studentId];
        const nextUsers = prev.users.map((u) =>
          (u.studentIds || []).includes(studentId)
            ? { ...u, studentIds: u.studentIds.filter((id) => id !== studentId) }
            : u
        );
        return {
          ...prev,
          students: nextStudents,
          users: nextUsers,
        };
      });

      if (selectedStudentId === studentId) {
        setSelectedStudentId(nextStudentId);
        if (activeRole === 'admin') {
          setActiveSection('adminOverview');
        } else if (activeSection === 'studentProfile') {
          setActiveSection('diary');
        }
      }

      setStudentPendingDelete(null);
      setPdfNotice({
        type: 'success',
        text: `Картку учня «${studentName}» видалено.`,
      });
    } catch (err) {
      const raw = err instanceof Error ? err.message : '';
      if (
        raw.toLowerCase().includes('permission-denied') ||
        raw.toLowerCase().includes('missing or insufficient permissions')
      ) {
        setDeleteStudentError(
          'Недостатньо прав (permission-denied) для видалення цієї картки учня.'
        );
      } else {
        setDeleteStudentError(
          raw && !raw.startsWith('{')
            ? raw
            : 'Не вдалося видалити картку учня. Спробуйте ще раз.'
        );
      }
    } finally {
      setDeletingStudent(false);
    }
  };

  const handleSaveDiaryDay = async (record: DiaryDayRecord) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => saveDiaryDayFs(studentId, assistantId, record),
      'Не вдалося зберегти запис у щоденнику спостережень.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [studentId]: {
            ...stu,
            diary: { ...stu.diary, [record.date]: record },
          },
        },
      };
    });
  };

  const handleSaveAttendance = async (record: AttendanceRecord) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => saveAttendanceFs(studentId, assistantId, record),
      'Не вдалося зберегти відмітку відвідування.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [studentId]: {
            ...stu,
            attendance: { ...stu.attendance, [record.date]: record },
          },
        },
      };
    });
  };

  const handleSaveScheduleDay = async (
    dayKey: DayKey,
    lessons: Record<number, ScheduleLessonSlot>
  ) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => saveScheduleDayFs(studentId, assistantId, dayKey, lessons),
      'Не вдалося зберегти розклад уроків.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [studentId]: {
            ...stu,
            schedule: { ...stu.schedule, [dayKey]: lessons },
          },
        },
      };
    });
  };

  const handleSaveDynamics = async (
    semester: 1 | 2,
    spheres: Record<string, DynamicsSphereRow>
  ) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => saveDynamicsFs(studentId, assistantId, semester, spheres),
      'Не вдалося зберегти аналіз динаміки розвитку.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [studentId]: {
            ...stu,
            dynamics: { ...stu.dynamics, [semester]: spheres },
          },
        },
      };
    });
  };

  const handleSaveSocialEmotional = async (ratings: SocialEmotionalRatings) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => saveSocialEmotionalFs(studentId, assistantId, ratings),
      'Не вдалося зберегти оцінку соціально-емоційних навичок.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [studentId]: { ...stu, socialEmotional: ratings },
        },
      };
    });
  };

  const handleSaveAnnualPlan = async (item: AnnualPlanItem, isNew: boolean) => {
    if (!currentAssistantIdForDocs) return;
    const asstId = currentAssistantIdForDocs;
    await runCloudWrite(
      () => saveAnnualPlanItemFs(asstId, item, isNew),
      'Не вдалося зберегти пункт річного плану.'
    );
    updateDatasetState((prev) => {
      const asst = prev.assistants[asstId] || {
        assistant: {
          id: asstId,
          fullName: cloudDisplayName || 'Асистент учителя',
          email: firebaseUser?.email || '',
          schoolName: '',
          institutionName: '',
          educationLevel: '',
          academicYear: '2026–2027 н.р.',
        },
        annualPlan: [],
        selfEducation: [],
      };
      const list = isNew
        ? [...asst.annualPlan, item]
        : asst.annualPlan.map((x) => (x.id === item.id ? item : x));
      return {
        ...prev,
        assistants: {
          ...prev.assistants,
          [asstId]: { ...asst, annualPlan: list },
        },
      };
    });
  };

  const handleDeleteAnnualPlan = async (itemId: string) => {
    if (!currentAssistantIdForDocs) return;
    const asstId = currentAssistantIdForDocs;
    await runCloudWrite(
      () => deleteAnnualPlanItemFs(asstId, itemId),
      'Не вдалося видалити пункт річного плану.'
    );
    updateDatasetState((prev) => {
      const asst = prev.assistants[asstId];
      if (!asst) return prev;
      return {
        ...prev,
        assistants: {
          ...prev.assistants,
          [asstId]: {
            ...asst,
            annualPlan: asst.annualPlan.filter((x) => x.id !== itemId),
          },
        },
      };
    });
  };

  const handleSaveSelfEducation = async (item: SelfEducationItem, isNew: boolean) => {
    if (!currentAssistantIdForDocs) return;
    const asstId = currentAssistantIdForDocs;
    await runCloudWrite(
      () => saveSelfEducationItemFs(asstId, item, isNew),
      'Не вдалося зберегти запис самоосвіти.'
    );
    updateDatasetState((prev) => {
      const asst = prev.assistants[asstId] || {
        assistant: {
          id: asstId,
          fullName: cloudDisplayName || 'Асистент учителя',
          email: firebaseUser?.email || '',
          schoolName: '',
          institutionName: '',
          educationLevel: '',
          academicYear: '2026–2027 н.р.',
        },
        annualPlan: [],
        selfEducation: [],
      };
      const list = isNew
        ? [...asst.selfEducation, item]
        : asst.selfEducation.map((x) => (x.id === item.id ? item : x));
      return {
        ...prev,
        assistants: {
          ...prev.assistants,
          [asstId]: { ...asst, selfEducation: list },
        },
      };
    });
  };

  const handleDeleteSelfEducation = async (itemId: string) => {
    if (!currentAssistantIdForDocs) return;
    const asstId = currentAssistantIdForDocs;
    await runCloudWrite(
      () => deleteSelfEducationItemFs(asstId, itemId),
      'Не вдалося видалити запис самоосвіти.'
    );
    updateDatasetState((prev) => {
      const asst = prev.assistants[asstId];
      if (!asst) return prev;
      return {
        ...prev,
        assistants: {
          ...prev.assistants,
          [asstId]: {
            ...asst,
            selfEducation: asst.selfEducation.filter((x) => x.id !== itemId),
          },
        },
      };
    });
  };

  const handleSaveCorrectional = async (item: CorrectionalClass, isNew: boolean) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => saveCorrectionalClassFs(studentId, assistantId, item, isNew),
      'Не вдалося зберегти корекційно-розвиткове заняття.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      const list = isNew
        ? [...stu.correctionalClasses, item]
        : stu.correctionalClasses.map((x) => (x.id === item.id ? item : x));
      return {
        ...prev,
        students: { ...prev.students, [stu.profile.id]: { ...stu, correctionalClasses: list } },
      };
    });
  };

  const handleDeleteCorrectional = async (id: string) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    await runCloudWrite(
      () => deleteCorrectionalClassFs(studentId, id),
      'Не вдалося видалити корекційно-розвиткове заняття.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [stu.profile.id]: {
            ...stu,
            correctionalClasses: stu.correctionalClasses.filter((x) => x.id !== id),
          },
        },
      };
    });
  };

  const handleSaveSupportTeam = async (item: SupportTeamMember, isNew: boolean) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => saveSupportTeamMemberFs(studentId, assistantId, item, isNew),
      'Не вдалося зберегти учасника команди супроводу.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      const list = isNew
        ? [...stu.supportTeam, item]
        : stu.supportTeam.map((x) => (x.id === item.id ? item : x));
      return {
        ...prev,
        students: { ...prev.students, [stu.profile.id]: { ...stu, supportTeam: list } },
      };
    });
  };

  const handleDeleteSupportTeam = async (id: string) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    await runCloudWrite(
      () => deleteSupportTeamMemberFs(studentId, id),
      'Не вдалося видалити учасника команди супроводу.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [stu.profile.id]: { ...stu, supportTeam: stu.supportTeam.filter((x) => x.id !== id) },
        },
      };
    });
  };

  const handleSaveTeamMeeting = async (item: TeamMeeting, isNew: boolean) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => saveTeamMeetingFs(studentId, assistantId, item, isNew),
      'Не вдалося зберегти засідання команди супроводу.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      const list = isNew
        ? [...stu.teamMeetings, item]
        : stu.teamMeetings.map((x) => (x.id === item.id ? item : x));
      return {
        ...prev,
        students: { ...prev.students, [stu.profile.id]: { ...stu, teamMeetings: list } },
      };
    });
  };

  const handleDeleteTeamMeeting = async (id: string) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    await runCloudWrite(
      () => deleteTeamMeetingFs(studentId, id),
      'Не вдалося видалити засідання команди супроводу.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [stu.profile.id]: { ...stu, teamMeetings: stu.teamMeetings.filter((x) => x.id !== id) },
        },
      };
    });
  };

  const handleSaveParentWork = async (item: ParentWorkItem, isNew: boolean) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => saveParentWorkFs(studentId, assistantId, item, isNew),
      'Не вдалося зберегти запис роботи з батьками.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      const list = isNew
        ? [...stu.parentWork, item]
        : stu.parentWork.map((x) => (x.id === item.id ? item : x));
      return {
        ...prev,
        students: { ...prev.students, [stu.profile.id]: { ...stu, parentWork: list } },
      };
    });
  };

  const handleDeleteParentWork = async (id: string) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    await runCloudWrite(
      () => deleteParentWorkFs(studentId, id),
      'Не вдалося видалити запис роботи з батьками.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [stu.profile.id]: { ...stu, parentWork: stu.parentWork.filter((x) => x.id !== id) },
        },
      };
    });
  };

  const handleSaveNote = async (note: PrivateNote, isNew: boolean) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    const assistantId = selectedStudent.profile.assistantId;
    await runCloudWrite(
      () => savePrivateNoteFs(studentId, assistantId, note, isNew),
      'Не вдалося зберегти нотатку.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      const list = isNew
        ? [note, ...stu.notes]
        : stu.notes.map((x) => (x.id === note.id ? note : x));
      return {
        ...prev,
        students: { ...prev.students, [stu.profile.id]: { ...stu, notes: list } },
      };
    });
  };

  const handleDeleteNote = async (id: string) => {
    if (!selectedStudent) return;
    const studentId = selectedStudent.profile.id;
    await runCloudWrite(
      () => deletePrivateNoteFs(studentId, id),
      'Не вдалося видалити нотатку.'
    );
    updateDatasetState((prev) => {
      const stu = prev.students[studentId];
      if (!stu) return prev;
      return {
        ...prev,
        students: {
          ...prev.students,
          [stu.profile.id]: { ...stu, notes: stu.notes.filter((x) => x.id !== id) },
        },
      };
    });
  };

  const handleSignOut = async () => {
    authSessionRef.current += 1;
    setCloudError(null);
    setCloudDisplayName('');
    setCloudRole('assistant');
    setCloudStudentIds([]);
    setCloudDataset({ assistants: {}, students: {}, users: [] });
    setPdfNotice(null);
    setSelectedStudentId('');
    setActiveSection(null);
    setMobileMenuOpen(false);
    setShowAddStudentModal(false);
    setStudentPendingDelete(null);
    setPdfModalStudent(null);
    setShowPrivacyModal(false);
    setShowAboutModal(false);

    // Очищаємо чутливі дані та локальний кеш при виході, залишаючи лише налаштування оформлення
    try {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
      window.localStorage.removeItem(PRIVACY_ACCEPTED_STORAGE_KEY);
      window.sessionStorage.clear();
    } catch {
      // ignore storage errors
    }

    await signOutFirebase();
    setMode('firebase'); // Return cleanly to Email/Password login screen
  };

  const handleResetDemo = () => {
    if (!ALLOW_DEMO_MODE) return;
    const fresh = structuredClone(DEMO_DATASET);
    setDemoDataset(fresh);
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
  };

  const handleExportCsv = async () => {
    if (!canExportBackup || !selectedStudent) return;
    const { exportStudentToCsv } = await import('./utils/exportUtils');
    exportStudentToCsv(selectedStudent, activeRole);
  };

  const openPdfReportModal = (targetStudent?: StudentJournalBundle | null) => {
    if (!canExportPdf) return;
    const studentToExport = targetStudent ?? selectedStudent;
    if (!studentToExport || pdfExporting) return;
    setPdfModalStudent(studentToExport);
  };

  const handleGeneratePeriodPdf = async (period: PdfReportPeriod) => {
    if (!canExportPdf || !pdfModalStudent || pdfExporting) return;
    const studentToExport = pdfModalStudent;

    const matchingDays = filterDiaryDaysInPeriod(
      studentToExport.diary,
      period.startDate,
      period.endDate
    );
    if (matchingDays.length === 0) {
      setPdfNotice({
        type: 'error',
        text: 'За обраний період немає збережених записів',
      });
      return;
    }

    setPdfExporting(true);
    setPdfNotice(null);

    try {
      const targetAssistantData =
        dataset.assistants[studentToExport.profile.assistantId] || currentAssistantData;
      const { exportDiaryPeriodToPdf } = await import('./utils/pdfPeriodExport');
      const [fileName] = await Promise.all([
        exportDiaryPeriodToPdf({
          student: studentToExport,
          assistantData: targetAssistantData,
          role: activeRole,
          period,
        }),
        new Promise((resolve) => window.setTimeout(resolve, 350)),
      ]);
      setPdfModalStudent(null);
      setPdfNotice({
        type: 'success',
        text: `PDF збережено: ${fileName}`,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMPTY_PERIOD') {
        setPdfNotice({
          type: 'error',
          text: 'За обраний період немає збережених записів',
        });
      } else {
        console.error('Помилка формування PDF:', err);
        setPdfNotice({
          type: 'error',
          text: 'Не вдалося сформувати PDF. Спробуйте ще раз.',
        });
      }
    } finally {
      setPdfExporting(false);
    }
  };

  const handlePrintPdf = () => {
    openPdfReportModal(selectedStudent);
  };

  // In real Firebase mode, avoid flashing empty workspace while checking session
  if (effectiveMode === 'firebase' && !authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas text-slate-500 dark:text-slate-400">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="w-4 h-4 animate-spin text-accent" />
          Перевірка сесії...
        </div>
      </div>
    );
  }

  // In real Firebase mode, when not authenticated yet, show the Email/Password Login Screen
  if (effectiveMode === 'firebase' && authReady && !firebaseUser) {
    return (
      <LoginScreen
        themeMode={themeMode}
        accent={accent}
        font={font}
        scale={scale}
        onChangeThemeMode={setThemeMode}
        onChangeAccent={setAccent}
        onChangeFont={setFont}
        onChangeScale={setScale}
        onEnterDemo={
          ALLOW_DEMO_MODE
            ? () => {
                if (!firebaseUser) {
                  setMode('demo');
                  setActiveSection(getDefaultSectionForRole(demoRole));
                }
              }
            : undefined
        }
      />
    );
  }

  const currentSectionMeta = JOURNAL_SECTIONS.find((s) => s.id === activeSection);

  const renderMainContent = () => {
    if (effectiveMode === 'firebase' && cloudLoading) {
      return (
        <div className="space-y-4 py-6">
          <div className="h-8 w-64 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
          <div className="h-44 bg-slate-200/70 dark:bg-slate-800/60 rounded-xl animate-pulse" />
          <div className="h-44 bg-slate-200/70 dark:bg-slate-800/60 rounded-xl animate-pulse" />
        </div>
      );
    }

    if (activeSection === 'adminOverview' && activeRole === 'admin') {
      return (
        <AdminOverviewSection
          dataset={dataset}
          mode={effectiveMode}
          currentUserUid={effectiveMode === 'firebase' ? firebaseUser?.uid : 'demo-admin-1'}
          onSelectStudent={(id) => {
            setSelectedStudentId(id);
            setActiveSection('diary');
          }}
          onPrintStudent={(id) => {
            setSelectedStudentId(id);
            const targetStudent = dataset.students[id];
            if (targetStudent) {
              openPdfReportModal(targetStudent);
            }
          }}
          onDeleteStudent={canDeleteStudent ? handleRequestDeleteStudent : undefined}
          onCreateUser={handleCreateManagedUser}
          onUpdateUserProfile={handleUpdateManagedUserProfile}
          onResetUserPassword={handleResetUserPassword}
          onDeleteUser={handleDeleteManagedUser}
        />
      );
    }

    if (activeSection === 'duties' && activeRole !== 'parent') {
      return <DutiesSection />;
    }

    if (activeSection === 'annualPlan' && activeRole !== 'parent') {
      return (
        <AnnualPlanSection
          assistantName={currentAssistantData?.assistant.fullName || 'Асистент учителя'}
          items={currentAssistantData?.annualPlan || []}
          readOnly={isReadOnly}
          onSaveItem={handleSaveAnnualPlan}
          onDeleteItem={handleDeleteAnnualPlan}
        />
      );
    }

    if (activeSection === 'selfEducation' && activeRole !== 'parent') {
      return (
        <SelfEducationSection
          assistantName={currentAssistantData?.assistant.fullName || 'Асистент учителя'}
          items={currentAssistantData?.selfEducation || []}
          readOnly={isReadOnly}
          onSaveItem={handleSaveSelfEducation}
          onDeleteItem={handleDeleteSelfEducation}
        />
      );
    }

    if (!selectedStudent) {
      return (
        <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-8 text-center space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {activeRole === 'parent'
              ? 'Обліковий запис ще не прив’язано до картки дитини'
              : 'У вас ще немає закріплених учнів з ООП'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {activeRole === 'parent'
              ? 'Зверніться до адміністратора закладу для прив’язки картки дитини до вашого облікового запису.'
              : 'Створіть першу картку учня з особливими освітніми потребами, щоб розпочати роботу у Щоденнику підтримки.'}
          </p>
          {activeRole !== 'parent' && (
            <button
              type="button"
              onClick={() => setShowAddStudentModal(true)}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Додати першого учня
            </button>
          )}
        </div>
      );
    }

    const sid = selectedStudent.profile.id;
    switch (activeSection) {
      case 'studentProfile':
        return (
          <StudentProfileSection
            key={sid}
            profile={selectedStudent.profile}
            readOnly={isReadOnly}
            canDelete={canDeleteStudent}
            onSaveProfile={handleSaveStudentProfile}
            onRequestDelete={
              canDeleteStudent ? () => handleRequestDeleteStudent(selectedStudent) : undefined
            }
          />
        );
      case 'correctionalClasses':
        return (
          <CorrectionalClassesSection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            items={selectedStudent.correctionalClasses}
            readOnly={isReadOnly}
            onSaveItem={handleSaveCorrectional}
            onDeleteItem={handleDeleteCorrectional}
          />
        );
      case 'supportTeam':
        return (
          <SupportTeamSection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            items={selectedStudent.supportTeam}
            readOnly={isReadOnly}
            onSaveItem={handleSaveSupportTeam}
            onDeleteItem={handleDeleteSupportTeam}
          />
        );
      case 'teamMeetings':
        return (
          <TeamMeetingsSection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            items={selectedStudent.teamMeetings}
            readOnly={isReadOnly}
            onSaveItem={handleSaveTeamMeeting}
            onDeleteItem={handleDeleteTeamMeeting}
          />
        );
      case 'schedule':
        return (
          <ScheduleSection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            schedule={selectedStudent.schedule}
            readOnly={isReadOnly}
            onSaveDay={handleSaveScheduleDay}
          />
        );
      case 'attendance':
        return (
          <AttendanceSection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            attendance={selectedStudent.attendance}
            readOnly={isReadOnly}
            onSaveRecord={handleSaveAttendance}
          />
        );
      case 'diary':
        return (
          <ObservationDiarySection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            schedule={selectedStudent.schedule}
            diaryRecords={selectedStudent.diary}
            readOnly={isReadOnly}
            onSaveDay={handleSaveDiaryDay}
            onOpenSchedule={() => setActiveSection('schedule')}
            onSelectedDateChange={setDiarySelectedDate}
          />
        );
      case 'dynamics':
        return (
          <DynamicsSection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            dynamics={selectedStudent.dynamics}
            readOnly={isReadOnly}
            onSaveSemester={handleSaveDynamics}
          />
        );
      case 'socialEmotional':
        return (
          <SocialEmotionalSection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            ratings={selectedStudent.socialEmotional}
            readOnly={isReadOnly}
            onChangeRatings={handleSaveSocialEmotional}
          />
        );
      case 'parentWork':
        return (
          <ParentWorkSection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            items={selectedStudent.parentWork}
            readOnly={isReadOnly}
            onSaveItem={handleSaveParentWork}
            onDeleteItem={handleDeleteParentWork}
          />
        );
      case 'notes':
        return (
          <NotesSection
            key={sid}
            studentName={selectedStudent.profile.fullName}
            notes={selectedStudent.notes}
            readOnly={isReadOnly}
            onSaveNote={handleSaveNote}
            onDeleteNote={handleDeleteNote}
          />
        );
      default:
        return null;
    }
  };

  const sidebarInner = (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-4 pt-4 pb-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-xl bg-[var(--accent)] text-white inline-flex items-center justify-center shrink-0 shadow-sm shadow-slate-900/15 dark:shadow-slate-950/45"
          >
            <BookHeart className="w-[18px] h-[18px] stroke-[2.2]" />
          </span>
          <span className="text-[19px] leading-tight font-bold tracking-tight text-accent-text truncate">
            Щоденник підтримки
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Закрити меню"
          className="lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role & Student Switcher Block */}
      <div className="px-4 pt-3.5 pb-4 border-b border-slate-200/80 dark:border-slate-800 space-y-3 shrink-0">
        {ALLOW_DEMO_MODE && effectiveMode === 'demo' && !firebaseUser ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Демо-режим · Роль</span>
              <button
                type="button"
                onClick={handleResetDemo}
                title="Скинути демо-дані"
                className="inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Скинути
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 bg-surface-subtle rounded-xl border border-slate-200/70 dark:border-slate-800">
              {(
                [
                  { id: 'assistant', label: 'Асистент', title: 'Асистент учителя' },
                  { id: 'admin', label: 'Адмін', title: 'Адміністратор' },
                  { id: 'parent', label: 'Батьки', title: 'Батьки' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  title={r.title}
                  onClick={() => {
                    setDemoRole(r.id);
                    setActiveSection(getDefaultSectionForRole(r.id));
                  }}
                  className={`min-h-[34px] px-1.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    demoRole === r.id
                      ? 'bg-surface text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          (() => {
            const assistantFallbackName =
              activeRole === 'assistant'
                ? (dataset.assistants[activeAssistantId]?.assistant.fullName || '').trim()
                : '';
            const authFallbackName = (firebaseUser?.displayName || '').trim();
            const userEmail = (firebaseUser?.email || '').trim();
            const normalizedEmail = userEmail.toLowerCase();
            const candidateName =
              cloudDisplayName.trim() ||
              assistantFallbackName ||
              (authFallbackName.toLowerCase() !== normalizedEmail ? authFallbackName : '');
            const primaryLabel = candidateName || ROLE_LABELS[activeRole];

            return (
              <div className="space-y-0.5">
                <div
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate"
                  title={primaryLabel}
                >
                  {primaryLabel}
                </div>
                {userEmail && (
                  <div
                    className="text-xs text-slate-500 dark:text-slate-400 truncate"
                    title={userEmail}
                  >
                    {userEmail}
                  </div>
                )}
              </div>
            );
          })()
        )}

        {/* Active Student Selector */}
        {visibleStudents.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{activeRole === 'parent' ? 'Дитина (лише читання)' : 'Обраний учень'}</span>
              {activeRole !== 'parent' && (
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(true)}
                  className="text-accent-text hover:underline inline-flex items-center gap-0.5 font-medium cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  Додати
                </button>
              )}
            </div>
            {activeRole === 'parent' && visibleStudents.length === 1 ? (
              <div
                className="px-3 py-2 rounded-xl bg-surface-subtle border border-slate-200/80 dark:border-slate-800 text-[13px] font-medium text-slate-900 dark:text-slate-100 truncate"
                title={
                  selectedStudent
                    ? `${selectedStudent.profile.fullName}${selectedStudent.profile.grade ? ` · ${selectedStudent.profile.grade}` : ''}`
                    : ''
                }
              >
                {selectedStudent?.profile.fullName}
                {selectedStudent?.profile.grade ? ` · ${selectedStudent.profile.grade}` : ''}
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    aria-label="Обрати учня з ООП"
                    title={
                      selectedStudent
                        ? `${selectedStudent.profile.fullName}${selectedStudent.profile.grade ? ` · ${selectedStudent.profile.grade}` : ''}`
                        : ''
                    }
                    className="appearance-none w-full min-h-[40px] pl-3 pr-9 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-surface-subtle text-[13px] font-medium text-slate-900 dark:text-slate-100 truncate cursor-pointer"
                  >
                    {visibleStudents.map((stu) => (
                      <option key={stu.profile.id} value={stu.profile.id}>
                        {stu.profile.fullName}
                        {stu.profile.grade ? ` · ${stu.profile.grade}` : ''}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500"
                  />
                </div>
                {canDeleteStudent && selectedStudent && (
                  <button
                    type="button"
                    onClick={() => handleRequestDeleteStudent(selectedStudent)}
                    title="Видалити учня"
                    aria-label={`Видалити учня ${selectedStudent.profile.fullName}`}
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-surface-subtle text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-900/70 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Navigation Links Grouped by Journal Structure (No numeric prefixes) */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-3" aria-label="Розділи Щоденника підтримки">
        {NAV_GROUPS.map((grp) => ({
          grp,
          items: allowedSections.filter((s) => s.group === grp.id),
        }))
          .filter(({ items }) => items.length > 0)
          .map(({ grp, items }, groupIndex) => (
            <div
              key={grp.id}
              className={
                groupIndex === 0
                  ? 'mt-1'
                  : 'mt-5 pt-4 border-t border-slate-200/70 dark:border-slate-800'
              }
            >
              <div className="px-2 mb-2 text-base font-bold tracking-tight text-slate-900 dark:text-white">
                {grp.label}
              </div>
              <div className="space-y-0.5 pl-1">
                {items.map((sec) => {
                  const active = activeSection === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        setActiveSection(sec.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full min-h-[40px] pl-4 pr-3 py-2 rounded-xl text-left text-sm leading-snug flex items-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-accent-soft text-accent-text font-semibold'
                          : 'font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      <span className="truncate">{sec.shortTitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
      </nav>

      {/* Sidebar Footer: PWA Install, About Project & Email/Password Login / Sign Out Switch */}
      <div className="p-3.5 border-t border-slate-200/80 dark:border-slate-800 shrink-0 space-y-2">
        <PWAInstallButton variant="sidebar" />
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setShowAboutModal(true);
          }}
          className="w-full min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Info className="w-3.5 h-3.5 shrink-0" />
          Про проєкт
        </button>
        {effectiveMode === 'firebase' && firebaseUser ? (
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Вийти з облікового запису
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setMode('firebase');
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-surface-subtle text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            Увійти за Email та паролем
          </button>
        )}
        <div className="pt-0.5 text-center">
          <button
            type="button"
            onClick={() => setShowPrivacyModal(true)}
            className="text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:underline transition-colors cursor-pointer"
          >
            Політика конфіденційності
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="no-print min-h-screen flex bg-canvas text-slate-900 dark:text-slate-100">
        {/* Desktop & Tablet Persistent Collapsible + Resizable Sidebar */}
        <aside
          aria-hidden={!desktopSidebarOpen}
          className={`hidden lg:flex lg:flex-col lg:w-[var(--sidebar-width,300px)] lg:fixed lg:inset-y-0 lg:left-0 bg-surface border-r border-slate-200/80 dark:border-slate-800 z-30 transition-[transform,visibility] duration-200 ease-out ${
            desktopSidebarOpen
              ? 'lg:translate-x-0 lg:visible'
              : 'lg:-translate-x-full lg:invisible pointer-events-none'
          }`}
        >
          {sidebarInner}

          {/* Desktop Drag-to-Resize Handle */}
          {desktopSidebarOpen && (
            <div
              role="separator"
              tabIndex={0}
              aria-orientation="vertical"
              aria-label="Змінити ширину бічної панелі"
              aria-valuenow={sidebarWidth}
              aria-valuemin={SIDEBAR_MIN_WIDTH}
              aria-valuemax={SIDEBAR_MAX_WIDTH}
              title="Потягніть для зміни ширини (подвійний клік — скинути до 300px)"
              onMouseDown={(e) => {
                e.preventDefault();
                setIsResizingSidebar(true);
              }}
              onDoubleClick={() => setSidebarWidth(SIDEBAR_DEFAULT_WIDTH)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setSidebarWidth((w) => Math.max(SIDEBAR_MIN_WIDTH, w - 12));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setSidebarWidth((w) => Math.min(SIDEBAR_MAX_WIDTH, w + 12));
                } else if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSidebarWidth(SIDEBAR_DEFAULT_WIDTH);
                }
              }}
              className={`absolute top-0 right-0 bottom-0 w-1.5 cursor-col-resize z-40 transition-colors focus-visible:outline-none focus-visible:bg-accent/60 ${
                isResizingSidebar
                  ? 'bg-accent/60'
                  : 'bg-transparent hover:bg-accent/40'
              }`}
            />
          )}
        </aside>

        {/* Mobile Drawer Overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-80 max-w-[85vw] bg-surface h-full border-r border-slate-200/80 dark:border-slate-800 z-10">
              {sidebarInner}
            </aside>
          </div>
        )}

        {/* Main Workspace Viewport */}
        <div
          className={`flex-1 flex flex-col min-w-0 bg-slate-50/70 dark:bg-slate-950 ${
            isResizingSidebar ? '' : 'transition-[padding] duration-200 ease-out'
          } ${
            desktopSidebarOpen ? 'lg:pl-[var(--sidebar-width,300px)]' : 'lg:pl-0'
          }`}
        >
          <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 lg:px-8 bg-[var(--header-bg)] backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Відкрити навігацію"
                className="lg:hidden min-h-[40px] min-w-[40px] -ml-1.5 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setDesktopSidebarOpen((prev) => !prev)}
                aria-label={desktopSidebarOpen ? 'Приховати бічну панель' : 'Відкрити бічну панель'}
                aria-expanded={desktopSidebarOpen}
                title={desktopSidebarOpen ? 'Приховати бічну панель' : 'Відкрити бічну панель'}
                className="hidden lg:inline-flex min-h-[40px] min-w-[40px] -ml-2 items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {desktopSidebarOpen ? (
                  <PanelLeftClose className="w-5 h-5" />
                ) : (
                  <PanelLeftOpen className="w-5 h-5" />
                )}
              </button>

              {(() => {
                const isAssistantDocSection = currentSectionMeta?.group === 'assistant';
                const isAdminSection = currentSectionMeta?.group === 'admin';
                const breadcrumbPrefix = isAssistantDocSection
                  ? 'Документація асистента'
                  : isAdminSection
                  ? 'Адміністрування'
                  : selectedStudent
                  ? selectedStudent.profile.fullName
                  : ROLE_LABELS[activeRole];

                return (
                  <div className="flex items-center gap-2 text-sm min-w-0">
                    <span className="text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                      {breadcrumbPrefix}
                    </span>
                    <span
                      className="text-slate-300 dark:text-slate-700 hidden sm:inline"
                      aria-hidden="true"
                    >
                      /
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {currentSectionMeta?.shortTitle || 'Щоденник підтримки'}
                    </span>
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedStudent && canExportBackup && (
                <button
                  type="button"
                  onClick={() => void handleExportCsv()}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-surface/60 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Експорт резервної копії у CSV (Excel)"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">CSV (Excel)</span>
                </button>
              )}
              {selectedStudent && canExportPdf && (
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  disabled={pdfExporting}
                  aria-busy={pdfExporting}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-surface/60 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-70 disabled:cursor-wait inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer print:hidden"
                  title="Сформувати звіт PDF за обраний період"
                >
                  {pdfExporting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-accent" />
                      <span className="hidden sm:inline">Формування…</span>
                    </>
                  ) : (
                    <>
                      <Printer className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Звіт PDF</span>
                    </>
                  )}
                </button>
              )}

              <ThemeAppearancePanel
                themeMode={themeMode}
                accent={accent}
                font={font}
                scale={scale}
                onChangeThemeMode={setThemeMode}
                onChangeAccent={setAccent}
                onChangeFont={setFont}
                onChangeScale={setScale}
              />
            </div>
          </header>

          <main
            className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-6 ${
              desktopSidebarOpen ? 'max-w-6xl' : 'max-w-none'
            }`}
          >
            {cloudError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200"
              >
                {cloudError}
              </div>
            )}

            {activeRole === 'parent' && (
              <div className="px-4 py-2.5 rounded-xl bg-surface border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                Режим «Лише читання» для батьків · Відображаються відкриті розділи Щоденника підтримки вашої дитини.
              </div>
            )}

            <Suspense
              fallback={
                <div className="space-y-4 py-4">
                  <div className="h-7 w-52 bg-slate-200/80 dark:bg-slate-800 rounded-lg animate-pulse" />
                  <div className="h-44 bg-slate-200/60 dark:bg-slate-800/60 rounded-2xl animate-pulse" />
                </div>
              }
            >
              {renderMainContent()}
            </Suspense>
          </main>
        </div>
      </div>

      {/* Print-Only A4 Paper Journal Sheet & Lazy Modals */}
      <Suspense fallback={null}>
        {canExportPdf && (
          <PrintJournalView
            student={selectedStudent}
            assistantData={currentAssistantData}
            role={activeRole}
          />
        )}

        {showAddStudentModal && (
          <AddStudentModal
            assistantId={activeAssistantId}
            assistantName={
              currentAssistantData?.assistant.fullName ||
              cloudDisplayName ||
              firebaseUser?.displayName ||
              'Асистент учителя'
            }
            onClose={() => setShowAddStudentModal(false)}
            onCreate={handleCreateStudent}
          />
        )}

        {canDeleteStudent && studentPendingDelete && (
          <DeleteStudentModal
            student={studentPendingDelete}
            deleting={deletingStudent}
            error={deleteStudentError}
            onCancel={() => {
              if (!deletingStudent) {
                setStudentPendingDelete(null);
                setDeleteStudentError(null);
              }
            }}
            onConfirm={handleConfirmDeleteStudent}
          />
        )}

        {canExportPdf && pdfModalStudent && (
          <PdfReportModal
            student={pdfModalStudent}
            initialDate={
              (pdfModalStudent.profile.id === selectedStudent?.profile.id && diarySelectedDate) ||
              Object.keys(pdfModalStudent.diary).sort((a, b) => b.localeCompare(a))[0] ||
              new Date().toISOString().slice(0, 10)
            }
            exporting={pdfExporting}
            onClose={() => {
              if (!pdfExporting) setPdfModalStudent(null);
            }}
            onGenerate={handleGeneratePeriodPdf}
          />
        )}

        {showPrivacyModal && (
          <PrivacyPolicyModal onClose={() => setShowPrivacyModal(false)} />
        )}

        {showAboutModal && (
          <AboutProjectModal onClose={() => setShowAboutModal(false)} />
        )}
      </Suspense>

      {/* Subtle PDF Export Feedback Toast */}
      {pdfNotice && (
        <div
          role={pdfNotice.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`no-print print:hidden fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl border shadow-lg backdrop-blur-md flex items-center gap-2.5 text-xs font-medium ${
            pdfNotice.type === 'error'
              ? 'bg-rose-50/95 dark:bg-rose-950/95 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              : 'bg-surface/95 border-slate-200/90 dark:border-slate-700 text-slate-800 dark:text-slate-100'
          }`}
        >
          {pdfNotice.type === 'success' && (
            <span className="w-5 h-5 rounded-full bg-accent-soft text-accent-text inline-flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </span>
          )}
          <span className="leading-snug break-all">{pdfNotice.text}</span>
          <button
            type="button"
            onClick={() => setPdfNotice(null)}
            aria-label="Закрити сповіщення"
            className="ml-1 p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
