export interface Profile {
  id: string
  full_name: string
  email: string
  phone?: string
  role: 'student' | 'admin'
  created_at: string
}

export interface Course {
  id: string
  title: string
  level: 'beginner' | 'advanced'
  description?: string
  is_active: boolean
}

export interface Batch {
  id: string
  course_id: string
  name: string
  start_date?: string
  end_date?: string
  is_active: boolean
  course?: Course
}

export interface Enrollment {
  id: string
  student_id: string
  batch_id: string
  enrolled_at: string
  batch?: Batch
  student?: Profile
}

export interface Lecture {
  id: string
  batch_id: string
  order_index: number
  title: string
  recording_url?: string
  pdf_url?: string
  created_at: string
}

export interface QuizQuestion {
  q: string
  options: string[]
  answer: number
}

export interface Quiz {
  id: string
  lecture_id: string
  title: string
  questions: QuizQuestion[]
  total_marks: number
}

export interface QuizSubmission {
  id: string
  quiz_id: string
  student_id: string
  answers: number[]
  score: number
  submitted_at: string
}

export interface Assignment {
  id: string
  lecture_id: string
  title: string
  instructions?: string
  due_date?: string
  total_marks: number
}

export interface AssignmentSubmission {
  id: string
  assignment_id: string
  student_id: string
  file_url?: string
  content?: string
  grade?: number
  feedback?: string
  submitted_at: string
}

export interface Performance {
  id: string
  enrollment_id: string
  overall_percent: number
  certificate_unlocked: boolean
  updated_at: string
}