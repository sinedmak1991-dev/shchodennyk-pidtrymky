import type {
  DayKey,
  LessonObservation,
  ScheduleLessonSlot,
  SectionId,
  SelfEducationCategory,
  UserRole,
  WeeklySchedule,
} from '../types/journal';

export const DEFAULT_INSTITUTION_NAME = 'Гімназія №30 Хмельницької міської ради';
export const DEFAULT_EDUCATION_LEVEL = 'Початкова школа (1–4 класи)';
export const DEFAULT_ACADEMIC_YEAR = '2026–2027 н.р.';

export const EDUCATION_LEVEL_OPTIONS = [
  'Початкова школа (1–4 класи)',
  'Базова середня освіта (5–9 класи)',
  'Початкова та базова школа (1–9 класи)',
  'Старша школа (10–11 класи)',
] as const;

export interface NavSectionMeta {
  id: SectionId;
  numberLabel: string;
  title: string;
  shortTitle: string;
  group: 'admin' | 'assistant' | 'student' | 'daily' | 'evaluation';
  roles: UserRole[];
}

/**
 * Повна структура розділів із точним розмежуванням доступу:
 * Батьки БАЧАТЬ виключно: Загальні відомості (4), Корекційно-розвиткові заняття (5),
 * Розклад уроків (8), Облік відвідування (9), Щоденник спостережень (10),
 * Аналіз динаміки розвитку (11), Соціально-емоційний розвиток (12), Робота з батьками (13).
 * Батьки НЕ БАЧАТЬ: Посадові обов'язки (1), Річний план (2), Самоосвіту (3),
 * Склад команди (6), Графік засідань (7), Нотатки (14).
 */
export const JOURNAL_SECTIONS: NavSectionMeta[] = [
  {
    id: 'adminOverview',
    numberLabel: '00',
    title: 'Панель адміністратора',
    shortTitle: 'Огляд закладу',
    group: 'admin',
    roles: ['admin'],
  },
  {
    id: 'diary',
    numberLabel: '10',
    title: 'Щоденник спостережень',
    shortTitle: 'Щоденник',
    group: 'daily',
    roles: ['admin', 'assistant', 'parent'],
  },
  {
    id: 'attendance',
    numberLabel: '09',
    title: 'Облік відвідування уроків',
    shortTitle: 'Відвідування',
    group: 'daily',
    roles: ['admin', 'assistant', 'parent'],
  },
  {
    id: 'schedule',
    numberLabel: '08',
    title: 'Розклад уроків',
    shortTitle: 'Розклад',
    group: 'daily',
    roles: ['admin', 'assistant', 'parent'],
  },
  {
    id: 'studentProfile',
    numberLabel: '04',
    title: 'Загальні відомості про учня з ООП',
    shortTitle: 'Картка учня',
    group: 'student',
    roles: ['admin', 'assistant', 'parent'],
  },
  {
    id: 'correctionalClasses',
    numberLabel: '05',
    title: 'Корекційно-розвиткові заняття',
    shortTitle: 'Корекційні заняття',
    group: 'student',
    roles: ['admin', 'assistant', 'parent'],
  },
  {
    id: 'supportTeam',
    numberLabel: '06',
    title: 'Склад команди супроводу',
    shortTitle: 'Команда супроводу',
    group: 'student',
    roles: ['admin', 'assistant'],
  },
  {
    id: 'teamMeetings',
    numberLabel: '07',
    title: 'Графік засідань команди супроводу',
    shortTitle: 'Засідання команди',
    group: 'student',
    roles: ['admin', 'assistant'],
  },
  {
    id: 'dynamics',
    numberLabel: '11',
    title: 'Аналіз динаміки розвитку',
    shortTitle: 'Динаміка розвитку',
    group: 'evaluation',
    roles: ['admin', 'assistant', 'parent'],
  },
  {
    id: 'socialEmotional',
    numberLabel: '12',
    title: 'Соціально-емоційний розвиток',
    shortTitle: 'Соц.-емоц. навички',
    group: 'evaluation',
    roles: ['admin', 'assistant', 'parent'],
  },
  {
    id: 'parentWork',
    numberLabel: '13',
    title: 'Робота з батьками',
    shortTitle: 'Робота з батьками',
    group: 'evaluation',
    roles: ['admin', 'assistant', 'parent'],
  },
  {
    id: 'notes',
    numberLabel: '14',
    title: 'Нотатки асистента',
    shortTitle: 'Нотатки',
    group: 'evaluation',
    roles: ['admin', 'assistant'],
  },
  {
    id: 'duties',
    numberLabel: '01',
    title: "Посадові обов'язки асистента",
    shortTitle: "Посадові обов'язки",
    group: 'assistant',
    roles: ['admin', 'assistant'],
  },
  {
    id: 'annualPlan',
    numberLabel: '02',
    title: 'Річний план асистента',
    shortTitle: 'Річний план',
    group: 'assistant',
    roles: ['admin', 'assistant'],
  },
  {
    id: 'selfEducation',
    numberLabel: '03',
    title: 'Самоосвіта асистента',
    shortTitle: 'Самоосвіта',
    group: 'assistant',
    roles: ['admin', 'assistant'],
  },
];

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Адміністратор',
  assistant: 'Асистент учителя',
  parent: 'Батьки (лише перегляд)',
};

