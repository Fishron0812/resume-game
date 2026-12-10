import engineerAvatarUrl from '../assets/images/engineer_avatar_blueprint_1796927522722.jpg';
import type { EngineerProfileConfig } from '../types/game';

// ============================================================================
// ENGINEER RESUME CONFIG — EDIT YOUR PROFILE DATA RIGHT HERE
// ============================================================================
export const RESUME_CONFIG: EngineerProfileConfig = {
  identity: {
    name: 'Aaron Thiong Yiew Hoe',
    role: 'B.Eng. (Hons.) Civil Engineering Undergraduate',
    scholarship: 'Sarawak Energy Scholar',
    location: 'UTM Johor · Sarawak, Malaysia',
    avatarUrl: engineerAvatarUrl,
    tagline:
      'Civil engineering undergraduate at Universiti Teknologi Malaysia (UTM) combining 3D BIM modeling, transmission and building infrastructure fieldwork at Sarawak Energy Berhad, and seismic microzonation HVSR research.',
    availability: 'Sarawak Energy Scholar · UTM (Oct 2023 – Present)',
  },
  contact: {
    email: 'aaronthiong@gmail.com',
    phone: '010-3652119',
    phoneHref: 'tel:0103652119',
    linkedinLabel: 'linkedin.com/in/aaron-thiong-yiew-hoe-0737001b9/',
    linkedinUrl: 'https://linkedin.com/in/aaron-thiong-yiew-hoe-0737001b9/',
  },
  education: {
    sectionTitle: 'Academic Foundation',
    university: 'Universiti Teknologi Malaysia (UTM)',
    degree: 'Bachelor of Engineering (Hons.) Civil Engineering',
    period: 'Oct 2023 – Present',
    cgpa: '3.72',
    honors: 'Sarawak Energy Scholar',
    previousEducation: {
      institution: 'SMK St. Thomas',
      location: 'Kuching',
      qualifications: 'STPM Physics, SPM Science',
    },
  },
  experience: {
    sectionTitle: 'Infrastructure & Fieldwork',
    items: [
      {
        role: 'Civil Engineering Intern (BFI Project Team)',
        organization: 'Sarawak Energy Berhad',
        period: 'Jul–Oct 2026',
        highlights: [
          '3D BIM & quantity take-offs in Revit',
          'On-site steel framing feasibility inspections for office/warehouse rebuilds',
          'Toolbox meetings & site walkabouts investigating accidental column demolition',
          'JKR Sarawak Bills of Quantities (BQ), RFP/RFQ & HSSE matrices, and site logistics planning',
        ],
      },
      {
        role: 'Civil Engineering Intern (Transmission Line)',
        organization: 'Sarawak Energy Berhad',
        period: 'Jul–Oct 2025',
        highlights: [
          'AutoCAD tower & foundation drawings',
          'Pile load tests and Cross-Hole Sonic Logging (CSL)',
          'Substation inspections, IFC/As-Built coordination, and Erosion & Sediment Control (ESC) compliance',
        ],
      },
      {
        role: 'MySTEP Substitute Teacher',
        organization: 'SK Merbau, Miri',
        period: 'May–Jul 2023',
        highlights: [],
      },
    ],
  },
  research: {
    sectionTitle: 'Seismic & HVSR Research – FYP',
    projectTitle: 'Seismic Microzonation & HVSR Site Response Assessment',
    roleLabel: 'Final Year Project (FYP)',
    institution: 'Universiti Teknologi Malaysia (UTM)',
    period: '2026 – Present',
    location: 'Johor, Malaysia',
    summary:
      'Final Year Project investigating local ground response characteristics through ambient microtremor field measurements and Horizontal-to-Vertical Spectral Ratio (HVSR) analysis.',
    highlights: [
      'Conducted ambient microtremor fieldwork in Johor using Hefei Guowei Electronics instruments',
      'Processed HVSR curves per SESAME guidelines',
      'Interpreted subsurface stiffness & site classification',
    ],
  },
  toolkit: {
    sectionTitle: 'Engineering Toolkit',
    categories: [
      {
        group: 'Structural & BIM',
        items: ['Autodesk Revit', 'AutoCAD', 'STAAD.Pro', 'Robot Structural Analysis', 'Civil 3D'],
      },
      {
        group: 'Field & Geophysical',
        items: ['Land Surveying Instruments', 'Hefei Guowei Electronics (HVSR)', 'Geopsy'],
      },
      {
        group: 'Data & Languages',
        items: ['MATLAB', 'Excel', 'Access'],
        secondaryLabel: 'Languages',
        secondaryItems: ['English', 'Malay', 'Chinese (Fluent)'],
      },
    ],
  },
};

export const ENGINEER_PROFILE = RESUME_CONFIG;
