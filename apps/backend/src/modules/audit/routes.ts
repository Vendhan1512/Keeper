import { Router } from 'express';
import { AuditController } from './controller';
import { LiveMonitoring } from './LiveMonitoring';

export const auditRoutes: import('express').Router = Router();

auditRoutes.get('/stream', LiveMonitoring.streamEvents);
auditRoutes.get('/timeline/:id', AuditController.getTimeline);
auditRoutes.get('/search', AuditController.searchExecutions);
auditRoutes.get('/logs', AuditController.getLogs);
auditRoutes.get('/export', AuditController.exportLogs);

auditRoutes.get('/metrics', AuditController.getMetrics);
auditRoutes.get('/failures', AuditController.getFailures);
auditRoutes.get('/retries/:id', AuditController.getRetries);
auditRoutes.get('/retries', AuditController.getRetries); // Allow getting all retries
auditRoutes.get('/gas/:id', AuditController.getGasAnalytics);
auditRoutes.get('/gas', AuditController.getGasAnalytics); // Allow getting all gas analytics