export const SELF_EDUCATION_CATEGORIES: Record<SelfEducationCategory, string> = {
  publishing: 'Видавнича діяльність',
  courses: 'Курси підвищення кваліфікації',
  webinars: 'Вебінари та семінари',
  literature: 'Методична література',
};

export const WEEKDAYS: { key: DayKey; label: string; short: string; jsDay: number }[] = [
  { key: 'mon', label: 'Понеділок', short: 'Пн', jsDay: 1 },
  { key: 'tue', label: 'Вівторок', short: 'Вт', jsDay: 2 },
  { key: 'wed', label: 'Середа', short: 'Ср', jsDay: 3 },
  { key: 'thu', label: 'Четвер', short: 'Чт', jsDay: 4 },
  { key: 'fri', label: "П'ятниця", short: 'Пт', jsDay: 5 },
];

export const ADAPTATION_LABELS: Record<ScheduleLessonSlot['adaptationType'], string> = {
  none: 'Загальна програма',
  adaptation: 'Адаптація',
  modification: 'Модифікація',
  both: 'Адаптація + Модифікація',
};

export const SUPPORT_LEVEL_OPTIONS = [
  'І рівень підтримки',
  'ІІ рівень підтримки',
  'ІІІ рівень підтримки',
  'ІV рівень підтримки',
  'V рівень підтримки',
];

export const DIFFICULTY_CATEGORY_OPTIONS = [
  'Інтелектуальні труднощі',
  'Функціональні (сенсорні, моторні, мовленнєві) труднощі',
  'Фізичні труднощі',
  'Навчальні труднощі',
  'Соціоадаптаційні / соціокультурні труднощі',
  'Комплексні труднощі (поєднання категорій)',
];

