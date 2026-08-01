import type { Request, Response } from 'express';
import { AuditTimeline } from './AuditTimeline.js';
import { AuditExporter } from './AuditExporter.js';
import { auditRepository } from './AuditRepository.js';
import { MetricsService } from './MetricsService.js';

export class AuditController {
  static getTimeline = (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const trace = AuditTimeline.getFullTrace(id);
      res.json({ success: true, trace });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  static getLogs = async (req: Request, res: Response) => {
    try {
      const events = await auditRepository.getAllEvents();
      res.json({ success: true, events });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  static exportLogs = (req: Request, res: Response) => {
    try {
      const { id } = req.query;
      let data: string;
      
      if (id && typeof id === 'string') {
        data = AuditExporter.exportToJson(id);
      } else {
        data = AuditExporter.exportAllToJson();
      }

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=audit-export.json');
      res.send(data);
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  static getMetrics = (req: Request, res: Response) => {
    try {
      const metrics = MetricsService.getSystemMetrics();
      res.json({ success: true, metrics });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  static getFailures = (req: Request, res: Response) => {
    try {
      const failures = MetricsService.getFailureAnalytics();
      res.json({ success: true, failures });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  static getRetries = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const retries = await auditRepository.getRetryLogs(id);
      res.json({ success: true, retries });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  static getGasAnalytics = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const gasLogs = id 
        ? [(await auditRepository.getGasMetrics(id))].filter(Boolean) 
        : await auditRepository.getAllGasMetrics();
      res.json({ success: true, gasLogs });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
  static searchExecutions = async (req: Request, res: Response) => {
    try {
      const filters = {
        wallet: req.query.wallet as string,
        executionId: req.query.executionId as string,
        transactionHash: req.query.transactionHash as string,
        status: req.query.status as string,
        action: req.query.action as string,
        date: req.query.date as string,
        chain: req.query.chain as string,
      };
      
      const results = await auditRepository.searchExecutions(filters);
      res.json({ success: true, executions: results });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}
