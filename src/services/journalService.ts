import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  createUserAccountViaSecondaryApp,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { createEmptyWeeklySchedule, DYNAMICS_SPHERES } from '../data/constants';
import type {
  AnnualPlanItem,
  AppDataset,
  AssistantInfo,
  AssistantJournalData,
  AttendanceRecord,
  CorrectionalClass,
  DayKey,
  DiaryDayRecord,
  DynamicsData,
  DynamicsSphereRow,
  ManagedUser,
  ParentWorkItem,
  PrivateNote,
  ScheduleLessonSlot,
  SelfEducationItem,
  SocialEmotionalRatings,
  StudentJournalBundle,
  StudentProfile,
  SupportTeamMember,
  TeamMeeting,
  UserRole,
} from '../types/journal';

function clip(value: string, max: number): string {
  return (value || '').trim().slice(0, max);
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function createEmptyDynamics(): DynamicsData {
  const buildSem = (): Record<string, DynamicsSphereRow> => {
    const map: Record<string, DynamicsSphereRow> = {};
    for (const sphere of DYNAMICS_SPHERES) {
      map[sphere.key] = {
        sphereKey: sphere.key,
        goal: '',
        expectedResults: '',
        achievedLevel: '',
      };
    }
    return map;
  };
  return { 1: buildSem(), 2: buildSem() };
}

export function createEmptyStudentBundle(profile: StudentProfile): StudentJournalBundle {
  return {
    profile,
    correctionalClasses: [],
    supportTeam: [],
    teamMeetings: [],
    schedule: createEmptyWeeklySchedule(),
    attendance: {},
    diary: {},
    dynamics: createEmptyDynamics(),
    socialEmotional: {},
    parentWork: [],
    notes: [],
  };
}

export const PRIVACY_ACCEPTED_STORAGE_KEY = 'support_diary_privacy_accepted';

function hasLocalPrivacyAcceptance(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage.getItem(PRIVACY_ACCEPTED_STORAGE_KEY));
  } catch {
    return false;
  }
}

