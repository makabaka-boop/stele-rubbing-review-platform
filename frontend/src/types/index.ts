export interface User {
  id: number;
  username: string;
  email: string;
  role: string;
}

export interface Project {
  id: number;
  name: string;
  description: string;
  status: string;
  created_by: number;
  created_at: string;
  total_rubbings?: number;
  total_characters?: number;
  confirmed_characters?: number;
  completion_rate?: number;
}

export interface Rubbing {
  id: number;
  project_id: number;
  name: string;
  image_url: string;
  status: string;
  created_by: number;
  created_at: string;
  total_characters?: number;
  confirmed_characters?: number;
  pending_characters?: number;
  doubtful_characters?: number;
}

export interface Character {
  id: number;
  rubbing_id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  transcription: string;
  status: 'pending' | 'confirmed' | 'doubtful';
  created_by: number;
  created_at: string;
  updated_at: string;
  tags: Tag[];
}

export interface Tag {
  id: number;
  name: string;
  color: string;
  usage_count?: number;
}

export interface Review {
  id: number;
  character_id: number;
  user_id: number;
  comment: string;
  status: string;
  created_at: string;
  username: string;
}

export interface CharacterVersion {
  id: number;
  character_id: number;
  transcription: string;
  status: string;
  created_by: number;
  created_at: string;
  username: string;
}

export interface DashboardStats {
  total_projects: number;
  active_projects: number;
  total_characters: number;
  pending_characters: number;
  confirmed_characters: number;
  doubtful_characters: number;
  review_trend: { date: string; count: number }[];
  tag_distribution: { name: string; color: string; count: number }[];
  recent_projects: (Project & { completion_rate: number })[];
}