// Розділ 10: Точні опції Щоденника спостережень
export const DIARY_OPTIONS = {
  taskContent: [
    { id: 'adapted', label: 'Адаптована' },
    { id: 'modified', label: 'Модифікована' },
  ],
  behavior: [
    { id: 'easily_distracted', label: 'Легко відволікається' },
    { id: 'tires_quickly', label: 'Швидко втомлюється' },
    { id: 'focused', label: 'Працює зосереджено' },
    { id: 'agitated', label: 'Схвильованість' },
    { id: 'anxious', label: 'Тривожність' },
  ],
  learningActivity: [
    { id: 'active', label: 'Активність' },
    { id: 'willing_to_learn', label: 'Бажання вчитися' },
    { id: 'indifference', label: 'Байдужість' },
    { id: 'unwilling_to_learn', label: 'Небажання вчитися' },
  ],
  mastery: [
    { id: 'good', label: 'Добре' },
    { id: 'mild', label: 'Легкі труднощі' },
    { id: 'moderate', label: 'Помірні труднощі' },
    { id: 'severe', label: 'Важкі труднощі засвоєння матеріалу' },
  ] as const,
  teacherInteraction: [
    { id: 'whole_class', label: 'Сприймає звернення разом з усім класом' },
    { id: 'personal_address', label: 'Потребує особистого звернення' },
    { id: 'makes_contact', label: 'Йде на контакт' },
    { id: 'conflicts_ignores', label: 'Конфліктує (ігнорує)' },
    { id: 'periodic', label: 'Сприймає періодично' },
  ],
  assistantInteraction: [
    { id: 'partial_help', label: 'Часткова допомога' },
    { id: 'full_help', label: 'Повна допомога' },
    { id: 'independent', label: 'Може самостійно виконати' },
    { id: 'verbal_prompt', label: 'Потребує усної підказки' },
    { id: 'guiding_question', label: 'Навідне питання' },
    { id: 'extra_concentration', label: 'Додаткова концентрація' },
    { id: 'organizational_help', label: 'Організаційна допомога' },
  ],
  peerInteraction: [
    { id: 'good_own_initiative', label: 'Гарний контакт з власної ініціативи' },
    { id: 'periodic_good', label: 'Періодично добрий контакт' },
    { id: 'assistant_initiated', label: 'Ініційований асистентом' },
    { id: 'limited_contact', label: 'Обмежений контакт' },
    { id: 'no_contact_indifference', label: 'Жодного контакту / байдужість' },
    { id: 'ignoring', label: 'Ігнорування' },
  ],
};

// Розділ 11: 6 фіксованих сфер розвитку
export const DYNAMICS_SPHERES = [
  { key: 'intellectual', number: 1, title: 'Розвиток інтелектуальної сфери' },
  { key: 'sensory_motor', number: 2, title: 'Розвиток сенсорної, моторної сфери' },
  { key: 'speech', number: 3, title: 'Розвиток мовленнєвої сфери' },
  { key: 'emotional_volitional', number: 4, title: 'Розвиток емоційно-вольової сфери' },
  { key: 'physical', number: 5, title: 'Розвиток фізичних здібностей' },
  { key: 'learning_difficulties', number: 6, title: 'Подолання навчальних труднощів' },
];

// Розділ 12: Соціально-емоційний розвиток (3 категорії, 15 навичок)
export interface SocialSkillCategory {
  id: string;
  title: string;
  skills: { id: string; label: string }[];
}

export const SOCIAL_EMOTIONAL_CATEGORIES: SocialSkillCategory[] = [
  {
    id: 'social_behavior',
    title: 'Соціальна поведінка',
    skills: [
      { id: 'sb_respect_others', label: 'Поважає інших у шкільному середовищі' },
      { id: 'sb_friendly_care', label: 'Виявляє привітність і піклування' },
      { id: 'sb_gratitude', label: 'Виражає вдячність' },
      { id: 'sb_class_rules', label: 'Поважає правила у класі' },
      { id: 'sb_acceptable_behavior', label: 'Виявляє прийнятну поведінку в соціальних ситуаціях' },
    ],
  },
  {
    id: 'self_control',
    title: 'Самоконтроль у навчанні та поведінці',
    skills: [
      { id: 'sc_raise_hand', label: 'Привертає увагу підняттям руки' },
      { id: 'sc_constructive_criticism', label: 'Змінює поведінку внаслідок конструктивної критики' },
      { id: 'sc_initiate_accept', label: 'Ініціює або приймає діяльність з іншими' },
    ],
  },
  {
    id: 'general_learning',
    title: 'Загальнонавчальні навички',
    skills: [
      { id: 'gl_positive_attitude', label: 'Виявляє позитивне ставлення до навчання' },
      { id: 'gl_group_work', label: 'Здатен до групових видів діяльності' },
      { id: 'gl_independent_work', label: 'Може працювати самостійно' },
      { id: 'gl_ask_help', label: 'Звертається за допомогою, коли це потрібно' },
      { id: 'gl_workspace', label: 'Вміє організувати робоче місце' },
      { id: 'gl_use_schedule', label: 'Вміє користуватися розкладом' },
      { id: 'gl_move_classrooms', label: 'Вміє пересуватися між аудиторіями' },
    ],
  },
];

