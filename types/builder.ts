export interface ResumeProfile {
    fullName: string;
    jobTitle: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    linkedin: string;
    github: string;
    summary: string;
}

export interface WorkExperience {
    id: string;
    company: string;
    role: string;
    location: string;
    startDate: string;
    endDate: string;
    current: boolean;
    description: string;
    highlights: string[];
}

export interface Education {
    id: string;
    institution: string;
    degree: string;
    field: string;
    location: string;
    startDate: string;
    endDate: string;
    gpa?: string;
    highlights?: string[];
}

export interface SkillCategory {
    id: string;
    category: string;
    skills: string[];
}

export interface Project {
    id: string;
    name: string;
    technologies: string;
    link: string;
    description: string;
    highlights: string[];
}

export interface Certification {
    id: string;
    name: string;
    issuer: string;
    date: string;
    link?: string;
}

export type TemplateStyle = 'modern' | 'ats-classic' | 'minimal' | 'executive' | 'tech';
export type FontFamily = 'mona' | 'inter' | 'serif' | 'roboto';
export type SpacingDensity = 'compact' | 'normal' | 'spacious';

export interface ThemeConfig {
    template: TemplateStyle;
    primaryColor: string;
    fontFamily: FontFamily;
    spacing: SpacingDensity;
}

export interface ResumeData {
    id?: string;
    title: string;
    updatedAt?: string;
    profile: ResumeProfile;
    experiences: WorkExperience[];
    education: Education[];
    skillCategories: SkillCategory[];
    projects: Project[];
    certifications: Certification[];
    theme: ThemeConfig;
}

export interface StandardTemplate {
    id: string;
    name: string;
    role: string;
    category: string;
    description: string;
    badge: string;
    icon: string;
    popular?: boolean;
    data: ResumeData;
}
