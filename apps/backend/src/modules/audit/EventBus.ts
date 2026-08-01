import { EventEmitter } from 'events';
import { AuditEvent } from './types';

class GlobalEventBus extends EventEmitter {
  emitEvent(event: Omit<AuditEvent, 'id' | 'timestamp'>) {
    const fullEvent: AuditEvent = {
      ...event,
      id: `evt_${crypto.randomUUID()}`,
      timestamp: new Date().toISOString()
    };
    
    // Emit broadly so anyone can listen
    this.emit('audit_event', fullEvent);
    // Also emit specific type for targeted listening
    this.emit(event.type, fullEvent);
  }
}

export const EventBus = new GlobalEventBus();