// Розділ 1: Посадові обов'язки асистента вчителя (довідковий розділ)
export const ASSISTANT_DUTIES_BLOCKS = [
  {
    number: '01',
    title: 'Організаційна функція',
    items: [
      'Допомагає в організації освітнього процесу в класі з інклюзивним навчанням відповідно до індивідуальної програми розвитку (ІПР).',
      'Надає допомогу учням з особливими освітніми потребами в організації робочого місця, підготовці навчального приладдя та орієнтуванні у шкільному просторі.',
      'Сприяє адаптації навчальних матеріалів, візуальних опор, карток-підказок та дидактичних засобів з урахуванням індивідуальних можливостей дитини.',
      'Забезпечує супровід учня під час перерв, харчування, переходу до інших кабінетів, екскурсій та шкільних заходів.',
    ],
  },
  {
    number: '02',
    title: 'Навчально-розвиткова функція',
    items: [
      'Співпрацює з учителем класу у реалізації цілей ІПР: підтримує концентрацію уваги учня, надає дозовані словесні та візуальні підказки.',
      'Спостерігає за динамікою засвоєння навчального матеріалу, темпом роботи та рівнем втомлюваності дитини під час кожного уроку.',
      'Сприяє формуванню навичок самостійної роботи, самоконтролю, планування дій та дотримання шкільних правил.',
      'Веде щоденник спостережень розвитку дитини з ООП та фіксує результати надання підтримки.',
    ],
  },
  {
    number: '03',
    title: 'Діагностична та аналітична функція',
    items: [
      'Бере участь у роботі команди психолого-педагогічного супроводу дитини з особливими освітніми потребами.',
      'Разом із фахівцями команди оцінює сильні сторони, потреби та прогрес учня за підсумками І та ІІ семестрів.',
      'Вносить пропозиції щодо перегляду або коригування адаптацій, модифікацій та стратегій підтримки в ІПР.',
    ],
  },
  {
    number: '04',
    title: 'Прогностична та соціально-адаптаційна функція',
    items: [
      'Сприяє розвитку позитивних міжособистісних стосунків учня з однокласниками, формує інклюзивну культуру та взаємоповагу в класному колективі.',
      'Запобігає виникненню сенсорного перевантаження, емоційної напруги чи конфліктних ситуацій шляхом своєчасної підтримки та перемикання діяльності.',
      'Налагоджує конструктивну комунікацію з батьками (законними представниками) учня, інформує про успіхи та надає практичні рекомендації у межах компетенції.',
    ],
  },
  {
    number: '05',
    title: 'Професійний розвиток та документація',
    items: [
      'Дотримується принципів конфіденційності щодо персональних даних дитини та висновків інклюзивно-ресурсного центру (ІРЦ).',
      'Систематично підвищує професійну кваліфікацію з питань інклюзивної освіти, універсального дизайну навчання та сучасних методик супроводу.',
      'Охайно та своєчасно веде документацію асистента вчителя: річний план, журнал обліку відвідування, щоденник спостережень та графіки супроводу.',
    ],
  },
];

export const ATTENDANCE_STATUS_META: Record<
  string,
  { label: string; short: string; colorClass: string; textClass: string }
