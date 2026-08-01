import type { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/keeperhub'
} as any);

export const getAnalyticsStats = async (req: Request, res: Response) => {
  try {
    const totalExecutions = await prisma.execution.count();
    const successfulExecutions = await prisma.execution.count({
      where: { status: 'COMPLETED' }
    });
    const failedExecutions = await prisma.execution.count({
      where: { status: 'FAILED' }
    });

    const successRate = totalExecutions > 0 ? (successfulExecutions / totalExecutions) * 100 : 0;
    const failureRate = totalExecutions > 0 ? (failedExecutions / totalExecutions) * 100 : 0;

    // Calculate gas used
    const executionsWithGas = await prisma.execution.findMany({
      where: { gasUsed: { not: null } }
    });
    const totalGasSpentGwei = executionsWithGas.reduce((acc, ex) => acc + parseInt(ex.gasUsed || '0'), 0);

    // Calculate retry count
    const retryCount = await prisma.retryHistory.count();

    // Average execution time (Difference between createdAt and updatedAt for COMPLETED executions)
    const completedExecutions = await prisma.execution.findMany({
      where: { status: 'COMPLETED' },
      select: { createdAt: true, updatedAt: true }
    });

    let averageExecutionTimeMs = 0;
    if (completedExecutions.length > 0) {
      const totalDuration = completedExecutions.reduce((acc, ex) => acc + (ex.updatedAt.getTime() - ex.createdAt.getTime()), 0);
      averageExecutionTimeMs = totalDuration / completedExecutions.length;
    }

    // Average confirmation time (This could be modeled as the time between execution step 'SUBMIT_TX' and the receipt, but let's approximate with execution times)
    const averageConfirmationTimeMs = averageExecutionTimeMs * 0.8; 

    // Execution frequency daily (last 24 hours)
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const executionFrequencyDaily = await prisma.execution.count({
      where: { createdAt: { gte: oneDayAgo } }
    });

    // Most used actions
    const actionGroups = await prisma.execution.groupBy({
      by: ['action'],
      _count: { action: true },
      orderBy: { _count: { action: 'desc' } },
      take: 5
    });

    const mostUsedActions = actionGroups.map(group => ({
      action: group.action,
      count: group._count.action
    }));

    // Historical gas trend (last 7 days grouped by day, approximate for now)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentExecutions = await prisma.execution.findMany({
      where: { createdAt: { gte: sevenDaysAgo }, gasUsed: { not: null } },
      select: { createdAt: true, gasUsed: true }
    });

    // Group into 7 buckets
    const historicalGasTrend = Array(7).fill(0);
    recentExecutions.forEach(ex => {
      const dayIndex = 6 - Math.floor((Date.now() - ex.createdAt.getTime()) / (1000 * 60 * 60 * 24));
      if (dayIndex >= 0 && dayIndex < 7) {
        historicalGasTrend[dayIndex] += parseInt(ex.gasUsed || '0');
      }
    });

    const stats = {
      successRate,
      failureRate,
      retryCount,
      averageExecutionTimeMs,
      averageConfirmationTimeMs,
      totalGasSpentGwei,
      executionFrequencyDaily,
      mostUsedActions,
      historicalGasTrend
    };

    res.json({
      success: true,
      stats
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
};
