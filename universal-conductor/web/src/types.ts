export type AppPhase = 'landing' | 'analyzing' | 'interview' | 'planning' | 'building';

export interface FigmaNode {
    id: string;
    name: string;
    type: 'FRAME' | 'COMPONENT' | 'INSTANCE' | 'GROUP';
    status?: 'pending' | 'analyzed' | 'building';
    children?: FigmaNode[];
}

export interface ChatOption {
    id: string;
    label: string;
    value: string;
}

export interface BuildPlan {
    title: string;
    description: string;
    complexity: 'Low' | 'Medium' | 'High';
    flows: {
        id: string;
        name: string;
        description: string;
    }[];
    techStack: string[];
    estimatedDuration: string;
}

export interface Message {
    id: string;
    role: 'user' | 'agent';
    content: string;
    type: 'text' | 'plan';
    options?: ChatOption[];
    planData?: BuildPlan;
    timestamp: number;
}
