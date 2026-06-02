import React, { useState, useEffect, useRef } from "react";
import { 
  Send, 
  Sparkles, 
  Paperclip, 
  Trash2, 
  Download, 
  Search, 
  MessageSquare, 
  Plus, 
  Menu, 
  X, 
  ChevronRight, 
  Code, 
  Smile, 
  Info, 
  Check, 
  Copy, 
  HelpCircle, 
  ArrowDownCircle, 
  ShieldCheck, 
  FlameKindling,
  Smartphone,
  ExternalLink,
  Laptop
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CUSTOM_PERSONAS } from "./personas";
import { Message, ChatSession, Persona } from "./types";

export default function App() {
  // State definitions
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>("");
  const [activePersonaId, setActivePersonaId] = useState<string>("general");
  const [inputText, setInputText] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  
  // Attachments simulation
  const [attachedFile, setAttachedFile] = useState<{ name: string; type: string; size: string; content?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Connection & status indicator
  const [connStatus, setConnStatus] = useState<{ status: string; hasApiKey: boolean }>({
    status: "connecting",
    hasApiKey: false,
  });

  // UI state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [successCopyId, setSuccessCopyId] = useState<string>("");
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // References for scrolling
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Load backend connection info
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await fetch("/api/status");
        if (res.ok) {
          const data = await res.json();
          setConnStatus({
            status: "online",
            hasApiKey: data.hasApiKey,
          });
        } else {
          setConnStatus({ status: "local_only", hasApiKey: false });
        }
      } catch (err) {
        setConnStatus({ status: "local_only", hasApiKey: false });
      }
    };
    fetchStatus();
  }, []);

  // Initialize Chat sessions from LocalStorage or seed dynamic default
  useEffect(() => {
    const saved = localStorage.getItem("chatbox_sessions");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) {
          setSessions(parsed);
          setCurrentSessionId(parsed[0].id);
          setActivePersonaId(parsed[0].personaId || "general");
          return;
        }
      } catch (e) {
        console.error("Lỗi khi khôi phục lịch sử hội thoại:", e);
      }
    }

    // Default Seed Session with beautiful initial history
    const defaultPersona = CUSTOM_PERSONAS[0];
    const defaultSession: ChatSession = {
      id: "session_welcome",
      title: "Học tập & Sáng tạo cùng AI",
      personaId: defaultPersona.id,
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: "welcome_prefix_1",
          sender: "bot",
          text: defaultPersona.greeting,
          timestamp: new Date().toISOString(),
          status: "delivered"
        }
      ]
    };
    
    setSessions([defaultSession]);
    setCurrentSessionId(defaultSession.id);
    setActivePersonaId("general");
    localStorage.setItem("chatbox_sessions", JSON.stringify([defaultSession]));
  }, []);

  // Keep LocalStorage synchronized on session updates
  const saveSessions = (updated: ChatSession[]) => {
    setSessions(updated);
    localStorage.setItem("chatbox_sessions", JSON.stringify(updated));
  };

  // Active session helper
  const activeSession = sessions.find((s) => s.id === currentSessionId);

  // Sync scrollbar to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeSession?.messages, isLoading]);

  // Create a brand new clean conversation session
  const handleAddNewSession = (selectedPersonaId: string = "general") => {
    const persona = CUSTOM_PERSONAS.find((p) => p.id === selectedPersonaId) || CUSTOM_PERSONAS[0];
    const newSessionId = `session_${Date.now()}`;
    const newSession: ChatSession = {
      id: newSessionId,
      title: `Trò chuyện (${persona.name})`,
      personaId: persona.id,
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: `greet_${Date.now()}`,
          sender: "bot",
          text: persona.greeting,
          timestamp: new Date().toISOString(),
          status: "delivered"
        }
      ]
    };

    const updated = [newSession, ...sessions];
    saveSessions(updated);
    setCurrentSessionId(newSessionId);
    setActivePersonaId(persona.id);
    setInputText("");
    setAttachedFile(null);
    setErrorMessage(null);
    
    // Auto collapse sidebar on mobile layout
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  // Delete chat session
  const handleDeleteSession = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = sessions.filter((s) => s.id !== sessionId);
    
    if (updated.length === 0) {
      // Re-seed if history is completely deleted
      const defaultPersona = CUSTOM_PERSONAS[0];
      const fallback: ChatSession = {
        id: `session_${Date.now()}`,
        title: "Cuộc hội thoại mới",
        personaId: "general",
        updatedAt: new Date().toISOString(),
        messages: [
          {
            id: `greet_${Date.now()}`,
            sender: "bot",
            text: defaultPersona.greeting,
            timestamp: new Date().toISOString()
          }
        ]
      };
      saveSessions([fallback]);
      setCurrentSessionId(fallback.id);
      setActivePersonaId("general");
    } else {
      saveSessions(updated);
      if (currentSessionId === sessionId) {
        setCurrentSessionId(updated[0].id);
        setActivePersonaId(updated[0].personaId);
      }
    }
  };

  // Change active assistant persona within current chat session
  const handleChangePersona = (personaId: string) => {
    if (!activeSession) return;
    
    const targetPersona = CUSTOM_PERSONAS.find(p => p.id === personaId) || CUSTOM_PERSONAS[0];
    setActivePersonaId(personaId);
    
    // Update the session's properties
    const updated = sessions.map((s) => {
      if (s.id === currentSessionId) {
        // Appending greeting if chat only has the original greet message
        let currentMessages = [...s.messages];
        if (currentMessages.length === 1 && currentMessages[0].sender === "bot") {
          currentMessages = [
            {
              id: `greet_switch_${Date.now()}`,
              sender: "bot",
              text: targetPersona.greeting,
              timestamp: new Date().toISOString()
            }
          ];
        } else {
          // Subtle injection alerting system persona shift
          currentMessages.push({
            id: `system_shift_${Date.now()}`,
            sender: "bot",
            text: `📝 Tôi đã kết nối với **${targetPersona.name}** (${targetPersona.title}). Hãy tiếp tục đặt câu hỏi cho tôi về lĩnh vực này nhé!`,
            timestamp: new Date().toISOString()
          });
        }

        return {
          ...s,
          personaId,
          title: `Trò chuyện (${targetPersona.name})`,
          messages: currentMessages,
          updatedAt: new Date().toISOString()
        };
      }
      return s;
    });

    saveSessions(updated);
  };

  // Attachment input handlers
  const handleTriggerAttachment = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const sizeStr = (file.size / 1024).toFixed(1) + " KB";
      setAttachedFile({
        name: file.name,
        type: file.type || "application/octet-stream",
        size: sizeStr
      });
    }
  };

  // Clear current attachment
  const handleRemoveAttachment = () => {
    setAttachedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Trigger click on helper queries
  const handleSuggestionClick = (query: string) => {
    setInputText(query);
  };

  // Send Message Logic
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && !attachedFile) return;
    if (isLoading || !activeSession) return;

    setErrorMessage(null);
    
    // Generate new message object
    const userMsgId = `msg_user_${Date.now()}`;
    const userMessage: Message = {
      id: userMsgId,
      sender: "user",
      text: inputText.trim(),
      timestamp: new Date().toISOString(),
      status: "sending"
    };

    if (attachedFile) {
      userMessage.attachment = {
        name: attachedFile.name,
        type: attachedFile.type,
        size: attachedFile.size
      };
    }

    // Capture input text and clear controls immediately for perfect optimistic render UX
    const originalText = inputText;
    setInputText("");
    setAttachedFile(null);

    // Update state lists optimistically
    const updatedMessages = [...activeSession.messages, userMessage];
    const updatedSessions = sessions.map((s) => {
      if (s.id === currentSessionId) {
        // Set dynamic title based on first query
        const isDefaultTitle = s.title.startsWith("Trò chuyện");
        let newTitle = s.title;
        if (isDefaultTitle) {
          newTitle = originalText.length > 25 ? originalText.substring(0, 25) + "..." : originalText;
        }
        return {
          ...s,
          title: newTitle,
          messages: updatedMessages,
          updatedAt: new Date().toISOString()
        };
      }
      return s;
    });

    saveSessions(updatedSessions);
    setIsLoading(true);

    try {
      const activePersonaDetails = CUSTOM_PERSONAS.find(p => p.id === activePersonaId) || CUSTOM_PERSONAS[0];
      
      // Call modern server api
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map(m => ({ sender: m.sender, text: m.text })),
          personaId: activePersonaId,
          systemInstruction: activePersonaDetails.systemInstruction
        })
      });

      if (!response.ok) {
        throw new Error("Không thể kết nối dịch vụ chat lúc này.");
      }

      const data = await response.json();
      
      // Update with model's text answer
      const botMsgId = `msg_bot_${Date.now()}`;
      const botMessage: Message = {
        id: botMsgId,
        sender: "bot",
        text: data.text,
        timestamp: new Date().toISOString(),
        status: "delivered"
      };

      // Set user message as successfully sent
      const finalMessages = updatedMessages.map(m => m.id === userMsgId ? { ...m, status: "sent" as const } : m);
      finalMessages.push(botMessage);

      const finalizedSessions = sessions.map((s) => {
        if (s.id === currentSessionId) {
          return {
            ...s,
            messages: finalMessages,
            updatedAt: new Date().toISOString()
          };
        }
        return s;
      });

      saveSessions(finalizedSessions);

    } catch (err: any) {
      console.error("API error:", err);
      setErrorMessage(err.message || "Đã xảy ra lỗi không xác định.");
      
      // Mark user message as failed/sent-error, inject error message
      const fallbackMessages = updatedMessages.map(m => m.id === userMsgId ? { ...m, status: "sent" as const } : m);
      fallbackMessages.push({
        id: `msg_err_${Date.now()}`,
        sender: "bot",
        text: "❌ **Hệ thống gặp sự cố**: Không thể sinh câu trả lời tự động. Vui lòng kiểm tra lại cấu hình kết nối mạng của bạn hoặc liên hệ quản trị viên.",
        timestamp: new Date().toISOString()
      });

      const finalizedSessions = sessions.map((s) => {
        if (s.id === currentSessionId) {
          return {
            ...s,
            messages: fallbackMessages,
            updatedAt: new Date().toISOString()
          };
        }
        return s;
      });
      saveSessions(finalizedSessions);
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger Enter sending, and Shift+Enter line splitting
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Copy text to clipboard cleanly
  const handleCopyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setSuccessCopyId(id);
    setTimeout(() => {
      setSuccessCopyId("");
    }, 2000);
  };

  // Export current talk history into neatly formatted markdown file
  const handleExportMarkdown = () => {
    if (!activeSession) return;
    
    const activePersona = CUSTOM_PERSONAS.find((p) => p.id === activePersonaId) || CUSTOM_PERSONAS[0];
    let md = `# Lịch sử trò chuyện - ${activeSession.title}\n`;
    md += `*Trợ lý định cấu hình:* ${activePersona.name} (${activePersona.title})\n`;
    md += `*Thời gian khởi tạo:* ${new Date(activeSession.updatedAt).toLocaleString("vi-VN")}\n\n`;
    md += `--------------------------------------------------\n\n`;

    activeSession.messages.forEach((msg) => {
      const senderText = msg.sender === "user" ? "BẠN" : `${activePersona.name.toUpperCase()} (AI)`;
      const dateText = new Date(msg.timestamp).toLocaleTimeString("vi-VN");
      md += `### [${dateText}] - ${senderText}:\n`;
      md += `${msg.text}\n\n`;
      if (msg.attachment) {
        md += `📎 *Đính kèm búp:* ${msg.attachment.name} (${msg.attachment.size})\n\n`;
      }
    });

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `LichSuChat_${activeSession.title.replace(/\s+/g, "_")}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Search filter implementation
  const filteredSessions = sessions.filter((s) => {
    const titleMatch = s.title.toLowerCase().includes(searchQuery.toLowerCase());
    const contentMatch = s.messages.some((m) => m.text.toLowerCase().includes(searchQuery.toLowerCase()));
    return titleMatch || contentMatch;
  });

  const activePersonaDetails = CUSTOM_PERSONAS.find(p => p.id === activePersonaId) || CUSTOM_PERSONAS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col antialiased selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Dynamic Ambient Background Decorative Mesh */}
      <div className="absolute top-0 left-0 right-0 h-[380px] bg-gradient-to-b from-indigo-50/70 via-sky-50/50 to-transparent -z-10 pointer-events-none" />
      <div className="absolute top-12 left-[10%] w-[450px] h-[450px] rounded-full bg-gradient-to-tr from-indigo-200/20 to-sky-200/30 blur-[100px] -z-10 pointer-events-none" />
      <div className="absolute top-24 right-[15%] w-[350px] h-[350px] rounded-full bg-gradient-to-tr from-emerald-200/10 to-indigo-100/20 blur-[80px] -z-10 pointer-events-none" />

      {/* Primary Container Wrap */}
      <div className="max-w-7xl w-full mx-auto p-3 sm:p-4 md:p-6 flex-1 flex flex-col justify-stretch min-h-0">
        
        {/* App Status Banner / Header Action */}
        <header className="mb-3 flex items-center justify-between bg-white/70 backdrop-blur-md rounded-2xl p-3 border border-indigo-100/60 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-indigo-600 to-cyan-500 p-2.5 rounded-xl shadow-md text-white flex items-center justify-center">
              <Sparkles className="w-5 h-5 animate-pulse" id="chatbox_sparkles_icon" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-display font-bold text-lg text-slate-900 tracking-tight leading-none">Chatbox AI</h1>
                <span className="text-xs bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded-md border border-indigo-100/50">v3.5 Flash</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Trợ lý AI đa năng thế hệ mới</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Server Status Badge */}
            <div className={`hidden sm:flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
              connStatus.hasApiKey 
                ? "bg-emerald-50 text-emerald-700 border-emerald-100" 
                : "bg-amber-50 text-amber-700 border-amber-100/80"
            }`}>
              <span className={`w-2 h-2 rounded-full ${connStatus.hasApiKey ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'} block`}></span>
              <span>{connStatus.hasApiKey ? "Kênh Gemini Sẵn Sàng" : "Mô phỏng Thử nghiệm"}</span>
            </div>

            {/* Quick action button */}
            <button 
              onClick={() => handleExportMarkdown()}
              disabled={!activeSession || activeSession.messages.length <= 1}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all cursor-pointer flex items-center space-x-1"
              title="Xuất nội dung hội thoại"
              id="export_chat_history_button"
            >
              <Download className="w-4 h-4" />
              <span className="hidden md:inline text-xs font-semibold">Tải Chat</span>
            </button>
          </div>
        </header>

        {/* Master Workspace Split */}
        <div className="flex-1 flex bg-white/60 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-xl overflow-hidden min-h-[550px] md:min-h-[600px] h-[calc(100vh-170px)] relative">
          
          {/* Sidebar Trigger floating button */}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="absolute top-3 left-3 md:top-4 md:left-4 z-40 bg-white shadow-md border border-slate-200/85 p-2 rounded-xl text-slate-600 hover:text-indigo-600 transition-all cursor-pointer flex items-center justify-center"
            id="sidebar_toggle_button"
          >
            {isSidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          {/* Left Side Navigation Panel: Conversational History */}
          <AnimatePresence initial={false}>
            {isSidebarOpen && (
              <motion.aside 
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: "295px", opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
                className="h-full border-r border-slate-200/90 flex flex-col bg-slate-50/90 shrink-0 z-30"
              >
                {/* Search Bar Block */}
                <div className="p-4 pt-16 border-b border-slate-200/80">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input 
                      type="text"
                      placeholder="Tìm bài đăng hoặc từ khóa..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400/80 text-slate-700 transition-all"
                      id="sidebar_search_input"
                    />
                  </div>
                </div>

                {/* Session Queue Header & Plus Trigger */}
                <div className="px-4 py-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Phiên trao đổi gần đây</span>
                  <button 
                    onClick={() => handleAddNewSession()}
                    className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all cursor-pointer"
                    title="Tạo đoạn chat mới"
                    id="new_session_quick_button"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Session Scrolls */}
                <div className="flex-1 overflow-y-auto px-2 space-y-1 py-1">
                  {filteredSessions.length === 0 ? (
                    <div className="py-8 text-center px-4">
                      <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs text-slate-400">Không tìm thấy chủ đề nào thích hợp</p>
                    </div>
                  ) : (
                    filteredSessions.map((session) => {
                      const persona = CUSTOM_PERSONAS.find((p) => p.id === session.personaId) || CUSTOM_PERSONAS[0];
                      const isActive = session.id === currentSessionId;
                      const lastMessageText = session.messages[session.messages.length - 1]?.text || "";
                      
                      return (
                        <div
                          key={session.id}
                          onClick={() => {
                            setCurrentSessionId(session.id);
                            setActivePersonaId(session.personaId);
                          }}
                          className={`group w-full text-left p-3 rounded-xl transition-all cursor-pointer relative flex items-start space-x-2.5 ${
                            isActive 
                              ? "bg-white shadow-sm border border-indigo-100 text-indigo-900" 
                              : "hover:bg-slate-200/50 text-slate-600 hover:text-slate-900"
                          }`}
                          id={`session_item_${session.id}`}
                        >
                          <div className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0 bg-white border ${isActive ? "border-indigo-200" : "border-slate-200"}`}>
                            {persona.avatar}
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold truncate leading-tight block">
                                {session.title}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium shrink-0 ml-1">
                                {new Date(session.updatedAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5 font-normal leading-normal">
                              {lastMessageText.replace(/[#*`_]/g, "")}
                            </p>
                          </div>

                          {/* Delete Hover Action */}
                          <button 
                            onClick={(e) => handleDeleteSession(session.id, e)}
                            className="opacity-0 group-hover:opacity-100 absolute right-2 top-3 p-1 rounded-md text-slate-400 hover:bg-slate-100 hover:text-rose-600 transition-all cursor-pointer"
                            title="Xóa phiên"
                            id={`delete_session_${session.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Left Sidebar Status Footer */}
                <div className="p-3 border-t border-slate-200 bg-slate-100/40 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>Hội thoại: <strong className="text-slate-600">{sessions.length}</strong></span>
                  <a 
                    href="https://ai.studio/build" 
                    target="_blank" 
                    rel="noreferrer" 
                    className="hover:text-indigo-600 font-medium flex items-center gap-0.5"
                  >
                    Google AI Studio <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Right Main Panel: Real Chat Interface */}
          <main className="flex-1 flex flex-col h-full bg-white relative min-w-0">
            
            {/* Header Area */}
            <div className="p-3.5 pl-16 md:p-4 border-b border-slate-100/90 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/50">
              
              {/* Persona Profile and Active Indicators */}
              <div className="flex items-center space-x-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl ${activePersonaDetails.avatarColor} flex items-center justify-center font-bold text-lg shrink-0 shadow-sm`}>
                  {activePersonaDetails.avatar}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5">
                    <h2 className="font-display font-bold text-sm text-slate-900 truncate tracking-tight">{activePersonaDetails.name}</h2>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse block" title="Sẵn sàng trả lời"></span>
                  </div>
                  <p className="text-xs text-slate-400 truncate">{activePersonaDetails.title}</p>
                </div>
              </div>

              {/* Persona Toggle Row Controls */}
              <div className="flex items-center space-x-1 shrink-0 bg-slate-100 p-1.0 rounded-xl border border-slate-200/50">
                {CUSTOM_PERSONAS.map((p) => {
                  const isSelected = p.id === activePersonaId;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleChangePersona(p.id)}
                      className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                        isSelected 
                          ? "bg-white shadow-sm text-indigo-700 border border-slate-200/30" 
                          : "text-slate-500 hover:text-slate-800 hover:bg-white/40"
                      }`}
                      title={p.title}
                      id={`persona_tab_${p.id}`}
                    >
                      <span className="mr-1">{p.avatar}</span>
                      <span className="hidden sm:inline">{p.name.split(" ")[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chat Flow Screen Area */}
            <div 
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5 bg-gradient-to-b from-slate-50/40 via-white to-slate-50/30"
            >
              {activeSession && activeSession.messages.map((message) => {
                const isUser = message.sender === "user";
                const isSystemMessage = message.id.startsWith("system_shift_");

                if (isSystemMessage) {
                  return (
                    <div 
                      key={message.id} 
                      className="flex justify-center my-2.5"
                    >
                      <span className="text-xs px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200/50 text-center shadow-inner">
                        {message.text}
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={message.id}
                    className={`flex items-start ${isUser ? "justify-end" : "justify-start"} group/msg relative`}
                  >
                    {/* Bot avatar placeholder */}
                    {!isUser && (
                      <div className={`mr-2.5 mt-0.5 w-7 h-7 rounded-lg ${activePersonaDetails.avatarColor} flex items-center justify-center text-xs font-bold shadow-sm shrink-0`}>
                        {activePersonaDetails.avatar}
                      </div>
                    )}

                    {/* Chat Bubble card */}
                    <div className="max-w-[85%] sm:max-w-[75%] flex flex-col">
                      <div className={`p-3.5 rounded-2xl relative shadow-sm border ${
                        isUser
                          ? "bg-gradient-to-tr from-indigo-600 to-indigo-500 text-white rounded-tr-none border-indigo-600/50"
                          : "bg-white border-slate-100/90 text-slate-800 rounded-tl-none"
                      }`}>
                        
                        {/* Render File/Attachment preview inside message */}
                        {message.attachment && (
                          <div className={`mb-2 p-2 rounded-xl flex items-center space-x-2 border text-xs ${
                            isUser 
                              ? "bg-indigo-700/50 border-indigo-500/30 text-indigo-50" 
                              : "bg-slate-50 border-slate-200 text-slate-600"
                          }`}>
                            <Paperclip className="w-3.5 h-3.5 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <p className="font-bold truncate leading-none">{message.attachment.name}</p>
                              <span className="text-[10px] opacity-75 mt-0.5 block">{message.attachment.size}</span>
                            </div>
                          </div>
                        )}

                        {/* Message Content */}
                        <div className="text-sm leading-relaxed whitespace-pre-wrap font-sans">
                          {message.text}
                        </div>

                        {/* Bottom Utility controls per message */}
                        <div className={`flex items-center space-x-2 mt-1.5 text-[10px] ${
                          isUser ? "text-indigo-200 justify-end" : "text-slate-400 justify-start"
                        }`}>
                          <span>
                            {new Date(message.timestamp).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                          
                          {/* Checked Delivered State for user */}
                          {isUser && (
                            <span className="font-medium">
                              {message.status === "sending" ? "..." : "✓"}
                            </span>
                          )}

                          {/* Quick clipboard copying for bot messages */}
                          {!isUser && (
                            <button
                              onClick={() => handleCopyToClipboard(message.text, message.id)}
                              className="opacity-0 group-hover/msg:opacity-100 absolute bottom-3 -right-8 p-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-500 hover:text-indigo-600 shadow-sm transition-all cursor-pointer"
                              title="Sao chép nội dung"
                              id={`copy_btn_${message.id}`}
                            >
                              {successCopyId === message.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Dynamic typing indicator bubble */}
              {isLoading && (
                <div className="flex items-start justify-start relative">
                  <div className={`mr-2.5 mt-0.5 w-7 h-7 rounded-lg ${activePersonaDetails.avatarColor} flex items-center justify-center text-xs font-bold shadow-sm shrink-0`}>
                    {activePersonaDetails.avatar}
                  </div>
                  <div className="bg-slate-100 border border-slate-200/50 p-4 rounded-2xl rounded-tl-none flex items-center space-x-1.5 shadow-sm max-w-[200px]" id="typing_indicator_bubble">
                    <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce-1"></span>
                    <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce-2"></span>
                    <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce-3"></span>
                    <span className="text-[11px] text-slate-500 ml-1.5 font-medium">Trí tuệ Nhân tạo đang thảo thảo...</span>
                  </div>
                </div>
              )}

              {/* Sticky bottom reference */}
              <div ref={messagesEndRef} />
            </div>

            {/* Starter Suggestions Board (Show only when conversation is brand new or short) */}
            {activeSession && activeSession.messages.length <= 1 && (
              <div className="px-4 py-3 md:px-6 bg-slate-50 border-t border-slate-100">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wide flex items-center gap-1.5 mb-2.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Gợi ý câu hỏi bắt đầu:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activePersonaDetails.suggestions.map((sug, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(sug)}
                      className="bg-white hover:bg-indigo-50/50 border border-slate-150 rounded-xl p-2.5 text-left text-xs text-slate-700 font-medium transition-all shadow-sm hover:border-indigo-200 cursor-pointer flex items-start space-x-2"
                      id={`suggestion_item_${idx}`}
                    >
                      <ChevronRight className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                      <span className="truncate">{sug}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Chat Input Controller Arena */}
            <div className="p-3.5 md:p-4 border-t border-slate-150 bg-white">
              
              {/* Live Attachment Notification bar */}
              {attachedFile && (
                <div className="mb-2.5 p-2 bg-indigo-50 rounded-xl flex items-center justify-between border border-indigo-100 text-xs text-indigo-800 animate-fadeIn" id="attached_file_alert">
                  <div className="flex items-center space-x-2">
                    <Paperclip className="w-4 h-4 text-indigo-500" />
                    <span className="font-bold truncate max-w-[200px]">{attachedFile.name}</span>
                    <span className="text-[10px] text-indigo-500">({attachedFile.size})</span>
                  </div>
                  <button 
                    onClick={handleRemoveAttachment}
                    className="p-1 rounded-md text-indigo-400 hover:bg-indigo-100 hover:text-indigo-700 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Consolidated Input form */}
              <form onSubmit={handleSendMessage} className="flex items-stretch space-x-2.5">
                
                {/* Simulated file selector */}
                <input 
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  accept="image/*,application/pdf,text/*"
                />

                <button 
                  type="button"
                  onClick={handleTriggerAttachment}
                  className="p-3 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200/50 text-slate-500 hover:text-slate-800 transition shadow-sm cursor-pointer flex items-center justify-center shrink-0"
                  title="Đính kèm tài liệu"
                  id="attachment_input_trigger"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                {/* Main Textarea */}
                <div className="flex-1 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-400/20 transition-all flex items-center overflow-hidden">
                  <textarea 
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={`Hỏi ${activePersonaDetails.name}... (Nhấn Enter để gửi)`}
                    rows={1}
                    className="w-full bg-transparent px-3 py-2 text-sm text-slate-850 placeholder-slate-400 focus:outline-none resize-none align-middle font-sans font-medium"
                    style={{ minHeight: "40px" }}
                    id="chat_textarea_input"
                  />
                </div>

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={isLoading || (!inputText.trim() && !attachedFile)}
                  className="p-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 disabled:hover:bg-indigo-600 transition-all shadow-md hover:shadow-indigo-600/25 flex items-center justify-center cursor-pointer shrink-0"
                  id="send_message_submit_button"
                >
                  <Send className="w-4.5 h-4.5" />
                </button>
              </form>
              
              {/* Soft UI Disclaimer tip in page footer */}
              <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 px-1">
                <span>🤖 AI có thể đưa ra câu trả lời không chính xác. Hãy đối chiếu các dữ liệu quan trọng.</span>
                <span className="hidden sm:inline">Phím tắt: <strong>Enter</strong> để gửi, <strong>Shift+Enter</strong> xuống dòng</span>
              </div>
            </div>

          </main>

        </div>

      </div>

    </div>
  );
}
