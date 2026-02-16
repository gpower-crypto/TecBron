
export type MessageRole = 'user' | 'assistant';

export interface ChatOption {
  id: string;
  label: string;
  description?: string;
  icon?: any;
}

export type QuestionType = 'single-select' | 'multi-select' | 'text-input' | 'choice-chips';

export interface BuildStep {
  id: string;
  label: string;
  status: 'pending' | 'loading' | 'completed';
}

export interface ProjectPlan {
  summary: string;
  techStack: string[];
  components: {
    name: string;
    type: 'atom' | 'molecule' | 'organism' | 'page';
    group: string;
  }[];
  steps: string[];
  estimatedTime: string;
}

export interface ChatMessageData {
  id: string;
  role: MessageRole;
  type: 'text' | 'question' | 'plan' | 'generation' | 'error';
  content: string;
  timestamp: Date;
  // Question fields
  questionType?: QuestionType;
  options?: ChatOption[];
  selectedValue?: string | string[];
  isSubmitted?: boolean;
  // Plan fields
  plan?: ProjectPlan;
  isApproved?: boolean;
  // Generation fields
  progress?: number;
  steps?: BuildStep[];
  isComplete?: boolean;
  // Error fields
  errorDetails?: string;
  isStreaming?: boolean;
}
