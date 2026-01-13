import { API_ENDPOINTS } from '@/config/api';

export const ReviewDataService = {
    getScoreDistribution: async (appId: string, tag: string, startDate: string, endDate: string) => {
        try {
            const response = await fetch(API_ENDPOINTS.PLAYSTORE.FETCH_REVIEWS_SEARCH, {
                method: 'POST',
                headers: {
                    'accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    appId,
                    query: {
                        aggregate: {
                            condition: {
                                AND: [
                                    {
                                        field: "created_date",
                                        value: startDate,
                                        op: "GREATER_THAN"
                                    },
                                    {
                                        field: "created_date",
                                        value: endDate,
                                        op: "LESS_THAN"
                                    },
                                    {
                                        field: "tag",
                                        value: tag,
                                        op: "Equals" // Note: API might be case-sensitive, user example showed "Equals" in first, "EQUALS" in second. Using "Equals" as per first example for distribution.
                                    }
                                ]
                            },
                            group_by: "score",
                            project: {
                                score: "_id",
                                _id: 0
                            }
                        }
                    },
                    summary: false
                })
            });

            if (!response.ok) {
                throw new Error('Failed to fetch score distribution');
            }

            return await response.json();
        } catch (error) {
            console.error('Error fetching score distribution:', error);
            throw error;
        }
    },

    getReviewsByScore: async (appId: string, tag: string, startDate: string, endDate: string) => {
        try {
            const response = await fetch(API_ENDPOINTS.PLAYSTORE.FETCH_REVIEWS_SEARCH, {
                method: 'POST',
                headers: {
                    'accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    appId,
                    competatorAppIds: [],
                    query: {
                        aggregate: {
                            condition: {
                                AND: [
                                    {
                                        field: "created_date",
                                        value: startDate,
                                        op: "GREATER_THAN"
                                    },
                                    {
                                        field: "created_date",
                                        value: endDate,
                                        op: "LESS_THAN"
                                    },
                                    {
                                        field: "tag",
                                        value: tag,
                                        op: "EQUALS"
                                    }
                                ]
                            },
                            group_by: "score",
                            operations: [
                                {
                                    op: "PUSH",
                                    field: "review",
                                    project: "reviews"
                                }
                            ],
                            project: {
                                score: "_id",
                                reviews: 1,
                                _id: 0
                            },
                            sort: [
                                {
                                    field: "score",
                                    direction: "DESC"
                                }
                            ]
                        }
                    },
                    summary: false
                })
            });

            if (!response.ok) {
                throw new Error('Failed to fetch reviews by score');
            }

            return await response.json();
        } catch (error) {
            console.error('Error fetching reviews by score:', error);
            throw error;
        }
    }
};
