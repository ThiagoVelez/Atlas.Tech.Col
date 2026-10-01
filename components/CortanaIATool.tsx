import React, { useState, useEffect, useRef } from 'react';
import { X, Bot, User, Send, Loader2, Sparkles, Download, Plus, Image as ImageIcon, MessageSquare, FileText, Paperclip } from 'lucide-react';
import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import { queryAI } from '../services/aiService';
import * as mammoth from 'mammoth';

const customUrlTransform = (url: string) => {
  if (url.startsWith('data:image/')) return url;
  return defaultUrlTransform(url);
};

interface CortanaIAToolProps {
  isOpen: boolean;
  onClose: () => void;
  onModalStateChange?: (hasActiveModal: boolean) => void;
}

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoning_details?: any;
  isError?: boolean;
}

const CortanaIATool: React.FC<CortanaIAToolProps> = ({ isOpen, onClose, onModalStateChange }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: '¡Hola! Soy CortanaIA, tu asistente personal en AtlasTech. ¿En qué te puedo ayudar hoy?'
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [inputMode, setInputMode] = useState<'text' | 'image'>('text');
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{name: string, content: string} | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (onModalStateChange) onModalStateChange(isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen, onModalStateChange]);

  useEffect(() => {
    // Scroll to bottom when messages change
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.toLowerCase().endsWith('.docx')) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        setAttachedFile({ name: file.name, content: result.value });
      } catch (err) {
        setMessages(prev => [...prev, { role: 'assistant', content: 'Hubo un error al leer el archivo Word.', isError: true }]);
      }
    } else {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setAttachedFile({ name: file.name, content });
      };
      reader.onerror = () => {
        setMessages(prev => [...prev, { role: 'assistant', content: 'Hubo un error al leer el archivo de texto.', isError: true }]);
      };
      reader.readAsText(file);
    }

    setIsMenuOpen(false);
    
    if (fileInputRef.current) {
      fileInputRef.current.value = ''; // Reset input
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() && !attachedFile) return;

    // What the user sees in the chat bubble
    let displayMessage = inputValue.trim();
    if (attachedFile && !displayMessage) {
      displayMessage = `Analiza este documento: ${attachedFile.name}`;
    } else if (attachedFile && displayMessage) {
      displayMessage = `[📄 ${attachedFile.name}]\n${displayMessage}`;
    }

    // What is sent to the AI
    let apiUserMessage = inputValue.trim();
    if (attachedFile) {
      apiUserMessage = `[Documento adjunto: ${attachedFile.name}]\n\nContenido del documento:\n"""\n${attachedFile.content}\n"""\n\nPregunta del usuario: ${inputValue.trim() || 'Por favor analiza este documento.'}`;
    }

    setInputValue('');
    setAttachedFile(null);
    
    // Añadir mensaje del usuario al chat (solo la versión de visualización)
    const newHistory: Message[] = [...messages, { role: 'user', content: displayMessage }];
    setMessages(newHistory);
    setIsLoading(true);

    try {
      // Filtrar el historial antiguo para la API (SIN el nuevo mensaje que acabamos de agregar, porque queryAI recibe el apiUserMessage aparte)
      const apiHistory = messages
        .filter(m => !m.isError)
        .map(m => ({
          role: m.role,
          content: m.content.replace(/!\[.*?\]\(data:image\/[^;]+;base64,[^)]+\)/g, '[Imagen generada previamente]'),
          reasoning_details: m.reasoning_details
        }));

      let systemPrompt = "Eres CortanaIA, una inteligencia artificial avanzada y asistente general de la plataforma AtlasTech Solutions. Eres experta en tecnología, programación, química, agricultura y ciencias exactas. Eres amable, directa y altamente inteligente.\n\nHABILIDAD ESPECIAL: Si el usuario te pide explícitamente dibujar, crear o generar una imagen o ilustración, debes redactar un prompt fotorealista altamente detallado en inglés (de máximo 40 palabras) y DEBES incluirlo obligatoriamente dentro de tu respuesta con esta etiqueta exacta:\n[GENERATE_IMAGE: el_prompt_en_ingles_aqui]\nEsa etiqueta no debe tener espacios extras antes o después de los corchetes. Acompaña la etiqueta con un mensaje amable confirmando la generación.";

      if (inputMode === 'image') {
        systemPrompt += "\n\nATENCIÓN: EL USUARIO ESTÁ ACTUALMENTE EN EL 'MODO IMAGEN'. ESTO SIGNIFICA QUE LO QUE HA ESCRITO DEBE SER INTERPRETADO DIRECTAMENTE COMO UNA PETICIÓN PARA CREAR UNA IMAGEN. DEBES USAR OBLIGATORIAMENTE LA ETIQUETA [GENERATE_IMAGE: prompt_en_ingles] PARA RESPONDER A SU PETICIÓN.";
      }

      const response = await queryAI(systemPrompt, apiUserMessage, apiHistory);

      if (response.error) {
        setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${response.error}`, isError: true }]);
      } else {
        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: response.content,
          reasoning_details: response.reasoning_details
        }]);
      }
    } catch (error: any) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Lo siento, hubo un problema al conectar con el servidor.', isError: true }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-8 animate-in fade-in duration-300">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-4xl h-[90vh] bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-8 duration-500">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-100 bg-gradient-to-r from-emerald-600 to-green-600 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <Sparkles size={24} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black">CortanaIA</h2>
              <p className="text-green-100 text-xs sm:text-sm">Asistente Virtual AtlasTech</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-white/20 flex items-center justify-center transition-colors text-white"
          >
            <X size={24} />
          </button>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gray-50/50 space-y-6">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex gap-3 max-w-[85%] sm:max-w-[75%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                
                {/* Avatar */}
                <div className={`shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shadow-sm ${
                  msg.role === 'user' ? 'bg-primary text-white' : 'bg-green-600 text-white'
                }`}>
                  {msg.role === 'user' ? <User size={18} /> : <Bot size={18} />}
                </div>

                {/* Message Bubble */}
                <div className={`flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>

                  <div className={`p-4 rounded-2xl shadow-sm text-sm sm:text-base overflow-x-auto ${
                    msg.role === 'user' 
                      ? 'bg-primary text-white rounded-tr-sm' 
                      : msg.isError
                        ? 'bg-red-50 text-red-700 border border-red-200 rounded-tl-sm'
                        : 'bg-white text-gray-800 border border-gray-100 rounded-tl-sm'
                  }`}>
                    {msg.role === 'user' || msg.isError ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <div className="prose prose-sm sm:prose-base max-w-none prose-green">
                        <ReactMarkdown 
                          urlTransform={customUrlTransform}
                          components={{
                            img: ({node, ...props}) => (
                              <div className="relative group inline-block mt-2 mb-4 w-full">
                                <img {...props} className="rounded-xl shadow-md w-full object-cover max-h-[400px] bg-gray-100" />
                                {props.src?.startsWith('data:image/') && (
                                  <a
                                    href={props.src}
                                    download="CortanaIA_Imagen_Generada.jpg"
                                    className="absolute top-2 right-2 bg-black/60 hover:bg-black text-white p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2 backdrop-blur-sm shadow-sm"
                                    title="Descargar imagen"
                                  >
                                    <Download size={16} />
                                    <span className="text-xs font-medium pr-1">Descargar</span>
                                  </a>
                                )}
                              </div>
                            )
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="flex gap-3 max-w-[85%]">
                <div className="shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-green-600 text-white flex items-center justify-center shadow-sm">
                  <Bot size={18} />
                </div>
                <div className="bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-sm shadow-sm flex items-center gap-2 text-gray-500">
                  <Loader2 size={18} className="animate-spin text-green-600" />
                  <span className="text-sm">CortanaIA está pensando...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 sm:p-6 bg-white border-t border-gray-100 shrink-0">
          <div className="flex gap-2 sm:gap-3 relative">
            
            {/* Menu Dropdown */}
            {isMenuOpen && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setIsMenuOpen(false)}
                />
                <div className="absolute bottom-full left-0 mb-3 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 w-56 z-50 animate-in slide-in-from-bottom-2 fade-in duration-200">
                  <button
                    onClick={() => { setInputMode('text'); setIsMenuOpen(false); }}
                    className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 text-sm font-medium transition-colors ${inputMode === 'text' ? 'text-green-600 bg-green-50/50' : 'text-gray-700'}`}
                  >
                    <MessageSquare size={18} className={inputMode === 'text' ? 'text-green-600' : 'text-gray-500'} />
                    <span>Texto</span>
                  </button>
                  <button
                    onClick={() => { setInputMode('image'); setIsMenuOpen(false); }}
                    className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 text-sm font-medium transition-colors ${inputMode === 'image' ? 'text-green-600 bg-green-50/50' : 'text-gray-700'}`}
                  >
                    <ImageIcon size={18} className={inputMode === 'image' ? 'text-green-600' : 'text-gray-500'} />
                    <span>Imágenes</span>
                  </button>
                  <div className="h-px bg-gray-100 my-1"></div>
                  <button
                    onClick={() => { fileInputRef.current?.click(); }}
                    className="w-full px-4 py-3 flex items-center gap-3 hover:bg-gray-50 text-gray-700 text-sm font-medium transition-colors"
                  >
                    <FileText size={18} className="text-gray-500" />
                    <div className="flex flex-col items-start">
                      <span>Añadir Documento</span>
                      <span className="text-[10px] text-gray-400">Archivos Texto, .docx</span>
                    </div>
                  </button>
                  {/* Hidden file input */}
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    style={{ display: 'none' }} 
                    accept=".txt,.md,.csv,.json,.ts,.js,.html,.css,.docx"
                    onChange={handleFileUpload}
                  />
                </div>
              </>
            )}

            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="shrink-0 w-12 h-12 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-colors text-gray-600 relative"
            >
              <Plus size={24} className={`transition-transform duration-200 ${isMenuOpen ? 'rotate-45' : ''}`} />
              {inputMode === 'image' && (
                <div className="absolute -top-1 -right-1 bg-green-500 rounded-full w-4 h-4 border-2 border-white flex items-center justify-center">
                  <ImageIcon size={8} className="text-white" />
                </div>
              )}
            </button>

            <div className="flex-1 relative flex flex-col">
              {attachedFile && (
                <div className="absolute bottom-full left-0 mb-2 px-3 py-1.5 bg-blue-50 border border-blue-100 text-blue-700 text-xs font-medium rounded-lg flex items-center gap-2 animate-in fade-in slide-in-from-bottom-1">
                  <Paperclip size={12} />
                  <span className="truncate max-w-[150px] sm:max-w-xs">{attachedFile.name}</span>
                  <button 
                    onClick={() => setAttachedFile(null)}
                    className="ml-1 p-0.5 hover:bg-blue-100 rounded-full transition-colors"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={attachedFile ? "Pregunta sobre el documento..." : "Pregúntale a Cortana"}
                disabled={isLoading}
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all disabled:opacity-50"
              />
            </div>
            <button
              onClick={handleSendMessage}
              disabled={isLoading || !inputValue.trim()}
              className="bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white rounded-xl px-4 sm:px-6 py-3 flex items-center justify-center gap-2 transition-colors shadow-md shadow-green-500/20"
            >
              <Send size={20} />
              <span className="hidden sm:inline font-medium">Enviar</span>
            </button>
          </div>
          <div className="text-center mt-3">
            <p className="text-xs text-gray-400">CortanaIA usa modelos avanzados de razonamiento. Puede cometer errores, verifica la información importante.</p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CortanaIATool;