export async function recordPrivacyAcceptanceFs(uid: string): Promise<void> {
  if (!uid) return;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists() && !snap.data()?.privacyAcceptedAt) {
      await updateDoc(ref, {
        privacyAcceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking: localStorage consent is already persisted on this device
  }
}

export async function ensureUserProfileInFirestore(
  uid: string,
  email: string,
  displayName: string
): Promise<{ role: UserRole; displayName: string; schoolName: string; studentIds: string[] }> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      if (!data.privacyAcceptedAt && hasLocalPrivacyAcceptance()) {
        void updateDoc(ref, {
          privacyAcceptedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => {
          // Non-blocking consent timestamp sync
        });
      }
      const studentIds = Array.isArray(data.studentIds)
        ? data.studentIds.map(String)
        : data.assignedStudentId
          ? [String(data.assignedStudentId)]
          : [];
      const storedName = String(data.fullName || data.displayName || '').trim();
      const authName = displayName.trim();
      const normalizedEmail = email.trim().toLowerCase();
      const resolvedName =
        storedName && storedName.toLowerCase() !== normalizedEmail
          ? storedName
          : authName && authName.toLowerCase() !== normalizedEmail
            ? authName
            : '';
      return {
        role: (data.role as UserRole) || 'assistant',
        displayName: resolvedName,
        schoolName: String(data.schoolName || 'Заклад загальної середньої освіти'),
        studentIds,
      };
    }

    // Bootstrapped admin self-initialization if logging in for the very first time
    const isBootstrappedAdmin = email.toLowerCase() === 'sinedmak1991@gmail.com';
    if (isBootstrappedAdmin) {
      const authName = displayName.trim();
      const hasRealName = authName && authName.toLowerCase() !== email.trim().toLowerCase();
      const cleanName = clip(hasRealName ? authName : 'Адміністратор', 120);
      await setDoc(ref, {
        uid,
        email: clip(email, 254),
        displayName: cleanName,
        role: 'admin',
        schoolName: 'Заклад загальної середньої освіти',
        studentIds: [],
        ...(hasLocalPrivacyAcceptance() ? { privacyAcceptedAt: serverTimestamp() } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        role: 'admin',
        displayName: hasRealName ? cleanName : '',
        schoolName: 'Заклад загальної середньої освіти',
        studentIds: [],
      };
    }

    // Check if /admins/{uid} exists
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (adminSnap.exists()) {
      const adminData = adminSnap.data();
      const adminStoredName = String(adminData?.fullName || adminData?.displayName || '').trim();
      const authName = displayName.trim();
      const normalizedEmail = email.trim().toLowerCase();
      const preferredName =
        adminStoredName && adminStoredName.toLowerCase() !== normalizedEmail
          ? adminStoredName
          : authName && authName.toLowerCase() !== normalizedEmail
            ? authName
            : '';
      const cleanName = clip(preferredName || 'Адміністратор', 120);
      await setDoc(ref, {
        uid,
        email: clip(email, 254),
        displayName: cleanName,
        role: 'admin',
        schoolName: 'Заклад загальної середньої освіти',
        studentIds: [],
        ...(hasLocalPrivacyAcceptance() ? { privacyAcceptedAt: serverTimestamp() } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        role: 'admin',
        displayName: preferredName ? cleanName : '',
        schoolName: 'Заклад загальної середньої освіти',
        studentIds: [],
      };
    }

  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  throw new Error(
    'Профіль користувача не знайдено у базі. Зверніться до адміністратора закладу для налаштування доступу.'
  );
}

export async function loadFirestoreDataset(
  uid: string,
  role: UserRole,
  fallbackEmail: string,
  fallbackName: string,
  assignedStudentIds: string[] = []
): Promise<AppDataset> {
  const dataset: AppDataset = { assistants: {}, students: {}, users: [] };
  const isStaff = role === 'admin' || role === 'assistant';

  // 1. Run independent top-level queries (users, assistants, students) in parallel
  const fetchUsers = async (): Promise<ManagedUser[]> => {
    if (role !== 'admin') return [];
    const usersPath = 'users';
    try {
      const usersSnap = await getDocs(query(collection(db, usersPath), limit(200)));
      return usersSnap.docs.map((uDoc) => {
        const d = uDoc.data();
        const studentIds = Array.isArray(d.studentIds)
          ? d.studentIds.map(String)
          : d.assignedStudentId
            ? [String(d.assignedStudentId)]
            : [];
        return {
          uid: uDoc.id,
          fullName: String(d.fullName || d.displayName || ''),
          email: String(d.email || ''),
          role: (d.role as UserRole) || 'assistant',
          studentIds,
          institutionName: String(d.institutionName || ''),
          educationLevel: String(d.educationLevel || ''),
          academicYear: String(d.academicYear || ''),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, usersPath);
    }
  };

  const fetchAssistantDocs = async () => {
    if (!isStaff) return [];
    const asstPath = 'assistants';
    try {
      const q =
        role === 'admin'
          ? query(collection(db, asstPath), limit(50))
          : query(collection(db, asstPath), where('ownerId', '==', uid), limit(5));
      const snap = await getDocs(q);
      return snap.docs;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, asstPath);
    }
  };

  const fetchStudentDocs = async () => {
    const studentsPath = 'students';
    try {
      if (role === 'admin') {
        const snap = await getDocs(query(collection(db, studentsPath), limit(100)));
        return snap.docs;
      }
      if (role === 'assistant') {
        const snap = await getDocs(
          query(collection(db, studentsPath), where('assistantId', '==', uid), limit(20))
        );
        return snap.docs;
      }

      // Parent role: prefer direct getDoc by assigned studentIds from /users/{uid} (avoids collection list)
      const uniqueAssignedIds = Array.from(
        new Set(assignedStudentIds.map((id) => id.trim()).filter(Boolean))
      ).slice(0, 20);

      if (uniqueAssignedIds.length > 0) {
        const directResults = await Promise.allSettled(
          uniqueAssignedIds.map((studentId) => getDoc(doc(db, studentsPath, studentId)))
        );
        const directDocs = [];
        for (const res of directResults) {
          if (res.status === 'fulfilled' && res.value.exists()) {
            directDocs.push(res.value);
          }
        }
        if (directDocs.length > 0) {
          return directDocs;
        }
      }

      // Fallback when parent profile has no studentIds yet: strictly filtered queries by parentUids / parentUid
      const [byArrayRes, bySingleRes] = await Promise.allSettled([
        getDocs(
          query(collection(db, studentsPath), where('parentUids', 'array-contains', uid), limit(10))
        ),
        getDocs(query(collection(db, studentsPath), where('parentUid', '==', uid), limit(10))),
      ]);

      const combined = [];
      if (byArrayRes.status === 'fulfilled') combined.push(...byArrayRes.value.docs);
      if (bySingleRes.status === 'fulfilled') combined.push(...bySingleRes.value.docs);

      if (byArrayRes.status === 'rejected' && bySingleRes.status === 'rejected') {
        throw byArrayRes.reason;
      }

      const seen = new Set<string>();
      const deduped = [];
      for (const d of combined) {
        if (!seen.has(d.id)) {
          seen.add(d.id);
          deduped.push(d);
        }
      }
      return deduped;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, studentsPath);
    }
  };

  const [users, assistantDocs, studentDocs] = await Promise.all([
    fetchUsers(),
    fetchAssistantDocs(),
    fetchStudentDocs(),
  ]);

  dataset.users = users;
  const usersByUid = new Map(users.map((u) => [u.uid, u]));

  // 2. Fetch all assistant subcollections and all student subcollections concurrently
  await Promise.all([
    Promise.all(
      assistantDocs.map(async (docSnap) => {
        const d = docSnap.data();
        const asstId = docSnap.id;
        const matchedUser = usersByUid.get(asstId);
        const assistantInfo: AssistantInfo = {
          id: asstId,
          fullName: String(d.fullName || matchedUser?.fullName || fallbackName),
          email: asstId === uid ? fallbackEmail : matchedUser?.email || '',
          schoolName: String(d.schoolName || ''),
          institutionName: String(d.institutionName || matchedUser?.institutionName || ''),
          educationLevel: String(d.educationLevel || matchedUser?.educationLevel || ''),
          academicYear: String(d.academicYear || matchedUser?.academicYear || ''),
        };

        try {
          const [planSnap, eduSnap] = await Promise.all([
            getDocs(
              query(
                collection(db, `assistants/${asstId}/annualPlan`),
                where('ownerId', '==', asstId),
                limit(100)
              )
            ),
            getDocs(
              query(
                collection(db, `assistants/${asstId}/selfEducation`),
                where('ownerId', '==', asstId),
                limit(100)
              )
            ),
          ]);

          const annualPlan: AnnualPlanItem[] = planSnap.docs
            .map((item) => {
              const data = item.data();
              return {
                id: item.id,
                order: Number(data.order || 0),
                content: String(data.content || ''),
                deadline: String(data.deadline || ''),
                completed: Boolean(data.completed),
              };
            })
            .sort((a, b) => a.order - b.order);

          const selfEducation: SelfEducationItem[] = eduSnap.docs.map((item) => {
            const data = item.data();
            return {
              id: item.id,
              category: data.category || 'courses',
              title: String(data.title || ''),
              date: String(data.date || ''),
              details: String(data.details || ''),
            };
          });

          dataset.assistants[asstId] = {
            assistant: assistantInfo,
            annualPlan,
            selfEducation,
          };
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, `assistants/${asstId}`);
        }
      })
    ),
    Promise.all(
      studentDocs.map(async (sDoc) => {
        const sd = sDoc.data();
        const studentId = sDoc.id;
        const profile: StudentProfile = {
          id: studentId,
          assistantId: String(sd.assistantId || ''),
          parentUid: sd.parentUid ? String(sd.parentUid) : undefined,
          parentUids: Array.isArray(sd.parentUids) ? sd.parentUids.map(String) : undefined,
          parentEmail: sd.parentEmail ? String(sd.parentEmail) : undefined,
          fullName: String(sd.fullName || ''),
          birthDate: String(sd.birthDate || ''),
          grade: String(sd.grade || ''),
          classTeacher: String(sd.classTeacher || ''),
          assistantName: String(sd.assistantName || ''),
          ircConclusionNumber: String(sd.ircConclusionNumber || ''),
          ircConclusionDate: String(sd.ircConclusionDate || ''),
          difficultyCategory: String(sd.difficultyCategory || ''),
          supportLevel: String(sd.supportLevel || ''),
        };

        const bundle = createEmptyStudentBundle(profile);

        try {
          // Load all permitted subcollections in a single parallel batch
          // (staff-only subcollections are strictly NEVER queried for parents)
          const [
            corrSnap,
            schedSnap,
            attSnap,
            diarySnap,
            dynSnap,
            socSnap,
            pwSnap,
            teamSnap,
            meetSnap,
            notesSnap,
          ] = await Promise.all([
            getDocs(
              query(
                collection(db, `students/${studentId}/correctionalClasses`),
                where('studentId', '==', studentId),
                limit(50)
              )
            ),
            getDocs(
              query(
                collection(db, `students/${studentId}/schedule`),
                where('studentId', '==', studentId),
                limit(10)
              )
            ),
            getDocs(
              query(
                collection(db, `students/${studentId}/attendance`),
                where('studentId', '==', studentId),
                limit(250)
              )
            ),
            getDocs(
              query(
                collection(db, `students/${studentId}/diary`),
                where('studentId', '==', studentId),
                limit(200)
              )
            ),
            getDocs(
              query(
                collection(db, `students/${studentId}/dynamics`),
                where('studentId', '==', studentId),
                limit(4)
              )
            ),
            getDocs(
              query(
                collection(db, `students/${studentId}/socialEmotional`),
                where('studentId', '==', studentId),
                limit(2)
              )
            ),
            getDocs(
              query(
                collection(db, `students/${studentId}/parentWork`),
                where('studentId', '==', studentId),
                limit(100)
              )
            ),
            isStaff
              ? getDocs(
                  query(
                    collection(db, `students/${studentId}/supportTeam`),
                    where('studentId', '==', studentId),
                    limit(50)
                  )
                )
              : Promise.resolve(null),
            isStaff
              ? getDocs(
                  query(
                    collection(db, `students/${studentId}/teamMeetings`),
                    where('studentId', '==', studentId),
                    limit(50)
                  )
                )
              : Promise.resolve(null),
            isStaff
              ? getDocs(
                  query(
                    collection(db, `students/${studentId}/notes`),
                    where('studentId', '==', studentId),
                    limit(100)
                  )
                )
              : Promise.resolve(null),
          ]);

          bundle.correctionalClasses = corrSnap.docs.map((item) => {
            const d = item.data();
            return {
              id: item.id,
              title: String(d.title || ''),
              specialistRole: String(d.specialistRole || ''),
              specialistName: String(d.specialistName || ''),
              schedule: String(d.schedule || ''),
              location: String(d.location || ''),
            };
          });

          schedSnap.docs.forEach((item) => {
            const d = item.data();
            const dayKey = d.dayKey as DayKey;
            if (dayKey && d.lessons) {
              bundle.schedule[dayKey] = {
                ...(d.lessons as Record<number, ScheduleLessonSlot>),
              };
            }
          });

          attSnap.docs.forEach((item) => {
            const d = item.data();
            bundle.attendance[item.id] = {
              date: String(d.date || item.id),
              semester: d.semester === 2 ? 2 : 1,
              status: d.status || 'present',
              missedLessons: Number(d.missedLessons || 0),
              note: String(d.note || ''),
            };
          });

          diarySnap.docs.forEach((item) => {
            const d = item.data();
            bundle.diary[item.id] = {
              date: String(d.date || item.id),
              lessons: d.lessons || {},
              daySummary: String(d.daySummary || ''),
            };
          });

          dynSnap.docs.forEach((item) => {
            const d = item.data();
            const sem: 1 | 2 = d.semester === 2 ? 2 : 1;
            if (d.spheres) {
              bundle.dynamics[sem] = {
                ...bundle.dynamics[sem],
                ...(d.spheres as Record<string, DynamicsSphereRow>),
              };
            }
          });

          if (socSnap.docs.length > 0) {
            bundle.socialEmotional =
              (socSnap.docs[0].data().ratings as SocialEmotionalRatings) || {};
          }

          bundle.parentWork = pwSnap.docs
            .map((item) => {
              const d = item.data();
              return {
                id: item.id,
                order: Number(d.order || 0),
                date: String(d.date || ''),
                activityType: String(d.activityType || ''),
                topic: String(d.topic || ''),
              };
            })
            .sort((a, b) => a.order - b.order);

          if (teamSnap) {
            bundle.supportTeam = teamSnap.docs
              .map((item) => {
                const d = item.data();
                return {
                  id: item.id,
                  order: Number(d.order || 0),
                  fullName: String(d.fullName || ''),
                  position: String(d.position || ''),
                };
              })
              .sort((a, b) => a.order - b.order);
          }

          if (meetSnap) {
            bundle.teamMeetings = meetSnap.docs
              .map((item) => {
                const d = item.data();
                return {
                  id: item.id,
                  order: Number(d.order || 0),
                  content: String(d.content || ''),
                  dateLabel: String(d.dateLabel || ''),
                };
              })
              .sort((a, b) => a.order - b.order);
          }

          if (notesSnap) {
            bundle.notes = notesSnap.docs
              .map((item) => {
                const d = item.data();
                return {
                  id: item.id,
                  date: String(d.date || ''),
                  title: String(d.title || ''),
                  content: String(d.content || ''),
                  updatedAt: new Date().toISOString(),
                };
              })
              .sort((a, b) => b.date.localeCompare(a.date));
          }

          dataset.students[studentId] = bundle;
        } catch (error) {
          handleFirestoreError(error, OperationType.LIST, `students/${studentId}`);
        }
      })
    ),
  ]);

  return dataset;
}

// ============================================================================
// ADMIN USER PROVISIONING (Secondary Firebase App + Firestore sync)
// ============================================================================

export async function createManagedUserFs(params: {
  role: 'assistant' | 'parent';
  fullName: string;
  email: string;
  temporaryPassword: string;
  studentIds: string[];
  institutionName?: string;
  educationLevel?: string;
  academicYear?: string;
}): Promise<ManagedUser> {
  // 1. Create Auth account via secondary Firebase App (admin stays signed in!)
  const newUid = await createUserAccountViaSecondaryApp(params.email, params.temporaryPassword);

  const cleanName = clip(params.fullName, 120) || 'Користувач';
  const cleanEmail = clip(params.email, 254);
  const cleanInstitution = clip(params.institutionName || '', 200);
  const cleanEducationLevel = clip(params.educationLevel || '', 100);
  const cleanAcademicYear = clip(params.academicYear || '', 30);
  const boundedStudentIds = params.studentIds.slice(0, 20);

  // 2. Save user profile in /users/{newUid}
  const userPath = `users/${newUid}`;
  try {
    await setDoc(doc(db, 'users', newUid), {
      uid: newUid,
      email: cleanEmail,
      displayName: cleanName,
      role: params.role,
      schoolName: cleanInstitution,
      institutionName: cleanInstitution,
      educationLevel: cleanEducationLevel,
      academicYear: cleanAcademicYear,
      studentIds: boundedStudentIds,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  // 3. If assistant, create /assistants/{newUid} workspace document
  if (params.role === 'assistant') {
    const asstPath = `assistants/${newUid}`;
    try {
      await setDoc(doc(db, 'assistants', newUid), {
        ownerId: newUid,
        fullName: cleanName,
        schoolName: cleanInstitution,
        institutionName: cleanInstitution,
        educationLevel: cleanEducationLevel,
        academicYear: cleanAcademicYear || '2026–2027 н.р.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, asstPath);
    }
  }

  // 4. Sync assigned students in /students/{studentId}
  for (const stuId of boundedStudentIds) {
    const stuPath = `students/${stuId}`;
    try {
      if (params.role === 'parent') {
        await updateDoc(doc(db, 'students', stuId), {
          parentUids: arrayUnion(newUid),
          parentUid: newUid,
          parentEmail: cleanEmail,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(doc(db, 'students', stuId), {
          assistantId: newUid,
          assistantName: cleanName,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, stuPath);
    }
  }

  return {
    uid: newUid,
    fullName: cleanName,
    email: cleanEmail,
    role: params.role,
    studentIds: boundedStudentIds,
    institutionName: cleanInstitution,
    educationLevel: cleanEducationLevel,
    academicYear: cleanAcademicYear,
    createdAt: new Date().toISOString().slice(0, 10),
  };
}

export async function updateManagedUserProfileFs(
  user: ManagedUser,
  updates: {
    fullName: string;
    role: UserRole;
    studentIds: string[];
    institutionName?: string;
    educationLevel?: string;
    academicYear?: string;
  }
) {
  const cleanName = clip(updates.fullName, 120) || 'Користувач';
  const nextRole = updates.role;
  const cleanInstitution = clip(updates.institutionName || '', 200);
  const cleanEducationLevel = clip(updates.educationLevel || '', 100);
  const cleanAcademicYear = clip(updates.academicYear || '', 30);
  const boundedNext = nextRole === 'admin' ? [] : updates.studentIds.slice(0, 20);
  const previousStudentIds = user.studentIds || [];

  // 1. Update /users/{uid}
  const userPath = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      displayName: cleanName,
      role: nextRole,
      schoolName: cleanInstitution,
      institutionName: cleanInstitution,
      educationLevel: cleanEducationLevel,
      academicYear: cleanAcademicYear,
      studentIds: boundedNext,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  // 2. Sync /admins/{uid} when user is admin (or demoted from admin)
  const adminRef = doc(db, 'admins', user.uid);
  if (nextRole === 'admin') {
    try {
      await setDoc(
        adminRef,
        {
          role: 'admin',
          displayName: cleanName,
          fullName: cleanName,
          institutionName: cleanInstitution,
          educationLevel: cleanEducationLevel,
          academicYear: cleanAcademicYear,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `admins/${user.uid}`);
    }
  } else if (user.role === 'admin') {
    try {
      const adminSnap = await getDoc(adminRef);
      if (adminSnap.exists()) {
        await deleteDoc(adminRef);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `admins/${user.uid}`);
    }
  }

  // 3. Sync /assistants/{uid} workspace doc if role is assistant
  if (nextRole === 'assistant') {
    const asstRef = doc(db, 'assistants', user.uid);
    try {
      const asstSnap = await getDoc(asstRef);
      if (asstSnap.exists()) {
        await updateDoc(asstRef, {
          fullName: cleanName,
          schoolName: cleanInstitution,
          institutionName: cleanInstitution,
          educationLevel: cleanEducationLevel,
          academicYear: cleanAcademicYear || '2026–2027 н.р.',
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(asstRef, {
          ownerId: user.uid,
          fullName: cleanName,
          schoolName: cleanInstitution,
          institutionName: cleanInstitution,
          educationLevel: cleanEducationLevel,
          academicYear: cleanAcademicYear || '2026–2027 н.р.',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `assistants/${user.uid}`);
    }
  }

  // 4. Clean up old parent links if user was previously a parent
  if (user.role === 'parent') {
    const toRemoveParent =
      nextRole === 'parent'
        ? previousStudentIds.filter((id) => !boundedNext.includes(id))
        : previousStudentIds;

    for (const stuId of toRemoveParent) {
      try {
        const stuRef = doc(db, 'students', stuId);
        const stuSnap = await getDoc(stuRef);
        if (!stuSnap.exists()) continue;
        const stuData = stuSnap.data();
        const existingParentUids = Array.isArray(stuData.parentUids)
          ? stuData.parentUids.filter((id): id is string => typeof id === 'string' && id !== user.uid)
          : [];
        const nextPrimaryParentUid =
          stuData.parentUid === user.uid
            ? existingParentUids[0] || ''
            : typeof stuData.parentUid === 'string'
              ? stuData.parentUid
              : '';
        await updateDoc(stuRef, {
          parentUids: arrayRemove(user.uid),
          parentUid: nextPrimaryParentUid,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `students/${stuId}`);
      }
    }
  }

  // 5. Apply current parent or assistant links on assigned students
  if (nextRole === 'parent') {
    const toAddParent =
      user.role === 'parent'
        ? boundedNext.filter((id) => !previousStudentIds.includes(id))
        : boundedNext;

    for (const stuId of toAddParent) {
      try {
        await updateDoc(doc(db, 'students', stuId), {
          parentUids: arrayUnion(user.uid),
          parentUid: user.uid,
          parentEmail: clip(user.email, 254),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `students/${stuId}`);
      }
    }
  } else if (nextRole === 'assistant') {
    // Update all currently assigned students so both new links and renamed assistantName stay synced
    for (const stuId of boundedNext) {
      try {
        await updateDoc(doc(db, 'students', stuId), {
          assistantId: user.uid,
          assistantName: clip(cleanName, 150),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `students/${stuId}`);
      }
    }
  }
}

export async function deleteManagedUserFs(
  user: ManagedUser,
  extraLinkedStudentIds: string[] = []
): Promise<void> {
  // 1. If the user is a parent, remove their UID from parentUids / parentUid on linked student cards
  if (user.role === 'parent') {
    const linkedStudentIds = Array.from(
      new Set([...(user.studentIds || []), ...extraLinkedStudentIds])
    );
    for (const stuId of linkedStudentIds) {
      const stuPath = `students/${stuId}`;
      try {
        const stuRef = doc(db, 'students', stuId);
        const stuSnap = await getDoc(stuRef);
        if (!stuSnap.exists()) continue;
        const stuData = stuSnap.data();
        const existingParentUids = Array.isArray(stuData.parentUids)
          ? stuData.parentUids.filter((id): id is string => typeof id === 'string' && id !== user.uid)
          : [];
        const hasUidInArray =
          Array.isArray(stuData.parentUids) && stuData.parentUids.includes(user.uid);
        const isPrimaryParent = stuData.parentUid === user.uid;
        if (!hasUidInArray && !isPrimaryParent) continue;

        const nextPrimaryParentUid = isPrimaryParent
          ? existingParentUids[0] || ''
          : typeof stuData.parentUid === 'string'
            ? stuData.parentUid
            : '';

        const updatePayload: Record<string, unknown> = {
          parentUids: arrayRemove(user.uid),
          parentUid: nextPrimaryParentUid,
          updatedAt: serverTimestamp(),
        };
        if (
          isPrimaryParent &&
          typeof stuData.parentEmail === 'string' &&
          stuData.parentEmail.toLowerCase() === (user.email || '').toLowerCase()
        ) {
          updatePayload.parentEmail = '';
        }

        await updateDoc(stuRef, updatePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, stuPath);
      }
    }
  }

  // 2. If deleting another admin account, remove their /admins/{uid} registry doc so admin access is fully revoked
  if (user.role === 'admin') {
    const adminPath = `admins/${user.uid}`;
    try {
      const adminRef = doc(db, 'admins', user.uid);
      const adminSnap = await getDoc(adminRef);
      if (adminSnap.exists()) {
        await deleteDoc(adminRef);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, adminPath);
    }
  }

  // 3. Delete user profile document from /users/{uid}
  const userPath = `users/${user.uid}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

// ============================================================================
// FIRESTORE MUTATIONS (strictly aligned with firebase-blueprint.json & rules)
// ============================================================================

export async function saveStudentProfileFs(profile: StudentProfile, isNew: boolean) {
  const path = `students/${profile.id}`;
  try {
    const ref = doc(db, 'students', profile.id);
    const parentUids = Array.from(
      new Set([
        ...(profile.parentUids || []),
        ...(profile.parentUid ? [profile.parentUid] : []),
      ])
    ).slice(0, 10);

    const payload: Record<string, unknown> = {
      assistantId: clip(profile.assistantId, 128),
      parentUid: clip(profile.parentUid || '', 128),
      parentUids,
      parentEmail: clip(profile.parentEmail || '', 254),
      fullName: clip(profile.fullName, 150) || 'Учень',
      birthDate: clip(profile.birthDate, 30),
      grade: clip(profile.grade, 30) || '1-А',
      classTeacher: clip(profile.classTeacher, 150),
      assistantName: clip(profile.assistantName, 150),
      ircConclusionNumber: clip(profile.ircConclusionNumber, 100),
      ircConclusionDate: clip(profile.ircConclusionDate, 30),
      difficultyCategory: clip(profile.difficultyCategory, 300),
      supportLevel: clip(profile.supportLevel, 60),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(ref, payload);
    } else {
      delete payload.assistantId;
      await updateDoc(ref, payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

const STUDENT_SUBCOLLECTIONS = [
  'correctionalClasses',
  'supportTeam',
  'teamMeetings',
  'schedule',
  'attendance',
  'diary',
  'dynamics',
  'socialEmotional',
  'parentWork',
  'notes',
] as const;

export async function deleteStudentFs(
  studentId: string,
  role: UserRole,
  linkedUserUids: string[] = []
): Promise<void> {
  if (role !== 'admin' && role !== 'assistant') {
    throw new Error('Недостатньо прав для видалення картки учня.');
  }

  const studentPath = `students/${studentId}`;

  // 1. Delete all subcollection documents BEFORE deleting the parent student doc
  // (Firestore rules verify studentExists(studentId) on subcollection delete)
  try {
    await Promise.all(
      STUDENT_SUBCOLLECTIONS.map(async (subcol) => {
        const subPath = `students/${studentId}/${subcol}`;
        for (let pass = 0; pass < 10; pass++) {
          const snap = await getDocs(
            query(collection(db, subPath), where('studentId', '==', studentId), limit(200))
          );
          if (snap.empty) break;
          await Promise.all(snap.docs.map((item) => deleteDoc(item.ref)));
          if (snap.size < 200) break;
        }
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, studentPath);
  }

  // 2. Delete the student profile document from /students/{studentId}
  try {
    await deleteDoc(doc(db, 'students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, studentPath);
  }

  // 3. For admin role, unlink deleted studentId from linked /users/{uid} profiles
  // (Assistants do not have permission to edit other users' /users documents)
  if (role === 'admin' && linkedUserUids.length > 0) {
    const uniqueUids = Array.from(new Set(linkedUserUids.filter(Boolean)));
    await Promise.allSettled(
      uniqueUids.map(async (uid) => {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) return;
        const data = userSnap.data();
        const hasInArray =
          Array.isArray(data.studentIds) && data.studentIds.includes(studentId);
        const hasAssignedField = data.assignedStudentId === studentId;
        if (!hasInArray && !hasAssignedField) return;

        const updatePayload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (hasInArray) {
          updatePayload.studentIds = arrayRemove(studentId);
        }
        if (hasAssignedField) {
          const remaining = Array.isArray(data.studentIds)
            ? data.studentIds.filter((id): id is string => typeof id === 'string' && id !== studentId)
            : [];
          updatePayload.assignedStudentId = remaining[0] || '';
        }
        await updateDoc(userRef, updatePayload);
      })
    );
  }
}

export async function saveDiaryDayFs(studentId: string, assistantId: string, record: DiaryDayRecord) {
  const path = `students/${studentId}/diary/${record.date}`;
  try {
    const ref = doc(db, 'students', studentId, 'diary', record.date);
    await setDoc(ref, {
      studentId,
      assistantId,
      date: record.date,
      lessons: record.lessons,
      daySummary: clip(record.daySummary, 1500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAttendanceFs(studentId: string, assistantId: string, record: AttendanceRecord) {
  const path = `students/${studentId}/attendance/${record.date}`;
  try {
    const ref = doc(db, 'students', studentId, 'attendance', record.date);
    await setDoc(ref, {
      studentId,
      assistantId,
      date: record.date,
      semester: record.semester,
      status: record.status,
      missedLessons: Math.max(0, Math.min(12, Math.round(record.missedLessons))),
      note: clip(record.note, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveScheduleDayFs(
  studentId: string,
  assistantId: string,
  dayKey: DayKey,
  lessons: Record<number, ScheduleLessonSlot>
) {
  const path = `students/${studentId}/schedule/${dayKey}`;
  try {
    const ref = doc(db, 'students', studentId, 'schedule', dayKey);
    await setDoc(ref, {
      studentId,
      assistantId,
      dayKey,
      lessons,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveDynamicsFs(
  studentId: string,
  assistantId: string,
  semester: 1 | 2,
  spheres: Record<string, DynamicsSphereRow>
) {
  const docId = semester === 1 ? 'sem1' : 'sem2';
  const path = `students/${studentId}/dynamics/${docId}`;
  try {
    const ref = doc(db, 'students', studentId, 'dynamics', docId);
    await setDoc(ref, {
      studentId,
      assistantId,
      semester,
      spheres,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveSocialEmotionalFs(
  studentId: string,
  assistantId: string,
  ratings: SocialEmotionalRatings
) {
  const path = `students/${studentId}/socialEmotional/skills`;
  try {
    const ref = doc(db, 'students', studentId, 'socialEmotional', 'skills');
    await setDoc(ref, {
      studentId,
      assistantId,
      ratings,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAnnualPlanItemFs(ownerId: string, item: AnnualPlanItem, isNew: boolean) {
  const path = `assistants/${ownerId}/annualPlan/${item.id}`;
  try {
    const ref = doc(db, 'assistants', ownerId, 'annualPlan', item.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId,
        order: item.order,
        content: clip(item.content, 1000) || 'Пункт плану',
        deadline: clip(item.deadline, 120),
        completed: Boolean(item.completed),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        order: item.order,
        content: clip(item.content, 1000) || 'Пункт плану',
        deadline: clip(item.deadline, 120),
        completed: Boolean(item.completed),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteAnnualPlanItemFs(ownerId: string, itemId: string) {
  const path = `assistants/${ownerId}/annualPlan/${itemId}`;
  try {
    await deleteDoc(doc(db, 'assistants', ownerId, 'annualPlan', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSelfEducationItemFs(ownerId: string, item: SelfEducationItem, isNew: boolean) {
  const path = `assistants/${ownerId}/selfEducation/${item.id}`;
  try {
    const ref = doc(db, 'assistants', ownerId, 'selfEducation', item.id);
    if (isNew) {
      await setDoc(ref, {
        ownerId,
        category: item.category,
        title: clip(item.title, 500) || 'Захід самоосвіти',
        date: clip(item.date, 60),
        details: clip(item.details, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        category: item.category,
        title: clip(item.title, 500) || 'Захід самоосвіти',
        date: clip(item.date, 60),
        details: clip(item.details, 1000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSelfEducationItemFs(ownerId: string, itemId: string) {
  const path = `assistants/${ownerId}/selfEducation/${itemId}`;
  try {
    await deleteDoc(doc(db, 'assistants', ownerId, 'selfEducation', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCorrectionalClassFs(
  studentId: string,
  assistantId: string,
  item: CorrectionalClass,
  isNew: boolean
) {
  const path = `students/${studentId}/correctionalClasses/${item.id}`;
  try {
    const ref = doc(db, 'students', studentId, 'correctionalClasses', item.id);
    if (isNew) {
      await setDoc(ref, {
        studentId,
        assistantId,
        title: clip(item.title, 200) || 'Заняття',
        specialistRole: clip(item.specialistRole, 150),
        specialistName: clip(item.specialistName, 150),
        schedule: clip(item.schedule, 200),
        location: clip(item.location, 150),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: clip(item.title, 200) || 'Заняття',
        specialistRole: clip(item.specialistRole, 150),
        specialistName: clip(item.specialistName, 150),
        schedule: clip(item.schedule, 200),
        location: clip(item.location, 150),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCorrectionalClassFs(studentId: string, itemId: string) {
  const path = `students/${studentId}/correctionalClasses/${itemId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId, 'correctionalClasses', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSupportTeamMemberFs(
  studentId: string,
  assistantId: string,
  item: SupportTeamMember,
  isNew: boolean
) {
  const path = `students/${studentId}/supportTeam/${item.id}`;
  try {
    const ref = doc(db, 'students', studentId, 'supportTeam', item.id);
    if (isNew) {
      await setDoc(ref, {
        studentId,
        assistantId,
        order: item.order,
        fullName: clip(item.fullName, 150) || 'Учасник команди',
        position: clip(item.position, 200) || 'Фахівець',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        order: item.order,
        fullName: clip(item.fullName, 150) || 'Учасник команди',
        position: clip(item.position, 200) || 'Фахівець',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSupportTeamMemberFs(studentId: string, itemId: string) {
  const path = `students/${studentId}/supportTeam/${itemId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId, 'supportTeam', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTeamMeetingFs(
  studentId: string,
  assistantId: string,
  item: TeamMeeting,
  isNew: boolean
) {
  const path = `students/${studentId}/teamMeetings/${item.id}`;
  try {
    const ref = doc(db, 'students', studentId, 'teamMeetings', item.id);
    if (isNew) {
      await setDoc(ref, {
        studentId,
        assistantId,
        order: item.order,
        content: clip(item.content, 1000) || 'Засідання',
        dateLabel: clip(item.dateLabel, 100) || '—',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        order: item.order,
        content: clip(item.content, 1000) || 'Засідання',
        dateLabel: clip(item.dateLabel, 100) || '—',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteTeamMeetingFs(studentId: string, itemId: string) {
  const path = `students/${studentId}/teamMeetings/${itemId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId, 'teamMeetings', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveParentWorkFs(
  studentId: string,
  assistantId: string,
  item: ParentWorkItem,
  isNew: boolean
) {
  const path = `students/${studentId}/parentWork/${item.id}`;
  try {
    const ref = doc(db, 'students', studentId, 'parentWork', item.id);
    if (isNew) {
      await setDoc(ref, {
        studentId,
        assistantId,
        order: item.order,
        date: clip(item.date, 30),
        activityType: clip(item.activityType, 200) || 'Консультація',
        topic: clip(item.topic, 1000) || 'Спілкування з батьками',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        order: item.order,
        date: clip(item.date, 30),
        activityType: clip(item.activityType, 200) || 'Консультація',
        topic: clip(item.topic, 1000) || 'Спілкування з батьками',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteParentWorkFs(studentId: string, itemId: string) {
  const path = `students/${studentId}/parentWork/${itemId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId, 'parentWork', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePrivateNoteFs(
  studentId: string,
  assistantId: string,
  note: PrivateNote,
  isNew: boolean
) {
  const path = `students/${studentId}/notes/${note.id}`;
  try {
    const ref = doc(db, 'students', studentId, 'notes', note.id);
    if (isNew) {
      await setDoc(ref, {
        studentId,
        assistantId,
        date: clip(note.date, 30),
        title: clip(note.title, 200),
        content: clip(note.content, 5000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        date: clip(note.date, 30),
        title: clip(note.title, 200),
        content: clip(note.content, 5000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deletePrivateNoteFs(studentId: string, noteId: string) {
  const path = `students/${studentId}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function computeAttendanceStats(
  attendance: Record<string, { semester: 1 | 2; status: string; missedLessons: number }>
) {
  const stats = {
    sem1: { presentDays: 0, absentDays: 0, partialDays: 0, missedLessons: 0 },
    sem2: { presentDays: 0, absentDays: 0, partialDays: 0, missedLessons: 0 },
  };
  Object.values(attendance).forEach((rec) => {
    const target = rec.semester === 2 ? stats.sem2 : stats.sem1;
    if (rec.status === 'present') {
      target.presentDays += 1;
    } else if (rec.status === 'partial') {
      target.partialDays += 1;
      target.missedLessons += rec.missedLessons || 0;
    } else {
      target.absentDays += 1;
      target.missedLessons += rec.missedLessons || 0;
    }
  });
  return stats;
}

export function getAssistantDataSafe(
  dataset: AppDataset,
  assistantId: string
): AssistantJournalData | undefined {
  return dataset.assistants[assistantId];
}
