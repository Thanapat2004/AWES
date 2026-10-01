export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
};

export type AdminUserRow = {
    id: number;
    name: string;
    username: string;
    email: string;
    role: 'admin' | 'supervisor' | 'teacher' | null;
    roleId: number;
    isActive: boolean;
    mustChangePassword: boolean;
    avatarUrl: string | null;
    position: string | null;
    academicStanding: string | null;
    department: string | null;
    isDepartmentHead: boolean;
    workGroup: string | null;
    hasTeacher: boolean;
};

export type UserFormOptions = {
    roles: { id: number; name: string; label: string }[];
    departments: string[];
    workGroups: { id: number; name: string }[];
    prefixes: string[];
    positions: string[];
    academicRanks: string[];
    academicStandings: string[];
    emailDomain: string;
};

export type UserFilters = {
    search: string | null;
    role: string | null;
    department: string | null;
    workGroup: number | null;
    status: string | null;
    sort: 'name' | 'username' | 'email' | 'created_at';
    direction: 'asc' | 'desc';
};

export type PeriodState = 'draft' | 'scheduled' | 'open' | 'ended' | 'closed';

export type AdminPeriod = {
    id: number;
    name: string;
    academicYearId: number;
    yearName: string | null;
    semester: number | null;
    academicYear: string | null;
    isCurrentYear: boolean;
    formKey: string;
    formLabel: string;
    startDate: string | null;
    endDate: string | null;
    opensAt: string | null;
    closesAt: string | null;
    reviewClosesAt: string | null;
    status: 'draft' | 'open' | 'closed';
    state: PeriodState;
    evaluationCount: number;
};

export type AnnouncementAttachment = {
    id: number;
    name: string;
    kind: 'image' | 'pdf' | 'office' | 'other';
    mime: string;
    size: number;
    width: number | null;
    height: number | null;
    isCover: boolean;
    inlineUrl: string | null;
    thumbUrl: string | null;
    downloadUrl: string;
};

export type AnnouncementCardData = {
    id: number;
    title: string;
    excerpt: string;
    category: 'general' | 'evaluation' | 'sar' | 'urgent';
    categoryLabel: string;
    isPinned: boolean;
    publishedAt: string | null;
    coverUrl: string | null;
    attachmentCount: number;
    url: string;
};

export type AnnouncementDetail = AnnouncementCardData & {
    body: string;
    attachments: AnnouncementAttachment[];
};

export type DbColumn = {
    name: string;
    type: string;
    kind:
        | 'string'
        | 'text'
        | 'integer'
        | 'number'
        | 'boolean'
        | 'date'
        | 'datetime'
        | 'time'
        | 'json';
    nullable: boolean;
    default: string | null;
    length: number | null;
    readonly: boolean;
    required: boolean;
    unique: boolean;
    foreign: string | null;
    foreignBrowsable: boolean;
};

export type DbTableMeta = {
    name: string;
    label: string;
    mode: 'crud' | 'read' | 'read_delete' | 'count';
    warn: boolean;
    screen: string | null;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
};

export type DbCell =
    | string
    | number
    | boolean
    | null
    | { truncated: string; full: string };
