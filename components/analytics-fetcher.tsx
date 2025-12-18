"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { analyticsStorage, StoredAnalytics } from "@/lib/storage";
import { useAuth } from "@/hooks/use-auth";
import ClicksChart from "@/components/clicks-chart";
import Toast from "./toast-notification";
import { showErrorToast } from "@/lib/utils";

const AnalyticsFetcher = React.memo(() => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<StoredAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showErrorToastState, setShowErrorToastState] = useState(false);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        if (!user?.id) {
          setAnalytics([]);
          setLoading(false);
          return;
        }

        // Get analytics from localStorage
        const userAnalytics = analyticsStorage.getByUserId(user.id);
        setAnalytics(userAnalytics);
        setError(null);
      } catch (err) {
        console.error("Unexpected error fetching analytics:", err);
        const errorMessage = showErrorToast(err, "An unexpected error occurred while fetching analytics");
        setError(errorMessage);
        setShowErrorToastState(true);
        setAnalytics([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [user?.id]);

  const handleCloseErrorToast = useCallback(() => {
    setShowErrorToastState(false);
    setError(null);
  }, []);

  // Memoize expensive calculations
  const totalClicks = useMemo(() => analytics.length, [analytics.length]);

  const chartData = useMemo(() => {
    // Example: build chart data for last 30 days
    const now = new Date();
    return Array.from({ length: 30 }, (_, i) => {
      const dayStart = new Date(now);
      dayStart.setDate(now.getDate() - (29 - i));
      dayStart.setHours(0, 0, 0, 0);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const clicks = analytics.filter(record => {
        const clickTime = new Date(record.clicked_at);
        return clickTime >= dayStart && clickTime <= dayEnd;
      }).length;

      return { period: `${i + 1}`, clicks };
    });
  }, [analytics]);

  if (loading) {
    return <p className="text-gray-400">Loading analytics...</p>;
  }

  return (
    <>
      <ClicksChart data={chartData} totalClicks={totalClicks} />
      {showErrorToastState && error && (
        <Toast
          type="error"
          title="Analytics Error"
          description={error}
          onClose={handleCloseErrorToast}
        />
      )}
    </>
  );
});

AnalyticsFetcher.displayName = 'AnalyticsFetcher'

export default AnalyticsFetcher;
