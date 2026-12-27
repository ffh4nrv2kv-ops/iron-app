export type Unit = 'kg' | 'lbs';
export type Lang = 'sv' | 'en';
export type Theme = 'dark' | 'light';
export type Goal = 'strength' | 'muscle' | 'fatloss' | 'fitness';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type SetType = 'warmup' | 'working' | 'drop' | 'failure';
export type Muscle =
  | 'chest' | 'shoulders' | 'biceps' | 'triceps' | 'forearms' | 'abs' | 'obliques' | 'quads' | 'hamstrings'
  | 'glutes' | 'calves' | 'traps' | 'lats' | 'upperback' | 'lowerback' | 'adductors' | 'fullbody' | 'cardio';
export type Equip = 'b' | 'd' | 'c' | 'm' | 's' | 'k' | 'w' | 'r' | 'e';
export type Pattern =
  | 'push_h' | 'push_v' | 'fly' | 'pull_h' | 'pull_v' | 'curl' | 'tri' | 'squat' | 'hinge' | 'lunge' | 'leg_ext'
  | 'leg_curl' | 'calf' | 'core' | 'carry' | 'raise' | 'shrug' | 'glute' | 'cardio' | 'olympic' | 'plyo';

export interface Exercise {
  id: string;
  sv: string;
  en: string;
  primary: Muscle;
  secondary: Muscle[];
  equipment: Equip;
  pattern: Pattern;
  custom?: boolean;
  instructionsSv?: string[];
  instructionsEn?: string[];
}

export interface WSet { id: string; weight: number; reps: number; rpe?: number; type: SetType; done: boolean }
export interface WExercise { id: string; exerciseId: string; sets: WSet[]; note?: string; restSec: number; supersetId?: string }
export interface Workout {
  id: string;
  name: string;
  startedAt: number;
  finishedAt?: number;
  exercises: WExercise[];
  routineId?: string;
  restEndsAt?: number;
  restTotal?: number;
  shared?: boolean;
  visibility?: 'public' | 'friends';
  photoUrl?: string;
  caption?: string;
}
export interface RoutineItem { exerciseId: string; sets: number; reps: number; restSec: number }
export interface Routine { id: string; name: string; folderId: string | null; items: RoutineItem[]; note?: string; createdAt: number }
export interface Folder { id: string; name: string }
export interface BodyEntry { id: string; date: string; weight?: number; bodyFat?: number; chest?: number; waist?: number; arms?: number; legs?: number }
export interface Photo { id: string; date: string; dataUrl: string; pose: 'front' | 'side' | 'back'; storagePath?: string }
export interface FoodEntry { id: string; name: string; kcal: number; protein: number; time: number }
export interface NutritionDay { date: string; entries: FoodEntry[]; supplements: Record<string, boolean> }
export interface Friend {
  id: string; name: string; username?: string; avatar: string; city: string;
  following: boolean; followsYou?: boolean; isPrivate?: boolean;
  streak: number; volumeWeek: number; workoutsWeek: number; bio: string;
}
export interface Comment { id: string; userId: string; text: string; date: number }
export interface FeedPost {
  id: string; userId: string; title: string; date: number; durationMin: number; volume: number; prs: number;
  exercises: string[]; likes: string[]; comments: Comment[]; image?: string;
  caption?: string; visibility?: 'public' | 'friends'; workoutId?: string;
  workoutExercises?: WExercise[];
}
export type NotifKind = 'workout' | 'rest' | 'streak' | 'pr' | 'supplement' | 'social' | 'system';
export interface Notif { id: string; kind: NotifKind; title: string; body: string; date: number; read: boolean }
export interface Profile {
  name: string; username?: string; email: string; avatar: string; bio?: string; city?: string;
  height: number; weight: number; goal: Goal; level: Level;
  daysPerWeek: number; equipment: string[]; onboarded: boolean; birthYear: number;
  isPrivate?: boolean; termsAcceptedAt?: number;
}
export interface Settings {
  unit: Unit; lang: Lang; theme: Theme; defaultRest: number; sound: boolean; vibration: boolean;
  notif: Record<'workout' | 'rest' | 'streak' | 'pr' | 'supplement', boolean>; reminderTime: string;
}
export interface SyncItem { id: string; table: string; op: 'upsert' | 'delete'; payload: unknown; ts: number }
export interface AppState {
  version: number;
  profile: Profile;
  settings: Settings;
  auth: { mode: 'guest' | 'demo' | 'supabase'; email?: string; userId?: string };
  pro: { active: boolean; plan?: 'monthly' | 'yearly'; status?: string; trialEndsAt?: number; currentPeriodEnd?: number; since?: number };
  workouts: Workout[];
  active: Workout | null;
  routines: Routine[];
  folders: Folder[];
  customExercises: Exercise[];
  favorites: string[];
  body: BodyEntry[];
  photos: Photo[];
  nutrition: Record<string, NutritionDay>;
  friends: Friend[];
  feed: FeedPost[];
  notifications: Notif[];
  syncQueue: SyncItem[];
  challengesJoined: string[];
  exerciseRest: Record<string, number>;
  lastSync?: number;
  welcomeDismissed?: boolean;
}
