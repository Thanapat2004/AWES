export type SarThemeConfig = {
    primary: string;
    pill: string;
    pill_text: string;
    sec1_bg: string;
    sec2_bg: string;
    sec3_bg: string;
    sec4_bg: string;
    sec5_bg: string;
    sec6_bg: string;
    footer_credit: string;
};

export type SarLayoutKey =
    | 'infographic-classic'
    | 'infographic-modern'
    | 'infographic-minimal';

export type SarTemplate = {
    id: number;
    formTitle: string;
    description: string | null;
    layoutKey: SarLayoutKey;
    themeConfig: SarThemeConfig;
    isDefault: boolean;
    academicYear: string | null;
};

export type SarTeachingRow = {
    subject: string;
    hours: number;
};

export type SarSpecialDutyGroup = {
    category: string;
    tasks: string[];
    rating: 'ดีมาก' | 'ดี' | 'พอใช้' | 'ควรพัฒนา';
};

export type SarAchievementRow = {
    code: string;
    students: number;
    pass3Up: number;
    fail: number;
};

export type SarData = {
    academicYear: string;
    fullName: string;
    positionTitle: string;
    serviceDuration: string;
    education: string;
    major: string;
    institution: string;
    department: string;
    profilePhoto: string;
    awardsTerm1: string[];
    awardsTerm2: string[];
    pride: string;
    term1Teaching: SarTeachingRow[];
    term2Teaching: SarTeachingRow[];
    advisorClass: string;
    projects: string[];
    activityPhotos: string[];
    workloadChart: {
        teaching: number;
        advisor: number;
        special: number;
    };
    selfDevelopment: string[];
    research: string[];
    selfEvalText: string;
    specialDuties: SarSpecialDutyGroup[];
    achievementTerm1: SarAchievementRow[];
    achievementTerm2: SarAchievementRow[];
    improvementPlan: string;
    qrUrl: string;
};

export type VisualElement = {
    id: number | string;
    pageNumber: number;
    type: 'text' | 'image' | 'table' | 'chart' | 'shape';
    content: any;
    style: {
        x: number;
        y: number;
        width: number;
        height: number;
        rotate?: number;
        opacity?: number;
        [key: string]: any;
    };
    zIndex: number;
};

export type VisualConfig = {
    zoom: number;
    showGrid: boolean;
    pages: number;
};
