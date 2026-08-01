import { Request, Response } from 'express';
import { EventBus } from './EventBus';
import { logger } from '../../utils/Logger';
import { AuditEvent } from './types';

export class LiveMonitoring {
  /**
   * SSE Endpoint: GET /audit/stream
   * Clients can connect to this endpoint to receive a real-time stream of audit events.
   */
  static streamEvents = (req: Request, res: Response) => {
    // Set headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders(); // flush the headers to establish SSE connection

    logger.info('[LiveMonitoring] New client connected to event stream.');

    // Listener for new events
    const eventListener = (event: AuditEvent) => {
      // Step 5.14 - Live Monitoring
      // Format as SSE
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    // Subscribing to the EventBus
    EventBus.on('audit_event', eventListener);

    // If client closes connection, clean up listener
    req.on('close', () => {
      logger.info('[LiveMonitoring] Client disconnected from event stream.');
      EventBus.off('audit_event', eventListener);
    });
  };
}
