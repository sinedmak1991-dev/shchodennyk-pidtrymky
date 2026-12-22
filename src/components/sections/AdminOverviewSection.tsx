import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Info,
  KeyRound,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  DEFAULT_ACADEMIC_YEAR,
  DEFAULT_EDUCATION_LEVEL,
  DEFAULT_INSTITUTION_NAME,
  EDUCATION_LEVEL_OPTIONS,
  ROLE_LABELS,
} from '../../data/constants';
import { computeAttendanceStats } from '../../services/journalService';
import { escapeCsvCell, exportStudentToCsv } from '../../utils/exportUtils';
import type {
  AppDataset,
  ManagedUser,
  StudentJournalBundle,
  UserRole,
} from '../../types/journal';

export interface CreateUserPayload {
  role: 'assistant' | 'parent';
  fullName: string;
  email: string;
  temporaryPassword: string;
  studentIds: string[];
  institutionName?: string;
  educationLevel?: string;
  academicYear?: string;
}

export interface UpdateUserPayload {
  fullName: string;
  role: UserRole;
  studentIds: string[];
  institutionName?: string;
  educationLevel?: string;
  academicYear?: string;
}

interface Props {
  dataset: AppDataset;
  mode: 'demo' | 'firebase';
  currentUserUid?: string;
  onSelectStudent: (studentId: string) => void;
  onPrintStudent: (studentId: string) => void;
  onDeleteStudent?: (student: StudentJournalBundle) => void;
  onCreateUser: (payload: CreateUserPayload) => Promise<ManagedUser>;
  onUpdateUserProfile: (user: ManagedUser, updates: UpdateUserPayload) => Promise<void>;
  onResetUserPassword: (email: string) => Promise<void>;
  onDeleteUser: (user: ManagedUser) => Promise<void>;
}

