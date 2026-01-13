import { useQuery } from '@tanstack/react-query';
import { TagAnalytics } from '@/types';
import { API_ENDPOINTS } from '@/config/api';
import { AgentType, StoreType } from './useAgentEndpoints';

/**
 * Agent-aware tag analytics hook.
 * Uses Apple Store endpoints for Nora, Play Store endpoints for ARIA.
 */
export function useTagAnalyticsWithAgent(
    appId: string,
    startDate: string,
    endDate: string,
    agentType: AgentType = 'aria'
) {
    const storeType: StoreType = agentType === 'nora' ? 'apple' : 'play';
    const endpoints = agentType === 'nora' ? API_ENDPOINTS.APPLESTORE : API_ENDPOINTS.PLAYSTORE;

    return useQuery({
        // Include agent type and a version suffix in query key for proper cache isolation and cache busting
        queryKey: ['tag-analytics-aggregate-v1', appId, startDate, endDate, agentType],
        queryFn: async ({ signal }) => {
            if (!appId || !startDate || !endDate) return [];

            // Step 1: Fetch distinct tags using agent-specific endpoint
            const tagsRequestBody = {
                appId,
                competatorAppIds: [],
                query: {
                    aggregate: {
                        condition: {
                            AND: [
                                { field: 'created_date', value: startDate, op: 'GREATER_THAN' },
                                { field: 'created_date', value: endDate, op: 'LESS_THAN' }
                            ]
                        },
                        group_by: "tag",
                        project: {
                            tag: "_id",
                            _id: 0
                        }
                    }
                },
                summary: false
            };

            const tagsResponse = await fetch(endpoints.FETCH_REVIEWS_SEARCH, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(tagsRequestBody),
                signal
            });

            if (!tagsResponse.ok) throw new Error(`Failed to fetch ${storeType} tags`);
            const tagsResponseData = await tagsResponse.json();
            const tagsData = tagsResponseData.result?.data || [];
            const uniqueTags = [...new Set(tagsData.map((d: any) => d.tag))].slice(0, 10) as string[];

            // Step 2: Batch fetch analytics using agent-specific endpoint
            const BATCH_SIZE = 3;
            const results: TagAnalytics[] = [];

            for (let i = 0; i < uniqueTags.length; i += BATCH_SIZE) {
                const batch = uniqueTags.slice(i, i + BATCH_SIZE);
                const promises = batch.map(async (tag) => {
                    const tagResponse = await fetch(endpoints.FETCH_REVIEWS_SEARCH, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            appId,
                            competatorAppIds: [],
                            query: {
                                aggregate: {
                                    condition: {
                                        AND: [
                                            { field: 'created_date', value: startDate, op: 'GREATER_THAN' },
                                            { field: 'created_date', value: endDate, op: 'LESS_THAN' },
                                            { field: 'tag', value: tag, op: 'EQUALS' }
                                        ]
                                    },
                                    add_fields: {
                                        "date": { "$dateToString": { "format": "%Y-%m-%d", "date": "$created_date" } },
                                        "is_good": { "$cond": [{ "$eq": ["$review_type", "Good"] }, 1, 0] },
                                        "is_bad": { "$cond": [{ "$eq": ["$review_type", "Bad"] }, 1, 0] }
                                    },
                                    group_by: ["tag", "date"],
                                    operations: [
                                        { "op": "SUM", "field": "is_good", "project": "good_count" },
                                        { "op": "SUM", "field": "is_bad", "project": "bad_count" },
                                        { "op": "COUNT", "project": "total_reviews" }
                                    ],
                                    project: {
                                        "tag": "_id.tag",
                                        "date": "_id.date",
                                        "good_count": 1,
                                        "bad_count": 1,
                                        "total_reviews": 1,
                                        "_id": 0
                                    },
                                    sort: [
                                        { "field": "date", "direction": "ASC" }
                                    ]
                                }
                            },
                            summary: false
                        }),
                        signal
                    });

                    if (!tagResponse.ok) return null;
                    const tagResponseData = await tagResponse.json();
                    const aggregatedData = tagResponseData.result?.data || [];

                    let totalGood = 0;
                    let totalBad = 0;

                    const daily = aggregatedData.map((d: any) => {
                        totalGood += d.good_count || 0;
                        totalBad += d.bad_count || 0;
                        return {
                            date: d.date,
                            good: d.good_count || 0,
                            bad: d.bad_count || 0,
                            total: d.total_reviews || 0
                        };
                    });

                    return {
                        tag,
                        totalGood,
                        totalBad,
                        daily
                    };
                });

                const batchResults = await Promise.all(promises);
                results.push(...batchResults.filter((r): r is TagAnalytics => r !== null));
            }

            return results;
        },
        enabled: !!appId && !!startDate && !!endDate,
    });
}
