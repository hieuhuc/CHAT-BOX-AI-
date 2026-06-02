export interface MessageAttachment {
  name: string;
  type: string;
  size?: string;
  url?: string;
}

export interface Message {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string; // ISO date string
  status?: 'sending' | 'sent' | 'delivered';
  attachment?: MessageAttachment;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  personaId: string;
  updatedAt: string;
}

export interface Persona {
  id: string;
  name: string;
  title: string;
  avatar: string; // Emoji or Lucide icon key
  avatarColor: string; // Tailwind class
  greeting: string;
  systemInstruction: string;
  suggestions: string[];
}
