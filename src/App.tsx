import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, PhoneCall, User, ShieldCheck, ShieldAlert, Cpu, MessageSquare, Briefcase, ChevronRight, RefreshCw, Activity } from 'lucide-react';
import { ConversationManager } from './lib/BankSystem';

interface Message {
  id: string;
  sender: 'system' | 'user';
  text: string;
  timestamp: Date;
}

const USER_REAL_INFO = {
  name: "张三",
  id_last4: "1234",
  phone_last4: "5678"
};

export default function App() {
  const [manager, setManager] = useState<ConversationManager | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [lastIntent, setLastIntent] = useState<string>('N/A');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    initSystem();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const initSystem = () => {
    const newManager = new ConversationManager(USER_REAL_INFO);
    setManager(newManager);
    setLastIntent('N/A');
    
    // Initial welcome message
    const welcomeMsg = newManager.scriptLib.getScript("welcome", undefined, USER_REAL_INFO);
    const verifyPrompt = newManager.scriptLib.getScript("identity_verify_prompt");
    
    newManager.sessionState = "verifying";
    
    setMessages([
      {
        id: Date.now().toString(),
        sender: 'system',
        text: welcomeMsg + '\n\n' + verifyPrompt,
        timestamp: new Date()
      }
    ]);
  };

  const handleSend = async () => {
    if (!inputValue.trim() || !manager) return;

    const userText = inputValue.trim();
    setInputValue('');
    
    const newUserMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, newUserMsg]);
    setIsTyping(true);

    try {
      const { intent, response } = await manager.handleUserInput(userText);
      setLastIntent(intent);
      
      const newSystemMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'system',
        text: response,
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, newSystemMsg]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: 'system',
        text: "系统出现异常，请稍后再试。",
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!manager) return <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-white">Loading...</div>;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <PhoneCall size={18} />
            </div>
            <h1 className="text-lg font-medium tracking-tight">银行外呼智能系统 <span className="text-zinc-500 text-sm ml-2 font-mono">v1.0 Demo</span></h1>
          </div>
          <button 
            onClick={initSystem}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-zinc-800 hover:bg-zinc-700 transition-colors text-sm font-medium"
          >
            <RefreshCw size={14} />
            重新开始
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-4rem)]">
        
        {/* Left Column: Chat Interface */}
        <div className="lg:col-span-5 flex flex-col bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl relative">
          <div className="h-14 border-b border-zinc-800 flex items-center px-4 bg-zinc-900/80 backdrop-blur-sm z-10">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
                <User size={16} className="text-zinc-400" />
              </div>
              <div>
                <div className="text-sm font-medium">客户：{USER_REAL_INFO.name}</div>
                <div className="text-xs text-emerald-400 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  通话中 00:00
                </div>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
            <AnimatePresence initial={false}>
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.sender === 'user' 
                      ? 'bg-emerald-600 text-white rounded-tr-sm' 
                      : 'bg-zinc-800 text-zinc-100 rounded-tl-sm'
                  }`}>
                    {msg.text.split('\n').map((line, i) => (
                      <React.Fragment key={i}>
                        {line}
                        {i !== msg.text.split('\n').length - 1 && <br />}
                      </React.Fragment>
                    ))}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            
            {isTyping && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-start"
              >
                <div className="bg-zinc-800 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-zinc-900 border-t border-zinc-800">
            <div className="relative flex items-end gap-2">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入客户回复... (例如: 1234 5678)"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 resize-none min-h-[44px] max-h-32"
                rows={1}
                disabled={manager.sessionState === 'ended'}
              />
              <button
                onClick={handleSend}
                disabled={!inputValue.trim() || isTyping || manager.sessionState === 'ended'}
                className="h-11 w-11 flex-shrink-0 bg-emerald-600 hover:bg-emerald-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl flex items-center justify-center transition-colors"
              >
                <Send size={18} className="ml-0.5" />
              </button>
            </div>
            {manager.sessionState === 'verifying' && (
              <div className="mt-2 text-xs text-zinc-500 flex items-center gap-1">
                <ShieldAlert size={12} />
                提示: 输入 "1234 5678" 通过核验
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Dashboard */}
        <div className="lg:col-span-7 flex flex-col gap-6 overflow-y-auto pb-6">
          
          {/* Status Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col gap-2">
              <div className="text-zinc-500 text-xs font-medium uppercase tracking-wider flex items-center gap-1.5">
                <Activity size={14} />
                会话状态
              </div>
              <div className="text-lg font-medium flex items-center gap-2">
                {manager.sessionState === 'init' && <span className="text-zinc-400">初始化</span>}
                {manager.sessionState === 'verifying' && <span className="text-amber-400">身份核验中</span>}
                {manager.sessionState === 'communicating' && <span className="text-emerald-400">沟通中</span>}
                {manager.sessionState === 'ended' && <span className="text-rose-400">已结束</span>}
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col gap-2">
              <div className="text-zinc-500 text-xs font-medium uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck size={14} />
                核验状态
              </div>
              <div className="text-lg font-medium">
                {manager.identityVerifier.verified ? (
                  <span className="text-emerald-400 flex items-center gap-1"><ShieldCheck size={16} /> 已通过</span>
                ) : (
                  <span className="text-zinc-500 flex items-center gap-1"><ShieldAlert size={16} /> 未核验</span>
                )}
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col gap-2">
              <div className="text-zinc-500 text-xs font-medium uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase size={14} />
                当前产品
              </div>
              <div className="text-lg font-medium text-indigo-400">
                {manager.currentProduct.name}
              </div>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col gap-2">
              <div className="text-zinc-500 text-xs font-medium uppercase tracking-wider flex items-center gap-1.5">
                <Cpu size={14} />
                大模型意图
              </div>
              <div className="text-sm font-mono text-cyan-400 bg-cyan-400/10 px-2 py-1 rounded inline-flex w-fit">
                {lastIntent}
              </div>
            </div>
          </div>

          {/* Architecture Visualization */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
            <h3 className="text-sm font-medium text-zinc-400 mb-4 flex items-center gap-2">
              <MessageSquare size={16} />
              系统架构监控 (LangChain Flow)
            </h3>
            
            <div className="flex flex-col gap-3 relative">
              <div className="absolute left-[15px] top-6 bottom-6 w-px bg-zinc-800 z-0"></div>
              
              <div className="flex items-start gap-4 relative z-10">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${manager.sessionState !== 'init' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-zinc-800 text-zinc-500'}`}>
                  1
                </div>
                <div className="pt-1.5 flex-1">
                  <div className="text-sm font-medium">身份核验模块</div>
                  <div className="text-xs text-zinc-500 mt-1">验证客户身份（身份证后4位+手机号后4位）</div>
                </div>
              </div>

              <div className="flex items-start gap-4 relative z-10">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${lastIntent !== 'N/A' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'bg-zinc-800 text-zinc-500'}`}>
                  2
                </div>
                <div className="pt-1.5 flex-1">
                  <div className="text-sm font-medium">LangChain 意图识别 (Gemini)</div>
                  <div className="text-xs text-zinc-500 mt-1">仅调用大模型识别用户意图，不生成话术</div>
                  {lastIntent !== 'N/A' && (
                    <div className="mt-2 text-xs font-mono bg-zinc-950 border border-zinc-800 rounded p-2 text-zinc-400">
                      Input: "{messages[messages.length - 2]?.text || ''}"<br/>
                      Output: <span className="text-cyan-400">{lastIntent}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-4 relative z-10">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${messages.length > 1 ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30' : 'bg-zinc-800 text-zinc-500'}`}>
                  3
                </div>
                <div className="pt-1.5 flex-1">
                  <div className="text-sm font-medium">可控话术库检索</div>
                  <div className="text-xs text-zinc-500 mt-1">100%合规话术，按意图/产品分类整合输出</div>
                </div>
              </div>
            </div>
          </div>

          {/* Product Library */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex-1">
            <h3 className="text-sm font-medium text-zinc-400 mb-4">产品库信息</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.values(manager.products).map((product: any) => (
                <div 
                  key={product.name} 
                  className={`border rounded-lg p-4 transition-colors ${
                    manager.currentProduct.name === product.name 
                      ? 'bg-indigo-500/10 border-indigo-500/30' 
                      : 'bg-zinc-950 border-zinc-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-medium text-sm">{product.name}</div>
                    <div className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                      {product.productType}
                    </div>
                  </div>
                  <ul className="text-xs text-zinc-400 space-y-1.5">
                    {product.advantages.map((adv, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <ChevronRight size={12} className="mt-0.5 flex-shrink-0 text-zinc-600" />
                        <span className="line-clamp-2">{adv}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

