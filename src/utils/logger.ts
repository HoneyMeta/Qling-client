export class Logger {
  logs: any[];
  enabled: boolean;
  maxLogs: number;

  constructor() {
    this.logs = [];
    this.enabled = true; // Enabled in dev
    this.maxLogs = 500;
  }

  // Log message
  log(category: string, message: string, data: any = null) {
    if (!this.enabled) return;
    
    const entry = {
      time: new Date().toISOString(),
      category,
      message,
      data: data ? JSON.stringify(data, null, 2) : null
    };
    
    this.logs.push(entry);
    
    // Limit logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }
    
    // Console output
    const prefix = `[${entry.time.split('T')[1].split('.')[0]}] [${category}]`;
    if (data) {
      console.log(prefix, message, data);
    } else {
      console.log(prefix, message);
    }
  }

  // Log AI Request
  aiRequest(prompt: string) {
    this.log('AI-REQ', 'AI Request', { prompt: prompt.substring(0, 500) + (prompt.length > 500 ? '...' : '') });
  }

  // Log AI Response
  aiResponse(response: any) {
    this.log('AI-RES', 'AI Response', { 
      message: response.message?.substring(0, 200),
      hasToolCall: !!response.toolCall,
      toolCall: response.toolCall,
      hasAction: !!response.action
    });
  }

  // Log Tool Call
  toolCall(tool: string, params: any) {
    this.log('TOOL', `Tool Call: ${tool}`, params);
  }

  // Log Tool Result
  toolResult(tool: string, result: any) {
    this.log('TOOL-RES', `Tool Result: ${tool}`, { 
      success: result.success, 
      result: typeof result.result === 'string' ? result.result.substring(0, 300) : result.result 
    });
  }

  // Log User Action
  userAction(action: string, data: any = null) {
    this.log('USER', action, data);
  }

  // Log Error
  error(message: string, error: any) {
    this.log('ERROR', message, { error: error?.message || error });
  }

  // Export logs
  export() {
    const content = this.logs.map(l => {
      let line = `${l.time} [${l.category}] ${l.message}`;
      if (l.data) {
        line += `\n${l.data}`;
      }
      return line;
    }).join('\n\n');
    
    return content;
  }

  // Clear logs
  clear() {
    this.logs = [];
  }
}

export const logger = new Logger();
