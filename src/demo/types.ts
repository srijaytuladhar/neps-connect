import type { ApplicationStatus } from "@/features/application/rules";

export interface CvFile {
  name: string;
  /** Missing for seeded CVs, which have no real file behind them. */
  dataUrl?: string;
}

export interface Experience {
  id: string;
  title: string;
  company: string;
  /** "YYYY-MM" */
  start: string;
  end: string | null;
  description: string;
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  field: string;
  startYear: number | null;
  endYear: number | null;
}

export interface User {
  id: string;
  username: string;
  name: string;
  headline: string;
  about: string;
  district: string;
  municipality: string;
  phone: string;
  avatar: string | null;
  cover: string | null;
  cv: CvFile | null;
  /** Offered on the home page as an account to log in with. */
  canLogin: boolean;
  experiences: Experience[];
  educations: Education[];
  skills: string[];
}

export interface Company {
  id: string;
  slug: string;
  name: string;
  industry: string;
  about: string;
  website: string;
  district: string;
  logo: string | null;
  adminIds: string[];
}

export const EMPLOYMENT_TYPES = {
  FULL_TIME: "Full-time",
  PART_TIME: "Part-time",
  CONTRACT: "Contract",
  INTERNSHIP: "Internship",
} as const;
export const WORK_MODES = { ONSITE: "On-site", REMOTE: "Remote", HYBRID: "Hybrid" } as const;
export const LEVELS = {
  ENTRY: "Entry level",
  MID: "Mid level",
  SENIOR: "Senior",
  LEAD: "Lead",
} as const;
export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  APPLIED: "Applied",
  SHORTLISTED: "Shortlisted",
  INTERVIEW: "Interview",
  OFFERED: "Offered",
  REJECTED: "Not selected",
};
export const REACTIONS = {
  LIKE: "👍 Like",
  CELEBRATE: "🎉 Celebrate",
  SUPPORT: "🤝 Support",
  INSIGHTFUL: "💡 Insightful",
} as const;
export type ReactionKind = keyof typeof REACTIONS;

export interface Job {
  id: string;
  companyId: string;
  title: string;
  description: string;
  skills: string;
  employmentType: keyof typeof EMPLOYMENT_TYPES;
  workMode: keyof typeof WORK_MODES;
  level: keyof typeof LEVELS;
  district: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryHidden: boolean;
  deadline: string;
  status: "OPEN" | "CLOSED";
  createdAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  userId: string;
  coverLetter: string;
  cv: CvFile;
  status: ApplicationStatus;
  createdAt: string;
}

export interface Connection {
  id: string;
  requesterId: string;
  addresseeId: string;
  status: "PENDING" | "ACCEPTED";
}

export interface Post {
  id: string;
  authorId: string;
  text: string;
  image: string | null;
  repostOf: string | null;
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
  read: boolean;
}

export interface Notification {
  id: string;
  userId: string;
  actorId: string;
  text: string;
  href: string;
  createdAt: string;
  read: boolean;
}

/** Something a dummy user will do a few seconds from now. */
export type Pending =
  | { id: string; dueAt: number; kind: "reply"; conversationId: string; senderId: string }
  | { id: string; dueAt: number; kind: "accept"; connectionId: string };

export interface State {
  sessionUserId: string | null;
  users: User[];
  companies: Company[];
  jobs: Job[];
  applications: Application[];
  savedJobs: { userId: string; jobId: string }[];
  connections: Connection[];
  blocks: { blockerId: string; blockedId: string }[];
  follows: { userId: string; companyId: string }[];
  posts: Post[];
  reactions: { postId: string; userId: string; kind: ReactionKind }[];
  comments: Comment[];
  conversations: { id: string; memberIds: [string, string] }[];
  messages: Message[];
  notifications: Notification[];
  pending: Pending[];
  /** Set once the long random feed has been added. */
  feedSeeded?: boolean;
  profileViews?: { userId: string; viewerId: string; at: string }[];
}