> = {
  present: {
    label: 'Присутній',
    short: 'П',
    colorClass: 'bg-emerald-500/15 border-emerald-500/40 dark:bg-emerald-500/20',
    textClass: 'text-emerald-700 dark:text-emerald-300',
  },
  partial: {
    label: 'Часткова присутність',
    short: 'Ч',
    colorClass: 'bg-amber-500/15 border-amber-500/40 dark:bg-amber-500/20',
    textClass: 'text-amber-700 dark:text-amber-300',
  },
  absent_illness: {
    label: 'Пропуск (хвороба)',
    short: 'Х',
    colorClass: 'bg-rose-500/15 border-rose-500/40 dark:bg-rose-500/20',
    textClass: 'text-rose-700 dark:text-rose-300',
  },
  absent_family: {
    label: 'Пропуск (сімейні обставини)',
    short: 'С',
    colorClass: 'bg-sky-500/15 border-sky-500/40 dark:bg-sky-500/20',
    textClass: 'text-sky-700 dark:text-sky-300',
  },
  absent_other: {
    label: 'Пропуск (інша причина)',
    short: 'Н',
    colorClass: 'bg-slate-500/15 border-slate-400/50 dark:bg-slate-600/30',
    textClass: 'text-slate-700 dark:text-slate-300',
  },
};

export const ACADEMIC_MONTHS: {
  key: string; // YYYY-MM
  year: number;
  monthIndex: number; // 0-11
  label: string;
  semester: 1 | 2;
}[] = [
  { key: '2026-09', year: 2026, monthIndex: 8, label: 'Вересень 2026', semester: 1 },
  { key: '2026-10', year: 2026, monthIndex: 9, label: 'Жовтень 2026', semester: 1 },
  { key: '2026-11', year: 2026, monthIndex: 10, label: 'Листопад 2026', semester: 1 },
  { key: '2026-12', year: 2026, monthIndex: 11, label: 'Грудень 2026', semester: 1 },
  { key: '2027-01', year: 2027, monthIndex: 0, label: 'Січень 2027', semester: 2 },
  { key: '2027-02', year: 2027, monthIndex: 1, label: 'Лютий 2027', semester: 2 },
  { key: '2027-03', year: 2027, monthIndex: 2, label: 'Березень 2027', semester: 2 },
  { key: '2027-04', year: 2027, monthIndex: 3, label: 'Квітень 2027', semester: 2 },
  { key: '2027-05', year: 2027, monthIndex: 4, label: 'Травень 2027', semester: 2 },
];

export function createEmptyLessonObservation(
  lessonNumber: number,
  subject = '',
  adaptationType: ScheduleLessonSlot['adaptationType'] = 'none'
): LessonObservation {
  const defaultTaskContent: string[] = [];
  if (adaptationType === 'adaptation') defaultTaskContent.push('adapted');
  if (adaptationType === 'modification') defaultTaskContent.push('modified');
  if (adaptationType === 'both') defaultTaskContent.push('adapted', 'modified');

  return {
    lessonNumber,
    subject,
    topic: '',
    taskContent: defaultTaskContent,
    behavior: [],
    learningActivity: [],
    mastery: '',
    teacherInteraction: [],
    assistantInteraction: [],
    peerInteraction: [],
    comment: '',
  };
}

export function createEmptyWeeklySchedule(): WeeklySchedule {
  return {
    mon: {},
    tue: {},
    wed: {},
    thu: {},
    fri: {},
  };
}

export function getDayKeyFromDate(dateStr: string): DayKey | null {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const jsDay = d.getDay();
  const found = WEEKDAYS.find((w) => w.jsDay === jsDay);
  return found ? found.key : null;
}

export function getSemesterFromDate(dateStr: string): 1 | 2 {
  const month = Number(dateStr.split('-')[1]);
  return month >= 9 && month <= 12 ? 1 : 2;
}
