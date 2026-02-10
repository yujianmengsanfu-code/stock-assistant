'use client';

import { useState } from 'react';

export default function StockAssistant() {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<{role: string, content: string}[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    
    const userMessage = input;
    setInput('');
    setLoading(true);
    setCurrentAnswer('');
    
    // 添加用户消息
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage }),
      });

      if (!response.ok) {
        throw new Error('请求失败');
      }

      // 获取流式读取器
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullAnswer = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data:')) {
              try {
                const jsonStr = line.substring(5).trim();
                if (!jsonStr) continue;
                
                const data = JSON.parse(jsonStr);
                
                // 提取内容（优先 answer，其次 tool_response）
                let content = '';
                if (data.content?.answer && data.content.answer !== 'null') {
                  content = data.content.answer;
                } else if (data.content?.tool_response?.result) {
                  content = data.content.tool_response.result;
                }
                
                if (content) {
                  fullAnswer += content;
                  setCurrentAnswer(fullAnswer);
                }
              } catch (e) {
                // 忽略解析错误
              }
            }
          }
        }
      }

      // 完成后添加到历史记录
      if (fullAnswer) {
        setMessages(prev => [...prev, { role: 'assistant', content: fullAnswer }]);
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: '未获取到有效回复' }]);
      }
      
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: '请求失败，请检查网络连接' }]);
    } finally {
      setLoading(false);
      setCurrentAnswer('');
    }
  };

  const clearHistory = () => {
    setMessages([]);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-2 text-blue-600">
          智能股票分析助手
        </h1>
        <p className="text-center text-gray-600 mb-8">
          基于扣子 Coze 平台 | 支持长耗时分析（流式传输）
        </p>

        {/* 对话历史 */}
        <div className="bg-white rounded-lg shadow-md p-4 mb-4 h-96 overflow-y-auto space-y-4">
          {messages.length === 0 ? (
            <div className="text-center text-gray-400 mt-20">
              请输入股票代码或问题开始对话...
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-3/4 p-3 rounded-lg ${
                  msg.role === 'user' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  <div className="text-xs opacity-70 mb-1">
                    {msg.role === 'user' ? '你' : 'AI 助手'}
                  </div>
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                </div>
              </div>
            ))
          )}
          
          {/* 实时显示当前流式输出 */}
          {currentAnswer && (
            <div className="flex justify-start">
              <div className="bg-gray-100 p-3 rounded-lg max-w-3/4">
                <div className="text-xs opacity-70 mb-1">AI 助手（分析中...）</div>
                <div className="whitespace-pre-wrap">{currentAnswer}</div>
                <div className="mt-2 flex space-x-2">
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
              </div>
            </div>
          )}
          
          {loading && !currentAnswer && (
            <div className="flex justify-start">
              <div className="bg-gray-100 p-3 rounded-lg">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 输入区域 */}
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="例如：分析一下贵州茅台的后市走势，或输入股票代码 600519"
              className="flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loading}
            />
            <button 
              type="submit" 
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
            >
              {loading ? '分析中...' : '发送'}
            </button>
          </div>
          <div className="flex justify-between mt-2">
            <button 
              type="button"
              onClick={clearHistory}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              清空对话
            </button>
            <span className="text-xs text-gray-400">
              Powered by Coze & Vercel（流式传输）
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}