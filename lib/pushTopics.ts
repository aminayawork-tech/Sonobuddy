/** Notification topics a device can choose (onboarding and the menu). */
export const PUSH_TOPICS = ['updates', 'specialty', 'tools', 'tips', 'jobs'] as const;
export type PushTopic = (typeof PUSH_TOPICS)[number];

export const topicKey = (platform: string, hash: string) => `ptopics:${platform}:${hash}`;