function secureRandomIndex(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let value = 0;
  do {
    window.crypto.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

function generateSecurePassword(length = 12): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%';
  const all = upper + lower + digits + symbols;
  const chars = [
    upper[secureRandomIndex(upper.length)],
    lower[secureRandomIndex(lower.length)],
    digits[secureRandomIndex(digits.length)],
    symbols[secureRandomIndex(symbols.length)],
  ];
  for (let i = chars.length; i < length; i++) {
    chars.push(all[secureRandomIndex(all.length)]);
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = secureRandomIndex(i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}

export const AdminOverviewSection: React.FC<Props> = ({
  dataset,
  mode,
  currentUserUid,
  onSelectStudent,
  onPrintStudent,
  onDeleteStudent,
  onCreateUser,
  onUpdateUserProfile,
  onResetUserPassword,
  onDeleteUser,
}) => {
  const [tab, setTab] = useState<'overview' | 'users'>('overview');
  const [search, setSearch] = useState('');
  const [showPrivacyBanner, setShowPrivacyBanner] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('support_diary_admin_privacy_banner_dismissed') !== 'true';
    } catch {
      return true;
    }
  });

  const handleDismissPrivacyBanner = () => {
    setShowPrivacyBanner(false);
    try {
      window.localStorage.setItem('support_diary_admin_privacy_banner_dismissed', 'true');
    } catch {
      // ignore storage errors
    }
  };

  // Create user modal / form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newRole, setNewRole] = useState<'assistant' | 'parent'>('assistant');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState(() => generateSecurePassword());
  const [newInstitutionName, setNewInstitutionName] = useState(DEFAULT_INSTITUTION_NAME);
  const [newEducationLevel, setNewEducationLevel] = useState<string>(DEFAULT_EDUCATION_LEVEL);
  const [newAcademicYear, setNewAcademicYear] = useState(DEFAULT_ACADEMIC_YEAR);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastCreatedCreds, setLastCreatedCreds] = useState<{
    fullName: string;
    email: string;
    password: string;
    role: 'assistant' | 'parent';
  } | null>(null);

  // Edit user profile modal
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('assistant');
  const [editInstitutionName, setEditInstitutionName] = useState('');
  const [editEducationLevel, setEditEducationLevel] = useState<string>(DEFAULT_EDUCATION_LEVEL);
  const [editAcademicYear, setEditAcademicYear] = useState(DEFAULT_ACADEMIC_YEAR);
  const [editStudentIds, setEditStudentIds] = useState<string[]>([]);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Delete user confirmation modal
  const [deletingUser, setDeletingUser] = useState<ManagedUser | null>(null);
  const [deletingInProgress, setDeletingInProgress] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Action status feedback
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!editingUser) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !savingEdit) {
        setEditingUser(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [editingUser, savingEdit]);

  useEffect(() => {
    if (!deletingUser) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deletingInProgress) {
        setDeletingUser(null);
        setDeleteError(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [deletingUser, deletingInProgress]);

  const assistantsList = useMemo(() => Object.values(dataset.assistants), [dataset.assistants]);
  const studentsList = useMemo(() => Object.values(dataset.students), [dataset.students]);
  const usersList = useMemo(() => dataset.users || [], [dataset.users]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return studentsList;
    return studentsList.filter((s) => {
      const p = s.profile;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.grade.toLowerCase().includes(q) ||
        p.assistantName.toLowerCase().includes(q) ||
        p.supportLevel.toLowerCase().includes(q)
      );
    });
  }, [studentsList, search]);

  const metrics = useMemo(() => {
    let totalDiaryDays = 0;
    let totalAbsentDays = 0;
    let totalPresentDays = 0;

    studentsList.forEach((stu) => {
      totalDiaryDays += Object.keys(stu.diary).length;
      const att = computeAttendanceStats(stu.attendance);
      totalPresentDays += att.sem1.presentDays + att.sem2.presentDays;
      totalAbsentDays += att.sem1.absentDays + att.sem2.absentDays;
    });

    const attendanceRate =
      totalPresentDays + totalAbsentDays > 0
        ? Math.round((totalPresentDays / (totalPresentDays + totalAbsentDays)) * 100)
        : 100;

    return {
      assistantsCount: assistantsList.length,
      studentsCount: studentsList.length,
      totalDiaryDays,
      attendanceRate,
    };
  }, [assistantsList, studentsList]);

  const exportSchoolSummaryCsv = () => {
    const rows: string[][] = [
      ['ЗВЕДЕНИЙ ЗВІТ ІНКЛЮЗИВНОГО НАВЧАННЯ ПО ЗАКЛАДУ'],
      ['Дата формування', new Date().toLocaleDateString('uk-UA')],
      [],
      [
        'Учень з ООП',
        'Клас',
        'Рівень підтримки',
        'Асистент учителя',
        'Висновок ІРЦ',
        'Днів у щоденнику',
        'Пропущено днів (рік)',
        'Пропущено уроків (рік)',
      ],
    ];

    studentsList.forEach((s: StudentJournalBundle) => {
      const att = computeAttendanceStats(s.attendance);
      const ircLabel =
        [s.profile.ircConclusionNumber?.trim(), s.profile.ircConclusionDate?.trim()]
          .filter(Boolean)
          .join(' від ') || '—';
      rows.push([
        s.profile.fullName,
        s.profile.grade,
        s.profile.supportLevel,
        s.profile.assistantName,
        ircLabel,
        String(Object.keys(s.diary).length),
        String(att.sem1.absentDays + att.sem2.absentDays),
        String(att.sem1.missedLessons + att.sem2.missedLessons),
      ]);
    });

    const csv =
      '\uFEFF' +
      rows
        .map((r) => r.map((c) => escapeCsvCell(c)).join(';'))
        .join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `Зведений_звіт_інклюзія_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleStudentInSelection = (
    stuId: string,
    current: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    roleForLimit: 'assistant' | 'parent'
  ) => {
    if (current.includes(stuId)) {
      setter(current.filter((id) => id !== stuId));
      return;
    }
    if (roleForLimit === 'assistant' && current.length >= 3) {
      return;
    }
    setter([...current, stuId]);
  };

  const copyCredentials = async (
    key: string,
    info: { fullName: string; email: string; password: string; role: 'assistant' | 'parent' }
  ) => {
    const roleLabel = info.role === 'assistant' ? 'Асистент учителя' : 'Батьки (лише перегляд)';
    const text = [
      'Дані для входу в «Щоденник підтримки»',
      `Користувач: ${info.fullName || '—'}`,
      `Роль: ${roleLabel}`,
      `Email (логін): ${info.email || '—'}`,
      `Тимчасовий пароль: ${info.password}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      setActionFeedback('Не вдалося скопіювати автоматично — виділіть текст вручну.');
    }
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim() || !newEmail.trim() || newPassword.length < 6 || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      const includeInstitution = newRole === 'assistant';
      await onCreateUser({
        role: newRole,
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        temporaryPassword: newPassword,
        studentIds: selectedStudentIds,
        institutionName: includeInstitution ? newInstitutionName.trim() : '',
        educationLevel: includeInstitution ? newEducationLevel.trim() : '',
        academicYear: includeInstitution ? newAcademicYear.trim() : '',
      });
      setLastCreatedCreds({
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      });
      setNewFullName('');
      setNewEmail('');
      setNewPassword(generateSecurePassword());
      setNewInstitutionName(DEFAULT_INSTITUTION_NAME);
      setNewEducationLevel(DEFAULT_EDUCATION_LEVEL);
      setNewAcademicYear(DEFAULT_ACADEMIC_YEAR);
      setSelectedStudentIds([]);
      setShowCreateForm(false);
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Не вдалося створити користувача.'
      );
    } finally {
      setCreating(false);
    }
  };

  const openEditUser = (user: ManagedUser) => {
    const asstRecord = dataset.assistants[user.uid]?.assistant;
    setEditingUser(user);
    setEditFullName(user.fullName || asstRecord?.fullName || '');
    setEditRole(user.role);
    setEditInstitutionName(
      (user.institutionName || asstRecord?.institutionName || '').trim() ||
        (user.role !== 'parent' ? DEFAULT_INSTITUTION_NAME : '')
    );
    setEditEducationLevel(
      (user.educationLevel || asstRecord?.educationLevel || '').trim() || DEFAULT_EDUCATION_LEVEL
    );
    setEditAcademicYear(
      (user.academicYear || asstRecord?.academicYear || '').trim() || DEFAULT_ACADEMIC_YEAR
    );
    setEditStudentIds(user.studentIds || []);
    setEditError(null);
  };

  const isEditingSelfAdmin =
    Boolean(editingUser && currentUserUid && editingUser.uid === currentUserUid && editingUser.role === 'admin');

  const handleSaveEditedUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || savingEdit) return;
    const trimmedName = editFullName.trim();
    if (!trimmedName) {
      setEditError('Вкажіть ПІБ користувача.');
      return;
    }

    const finalRole: UserRole = isEditingSelfAdmin ? 'admin' : editRole;
    const finalStudentIds =
      finalRole === 'admin'
        ? []
        : finalRole === 'assistant'
          ? editStudentIds.slice(0, 3)
          : editStudentIds;
    const includeInstitution = finalRole === 'assistant' || finalRole === 'admin';

    setSavingEdit(true);
    setEditError(null);
    try {
      await onUpdateUserProfile(editingUser, {
        fullName: trimmedName,
        role: finalRole,
        studentIds: finalStudentIds,
        institutionName: includeInstitution ? editInstitutionName.trim() : '',
        educationLevel: includeInstitution ? editEducationLevel.trim() : '',
        academicYear: includeInstitution ? editAcademicYear.trim() : '',
      });
      setActionFeedback(`Профіль користувача «${trimmedName}» оновлено.`);
      setEditingUser(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Помилка оновлення профілю користувача.'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleTriggerResetPassword = async (user: ManagedUser) => {
    try {
      await onResetUserPassword(user.email);
      setActionFeedback(
        mode === 'firebase'
          ? `Лист для скидання пароля надіслано на ${user.email}.`
          : `Демо-режим: імітація надсилання листа для скидання пароля на ${user.email}.`
      );
    } catch (err) {
      setActionFeedback(
        err instanceof Error ? err.message : 'Не вдалося надіслати лист для скидання пароля.'
      );
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deletingUser || deletingInProgress) return;
    if (currentUserUid && deletingUser.uid === currentUserUid) {
      setDeleteError('Не можна видалити власний обліковий запис.');
      return;
    }

    setDeletingInProgress(true);
    setDeleteError(null);
    const targetLabel = deletingUser.fullName || deletingUser.email;
    try {
      await onDeleteUser(deletingUser);
      setDeletingUser(null);
      setActionFeedback(`Обліковий запис «${targetLabel}» видалено.`);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Не вдалося видалити обліковий запис.'
      );
    } finally {
      setDeletingInProgress(false);
    }
  };

  const getStudentNames = (ids: string[]) => {
    if (!ids || ids.length === 0) return '—';
    return ids
      .map((id) => {
        const s = dataset.students[id];
        return s ? `${s.profile.fullName} (${s.profile.grade})` : id;
      })
      .join(', ');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div className="space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Адміністративний контроль · Зведена аналітика та облікові записи
          </p>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-tight text-slate-900 dark:text-slate-50">
            Панель адміністратора
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="inline-flex p-1 bg-surface-subtle border border-slate-200/70 dark:border-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'overview'
                  ? 'bg-surface text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Огляд закладу
            </button>
            <button
              type="button"
              onClick={() => setTab('users')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'users'
                  ? 'bg-surface text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Керування користувачами ({usersList.length})
            </button>
          </div>
        </div>
      </div>

      {showPrivacyBanner && (
        <div
          role="note"
          className="px-4 py-3.5 rounded-2xl bg-accent-soft border border-accent-border flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Info className="w-4 h-4 text-accent-text shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Приватність даних:
              </span>{' '}
              у системі не обов’язково зберігати повні ПІБ учнів чи номери висновків ІРЦ — дозволяється використовувати скорочені імена або псевдоніми (наприклад, Артем Ш.). Відповідність реальних списків може зберігатися локально в закладі.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismissPrivacyBanner}
            aria-label="Приховати підказку про приватність"
            title="Приховати"
            className="min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-accent-soft-strong inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
          >
            <span className="hidden sm:inline">Приховати</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {tab === 'overview' ? (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
              <div className="text-xs text-slate-500 dark:text-slate-400">Асистентів учителя</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-50">
                {metrics.assistantsCount}
              </div>
            </div>
            <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
              <div className="text-xs text-slate-500 dark:text-slate-400">Учнів з ООП</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-50">
                {metrics.studentsCount}
              </div>
            </div>
            <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
              <div className="text-xs text-slate-500 dark:text-slate-400">Записів у щоденниках</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-num text-slate-900 dark:text-slate-50">
                {metrics.totalDiaryDays}
              </div>
            </div>
            <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
              <div className="text-xs text-slate-500 dark:text-slate-400">Середня відвідуваність</div>
              <div className="mt-1.5 text-2xl font-bold font-mono-num text-emerald-700 dark:text-emerald-400">
                {metrics.attendanceRate}%
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={exportSchoolSummaryCsv}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Експорт зведеного звіту (CSV)
            </button>
          </div>

          {/* Assistants Overview Table */}
          <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
            <h2 className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              Асистенти вчителів
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/40 text-left text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4 font-semibold">ПІБ асистента</th>
                    <th className="py-3.5 px-4 font-semibold">Заклад / н.р.</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Учнів з ООП</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Річний план</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Самоосвіта</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Дії</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {assistantsList.map((a) => {
                    const assignedCount = studentsList.filter(
                      (s) => s.profile.assistantId === a.assistant.id
                    ).length;
                    const donePlan = a.annualPlan.filter((p) => p.completed).length;
                    const matchedUser = usersList.find((u) => u.uid === a.assistant.id);
                    const institutionName = (
                      a.assistant.institutionName ||
                      matchedUser?.institutionName ||
                      ''
                    ).trim();
                    const educationLevel = (
                      a.assistant.educationLevel ||
                      matchedUser?.educationLevel ||
                      ''
                    ).trim();
                    const academicYear = (
                      a.assistant.academicYear ||
                      matchedUser?.academicYear ||
                      ''
                    ).trim();
                    const hasInstitutionMeta = Boolean(institutionName || educationLevel);
                    const formattedInstitution = hasInstitutionMeta
                      ? [
                          institutionName && educationLevel
                            ? `${institutionName} (${educationLevel})`
                            : institutionName || educationLevel,
                          academicYear,
                        ]
                          .filter(Boolean)
                          .join(' · ')
                      : '';

                    return (
                      <tr key={a.assistant.id} className="hover:bg-surface-subtle/60 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {a.assistant.fullName}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                          {formattedInstitution ? (
                            formattedInstitution
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500">Не вказано</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-slate-900 dark:text-slate-100">
                          {assignedCount}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                          {donePlan} / {a.annualPlan.length}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                          {a.selfEducation.length}
                        </td>
                        <td className="py-2 px-4 text-right">
                          {matchedUser ? (
                            <button
                              type="button"
                              onClick={() => openEditUser(matchedUser)}
                              title="Редагувати профіль асистента"
                              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Редагувати
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* All Students Table */}
          <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                Усі учні з особливими освітніми потребами
              </h2>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Пошук за ПІБ, класом, асистентом..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/40 text-left text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4 font-semibold">Учень</th>
                    <th className="py-3.5 px-4 font-semibold">Клас</th>
                    <th className="py-3.5 px-4 font-semibold">Асистент</th>
                    <th className="py-3.5 px-4 font-semibold">Рівень підтримки</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Пропуски (дн./ур.)</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Дії</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 px-4 text-center text-sm text-slate-500 dark:text-slate-400"
                      >
                        {search.trim()
                          ? 'За вашим запитом учнів не знайдено.'
                          : 'Карток учнів із ООП ще не додано.'}
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((stu) => {
                    const att = computeAttendanceStats(stu.attendance);
                    const missedDays = att.sem1.absentDays + att.sem2.absentDays;
                    const missedLessons = att.sem1.missedLessons + att.sem2.missedLessons;
                    return (
                      <tr key={stu.profile.id} className="hover:bg-surface-subtle/60 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {stu.profile.fullName}
                        </td>
                        <td className="py-3.5 px-4 font-mono-num text-slate-700 dark:text-slate-300">
                          {stu.profile.grade}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                          {stu.profile.assistantName}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                          {stu.profile.supportLevel}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                          {missedDays} / {missedLessons}
                        </td>
                        <td className="py-2 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onSelectStudent(stu.profile.id)}
                              className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold text-accent-text hover:bg-accent-soft inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Відкрити
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => exportStudentToCsv(stu, 'admin')}
                              title="Експорт у CSV"
                              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-surface-subtle transition-colors cursor-pointer"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onPrintStudent(stu.profile.id)}
                              title="Звіт PDF"
                              aria-label={`Звіт PDF для ${stu.profile.fullName}`}
                              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-surface-subtle transition-colors cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            {onDeleteStudent && (
                              <button
                                type="button"
                                onClick={() => onDeleteStudent(stu)}
                                title="Видалити учня"
                                aria-label={`Видалити учня ${stu.profile.fullName}`}
                                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* ================================================================ */
        /* ВКЛАДКА: КЕРУВАННЯ КОРИСТУВАЧАМИ                                 */
        /* ================================================================ */
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Створюйте облікові записи для асистентів та батьків і керуйте прив'язкою до учнів.
              {mode === 'firebase'
                ? ' Нові акаунти створюються через вторинний екземпляр Firebase без розлогінення адміністратора.'
                : ' У демо-режимі зміни зберігаються локально у браузері.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setShowCreateForm((v) => !v);
                setCreateError(null);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap self-start cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Створити користувача
            </button>
          </div>

          {actionFeedback && (
            <div
              role="status"
              className="px-4 py-3 rounded-xl bg-surface-subtle border border-slate-200/80 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200 flex items-center justify-between gap-3"
            >
              <span>{actionFeedback}</span>
              <button
                type="button"
                onClick={() => setActionFeedback(null)}
                aria-label="Закрити повідомлення"
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Confirmation card right after creating a user so Admin can copy credentials */}
          {lastCreatedCreds && (
            <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/80 rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                    Обліковий запис створено: {lastCreatedCreds.fullName}
                  </div>
                  <div className="text-xs text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                    Передайте ці дані користувачу для першого входу:
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLastCreatedCreds(null)}
                  className="text-emerald-700 dark:text-emerald-300 hover:opacity-75 cursor-pointer"
                  aria-label="Закрити"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-xs font-mono-num text-emerald-950 dark:text-emerald-100 bg-white/80 dark:bg-slate-950/60 border border-emerald-200/70 dark:border-emerald-800/70 rounded-xl p-3 space-y-1">
                <div>Email: {lastCreatedCreds.email}</div>
                <div>Тимчасовий пароль: {lastCreatedCreds.password}</div>
              </div>
              <button
                type="button"
                onClick={() => copyCredentials('created', lastCreatedCreds)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {copiedId === 'created' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Дані скопійовано
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Скопіювати дані для входу
                  </>
                )}
              </button>
            </div>
          )}

          {/* Create User Form */}
          {showCreateForm && (
            <form
              onSubmit={handleCreateUserSubmit}
              className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none"
            >
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-200/80 dark:border-slate-800">
                <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-accent-text" />
                  Новий користувач системи
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  aria-label="Закрити форму"
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:bg-surface-subtle cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {createError && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200"
                >
                  {createError}
                </div>
              )}

              {/* Role Selector */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Роль користувача
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: 'assistant', title: 'Асистент учителя', desc: 'Повний доступ до своїх 1–3 учнів та документації' },
                      { id: 'parent', title: 'Батьки', desc: 'Режим «Лише читання» для обраної дитини або дітей' },
                    ] as const
                  ).map((item) => {
                    const active = newRole === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNewRole(item.id);
                          setSelectedStudentIds([]);
                        }}
                        className={`min-h-[56px] px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-accent-soft border-accent'
                            : 'bg-surface border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {item.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {item.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    ПІБ користувача
                  </span>
                  <input
                    type="text"
                    required
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder="Прізвище Ім'я По батькові"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Email (логін)
                  </span>
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="user@school.edu.ua"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>

              {/* Institution, Education Level & Academic Year (for Assistant role) */}
              {newRole === 'assistant' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="block space-y-1.5 md:col-span-3">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Заклад освіти
                    </span>
                    <input
                      type="text"
                      maxLength={200}
                      value={newInstitutionName}
                      onChange={(e) => setNewInstitutionName(e.target.value)}
                      placeholder={DEFAULT_INSTITUTION_NAME}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </label>

                  <label className="block space-y-1.5 md:col-span-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Ланка освіти
                    </span>
                    <select
                      value={newEducationLevel}
                      onChange={(e) => setNewEducationLevel(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                    >
                      {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Навчальний рік
                    </span>
                    <input
                      type="text"
                      maxLength={30}
                      value={newAcademicYear}
                      onChange={(e) => setNewAcademicYear(e.target.value)}
                      placeholder={DEFAULT_ACADEMIC_YEAR}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </label>
                </div>
              )}

              {/* Temporary Password + Generate & Copy Buttons */}
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Тимчасовий пароль (мінімум 6 символів)
                </span>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm font-mono-num text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => setNewPassword(generateSecurePassword())}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Згенерувати пароль
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyCredentials('draft', {
                        fullName: newFullName,
                        email: newEmail,
                        password: newPassword,
                        role: newRole,
                      })
                    }
                    className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    {copiedId === 'draft' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Скопійовано
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Скопіювати дані для входу
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Student Binding Selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600 dark:text-slate-400">
                    {newRole === 'parent'
                      ? 'Прив’язка дитини / дітей (оберіть одного або кількох учнів)'
                      : 'Закріпити учнів за асистентом (1–3 учні, опціонально)'}
                  </span>
                  <span className="font-mono-num text-slate-500 dark:text-slate-400">
                    Обрано: {selectedStudentIds.length}
                    {newRole === 'assistant' ? ' / 3' : ''}
                  </span>
                </div>

                {studentsList.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    У базі ще немає карток учнів. Ви зможете закріпити учнів пізніше.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {studentsList.map((stu) => {
                      const active = selectedStudentIds.includes(stu.profile.id);
                      const disabled =
                        !active && newRole === 'assistant' && selectedStudentIds.length >= 3;
                      return (
                        <button
                          key={stu.profile.id}
                          type="button"
                          disabled={disabled}
                          onClick={() =>
                            toggleStudentInSelection(
                              stu.profile.id,
                              selectedStudentIds,
                              setSelectedStudentIds,
                              newRole
                            )
                          }
                          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left text-sm flex items-center gap-3 transition-colors ${
                            active
                              ? 'bg-accent-soft border-accent text-slate-900 dark:text-slate-100 font-medium'
                              : 'bg-surface border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                          } ${disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                              active
                                ? 'bg-accent border-accent text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </span>
                          <span className="truncate">
                            {stu.profile.fullName}{' '}
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              ({stu.profile.grade})
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-3.5 border-t border-slate-200/80 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle transition-colors cursor-pointer"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {creating ? 'Створення...' : 'Створити акаунт'}
                </button>
              </div>
            </form>
          )}

          {/* Users Table */}
          <div className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none">
            <h2 className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              Створені облікові записи ({usersList.length})
            </h2>

            {usersList.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Користувачів ще не додано. Натисніть «Створити користувача» вище.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-surface-subtle/40 text-left text-xs text-slate-500 dark:text-slate-400">
                      <th className="py-3.5 px-4 font-semibold">ПІБ</th>
                      <th className="py-3.5 px-4 font-semibold">Email (логін)</th>
                      <th className="py-3.5 px-4 font-semibold">Роль</th>
                      <th className="py-3.5 px-4 font-semibold">Закріплені учні</th>
                      <th className="py-3.5 px-4 font-semibold text-right">Дії</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {usersList.map((u) => {
                      const isCurrentUser = Boolean(currentUserUid && u.uid === currentUserUid);
                      return (
                        <tr key={u.uid} className="hover:bg-surface-subtle/60 transition-colors">
                          <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                            {u.fullName || '—'}
                          </td>
                          <td className="py-3.5 px-4 font-mono-num text-xs text-slate-600 dark:text-slate-400">
                            {u.email}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {ROLE_LABELS[u.role]}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                            {u.role === 'admin' ? 'Усі учні закладу' : getStudentNames(u.studentIds)}
                          </td>
                          <td className="py-2 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditUser(u)}
                                title="Редагувати профіль користувача"
                                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Редагувати
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTriggerResetPassword(u)}
                                title="Надіслати лист для скидання пароля"
                                className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                                Скинути пароль
                              </button>
                              <button
                                type="button"
                                disabled={isCurrentUser}
                                onClick={() => {
                                  setDeleteError(null);
                                  setDeletingUser(u);
                                }}
                                title={
                                  isCurrentUser
                                    ? 'Не можна видалити власний обліковий запис'
                                    : 'Видалити обліковий запис'
                                }
                                aria-label={
                                  isCurrentUser
                                    ? 'Не можна видалити власний обліковий запис'
                                    : `Видалити користувача ${u.fullName || u.email}`
                                }
                                className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-red-200/80 dark:border-red-900/60 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent dark:disabled:hover:bg-transparent"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Видалити
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit User Profile Modal */}
      {editingUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!savingEdit) setEditingUser(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-user-modal-title"
        >
          <form
            onSubmit={handleSaveEditedUser}
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl w-full max-w-lg max-h-[88vh] flex flex-col shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3
                  id="edit-user-modal-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Редагування користувача
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {editingUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                aria-label="Закрити"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:bg-surface-subtle cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {editError && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-800 dark:text-rose-200"
                >
                  {editError}
                </div>
              )}

              {/* Full Name */}
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  ПІБ користувача
                </span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  placeholder="Прізвище Ім’я По батькові"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>

              {/* Read-only Email */}
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Email (логін)
                </span>
                <div className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-surface-subtle text-sm font-mono-num text-slate-600 dark:text-slate-400 break-all">
                  {editingUser.email || '—'}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Email змінюється лише у Firebase Authentication.
                </p>
              </div>

              {/* Role */}
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Роль
                </span>
                <select
                  value={editRole}
                  disabled={isEditingSelfAdmin}
                  onChange={(e) => {
                    const next = e.target.value as UserRole;
                    setEditRole(next);
                    if (next === 'assistant' && editStudentIds.length > 3) {
                      setEditStudentIds((prev) => prev.slice(0, 3));
                    }
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <option value="assistant">Асистент учителя</option>
                  <option value="parent">Батьки (лише перегляд)</option>
                  <option value="admin">Адміністратор</option>
                </select>
                {isEditingSelfAdmin && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Власну роль адміністратора заблоковано, щоб уникнути випадкової втрати доступу.
                  </p>
                )}
              </label>

              {/* Institution, Education Level & Academic Year (for assistant and admin) */}
              {(editRole === 'assistant' || editRole === 'admin') && (
                <div className="space-y-3 pt-1">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Заклад освіти
                    </span>
                    <input
                      type="text"
                      maxLength={200}
                      value={editInstitutionName}
                      onChange={(e) => setEditInstitutionName(e.target.value)}
                      placeholder={DEFAULT_INSTITUTION_NAME}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Ланка освіти
                      </span>
                      <select
                        value={editEducationLevel}
                        onChange={(e) => setEditEducationLevel(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                      >
                        {EDUCATION_LEVEL_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Навчальний рік
                      </span>
                      <input
                        type="text"
                        maxLength={30}
                        value={editAcademicYear}
                        onChange={(e) => setEditAcademicYear(e.target.value)}
                        placeholder={DEFAULT_ACADEMIC_YEAR}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-surface-subtle/60 text-sm text-slate-900 dark:text-slate-100"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* Assigned Students (for assistant and parent roles) */}
              {editRole === 'admin' ? (
                <div className="px-3.5 py-2.5 rounded-xl bg-surface-subtle border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
                  Адміністратор автоматично має доступ до всіх учнів закладу.
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-400">
                      {editRole === 'parent'
                        ? 'Закріплені діти (оберіть одного або кількох учнів)'
                        : 'Закріплені учні (до 3 учнів)'}
                    </span>
                    <span className="font-mono-num text-slate-500 dark:text-slate-400">
                      Обрано: {editStudentIds.length}
                      {editRole === 'assistant' ? ' / 3' : ''}
                    </span>
                  </div>

                  {studentsList.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Список учнів порожній.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {studentsList.map((stu) => {
                        const active = editStudentIds.includes(stu.profile.id);
                        const roleLimit = editRole === 'assistant' ? 'assistant' : 'parent';
                        const disabled =
                          !active && roleLimit === 'assistant' && editStudentIds.length >= 3;
                        return (
                          <button
                            key={stu.profile.id}
                            type="button"
                            disabled={disabled}
                            onClick={() =>
                              toggleStudentInSelection(
                                stu.profile.id,
                                editStudentIds,
                                setEditStudentIds,
                                roleLimit
                              )
                            }
                            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left text-sm flex items-center gap-3 transition-colors ${
                              active
                                ? 'bg-accent-soft border-accent text-slate-900 dark:text-slate-100 font-medium'
                                : 'bg-surface border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                            } ${disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}
                          >
                            <span
                              className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                                active
                                  ? 'bg-accent border-accent text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {active && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                            </span>
                            <span>
                              {stu.profile.fullName}{' '}
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                ({stu.profile.grade})
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle transition-colors cursor-pointer"
              >
                Скасувати
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-accent hover:bg-accent-hover disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {savingEdit ? 'Збереження...' : 'Зберегти зміни'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {deletingUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            if (!deletingInProgress) {
              setDeletingUser(null);
              setDeleteError(null);
            }
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-user-modal-title"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-surface border border-slate-200/80 dark:border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </span>
                <h3
                  id="delete-user-modal-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Видалити обліковий запис?
                </h3>
              </div>
              <button
                type="button"
                disabled={deletingInProgress}
                onClick={() => {
                  setDeletingUser(null);
                  setDeleteError(null);
                }}
                aria-label="Закрити"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:bg-surface-subtle cursor-pointer disabled:opacity-50 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {deleteError && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300"
                >
                  {deleteError}
                </div>
              )}

              <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-surface-subtle/60 p-3.5 space-y-1 text-sm">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {deletingUser.fullName || '—'}
                </div>
                <div className="font-mono-num text-xs text-slate-600 dark:text-slate-400 break-all">
                  {deletingUser.email}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                  Роль:{' '}
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {ROLE_LABELS[deletingUser.role]}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Після видалення цей профіль втратить доступ до системи. Усі учнівські записи, щоденник спостережень та історія супроводу залишаться збереженими.
              </p>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                disabled={deletingInProgress}
                onClick={() => {
                  setDeletingUser(null);
                  setDeleteError(null);
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-surface-subtle transition-colors cursor-pointer disabled:opacity-50"
              >
                Скасувати
              </button>
              <button
                type="button"
                disabled={deletingInProgress}
                onClick={handleConfirmDeleteUser}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {deletingInProgress ? 'Видалення...' : 'Так, видалити'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
