// ============================================
// PHASE 6 DATABASE TYPES
// ============================================

// Note: All dates are stored as ISO 8601 strings in D1

// ======================
// EXISTING TABLES (from previous phases)
// ======================

export interface User {
    id: string;
    email: string;
    full_name: string;
    password_hash: string;
    is_active: number; // 0 or 1
    created_at: string;
  }
  
  export interface UserRole {
    user_id: string;
    role: 'admin' | 'coordinator' | 'volunteer';
  }
  
  export interface School {
    id: string;
    name: string;
    province?: string;
    district?: string;
    created_at: string;
  }
  
  // ======================
  // UPDATED ACTIVITY TYPE (Phase 6 changes)
  // ======================
  
  export interface Activity {
    id: string;
    
    // Phase 6 new fields
    pilot_id?: string;
    activity_template_id?: string;
    assigned_by?: string;
    assigned_at?: string;
    assignment_notes?: string;
    
    // Existing fields
    volunteer_id: string;
    school_id: string;
    title: string;
    description?: string;
    
    // Renamed from activity_date to scheduled_date
    scheduled_date: string;
    actual_date?: string;
    
    // Updated status options
    status: 'draft' | 'pending' | 'in_edit' | 'approved' | 'rejected';
    
    // Phase 6 new fields
    volunteer_notes?: string;
    number_of_participants?: number;
    engagement_level?: string;
    coordinator_feedback?: string;
    
    // Timestamps
    created_at: string;
    updated_at: string;
    deleted_at?: string;
  }
  
  // ======================
  // PHASE 6 NEW TABLES
  // ======================
  
  export interface Pilot {
    id: string;
    name: string; // "Pilot II: January → July"
    description?: string;
    start_date: string;
    end_date: string;
    status: 'draft' | 'active' | 'closed';
    created_by: string; // Admin user ID
    created_at: string;
    updated_at: string;
    deleted_at?: string;
  }
  
  export interface PilotSchool {
    pilot_id: string;
    school_id: string;
    enrolled_at: string;
  }
  
  export interface PilotVolunteer {
    pilot_id: string;
    volunteer_id: string;
    enrolled_at: string;
  }
  
  export interface EvergreenComponent {
    id: string;
    name: string; // "Self-Awareness", "Self-Management", etc.
    description?: string;
    created_at: string;
  }
  
  export interface ActivityTemplate {
    id: string;
    name: string; // "Lights Inside Meditation", "Gratitude Journal", etc.
    purpose: string;
    duration_minutes?: number;
    materials_needed?: string;
    facilitator_notes?: string;
    created_at: string;
    deleted_at?: string;
  }
  
  export interface ActivityTemplateComponent {
    activity_template_id: string;
    component_id: string;
  }
  
  export interface SurveyTemplate {
    id: string;
    pilot_id: string;
    name: 'Student Pre-Survey' | 'Club Leader Pre-Survey' | 'Activity Monitoring Report' | string;
    survey_period: 'pre' | 'post' | 'weekly';
    version: number;
    change_reason: string;
    created_by: string; // Admin user ID
    created_at: string;
    deleted_at?: string;
  }
  
  export interface SurveyQuestion {
    id: string;
    survey_template_id: string;
    component_id?: string;
    question_text: string;
    question_type: 'agree_disagree_unsure' | 'scale_1_5' | 'scale_1_10' | 'text' | 'number';
    order_index: number;
    is_required: number; // 0 or 1
    created_at: string;
    deleted_at?: string;
  }
  
  export interface ActivitySurveyResponse {
    id: string;
    activity_id: string;
    survey_template_id: string;
    submitted_by: string; // Volunteer ID
    submitted_at: string;
    total_students: number;
    created_at: string;
  }
  
  export interface StudentSurveyResponse {
    id: string;
    pilot_id: string;
    survey_template_id: string;
    school_id: string;
    submitted_by: string; // Coordinator ID
    submitted_at: string;
    total_students: number;
    grade_level?: string;
    created_at: string;
  }
  
  export interface StudentResponseAggregation {
    id: string;
    student_survey_response_id: string;
    question_id: string;
    agree_count: number;
    disagree_count: number;
    unsure_count: number;
    scale_1_count: number;
    scale_2_count: number;
    scale_3_count: number;
    scale_4_count: number;
    scale_5_count: number;
    scale_1_10_values?: string; // JSON string
    text_snippets?: string; // JSON string
    total_responses: number;
  }
  
  export interface VolunteerSurveyResponse {
    id: string;
    volunteer_id: string;
    pilot_id: string;
    survey_template_id: string;
    submitted_at: string;
  }
  
  export interface VolunteerSurveyAnswer {
    id: string;
    response_id: string;
    question_id: string;
    agree_disagree_answer?: 'agree' | 'disagree' | 'unsure';
    scale_answer?: number;
    text_answer?: string;
    number_answer?: number;
  }
  
  export interface ActivityPhoto {
    id: string;
    activity_id: string;
    volunteer_id: string;
    r2_key: string;
    caption?: string;
    display_order: number;
    uploaded_at: string;
    deleted_at?: string;
  }
  
  // ======================
  // HELPER TYPES FOR FRONTEND
  // ======================
  
  export interface ActivityWithDetails extends Activity {
    pilot?: Pilot;
    school?: School;
    volunteer?: User;
    activity_template?: ActivityTemplate;
    photos?: ActivityPhoto[];
    components?: EvergreenComponent[];
  }
  
  export interface PilotWithDetails extends Pilot {
    schools_count: number;
    volunteers_count: number;
    activities_count: number;
    schools?: School[];
    volunteers?: User[];
  }
  
  // ======================
  // API REQUEST/RESPONSE TYPES
  // ======================
  
  export interface CreatePilotRequest {
    name: string;
    description?: string;
    start_date: string;
    end_date: string;
  }
  
  export interface AssignActivityRequest {
    pilot_id: string;
    volunteer_id: string;
    school_id: string;
    activity_template_id: string;
    scheduled_date: string;
    assignment_notes?: string;
  }
  
  export interface SubmitActivityRequest {
    actual_date?: string;
    volunteer_notes?: string;
    number_of_participants?: number;
    engagement_level?: string;
    photos?: File[]; // For upload
  }
  
  export interface SurveyResponseRequest {
    [questionId: string]: string | number | boolean;
  }
  
  // ======================
  // ENUMS FOR TYPE SAFETY
  // ======================
  
  export enum ActivityStatus {
    DRAFT = 'draft',
    PENDING = 'pending',
    IN_EDIT = 'in_edit',
    APPROVED = 'approved',
    REJECTED = 'rejected'
  }
  
  export enum PilotStatus {
    DRAFT = 'draft',
    ACTIVE = 'active',
    CLOSED = 'closed'
  }
  
  export enum SurveyPeriod {
    PRE = 'pre',
    POST = 'post',
    WEEKLY = 'weekly'
  }
  
  export enum QuestionType {
    AGREE_DISAGREE_UNSURE = 'agree_disagree_unsure',
    SCALE_1_5 = 'scale_1_5',
    SCALE_1_10 = 'scale_1_10',
    TEXT = 'text',
    NUMBER = 'number'
  }
  
  // ======================
  // UTILITY TYPES
  // ======================
  
  export type WithID<T> = T & { id: string };
  export type PartialWithID<T> = Partial<T> & { id: string };