/** Social content planner (admin-only). Posts are planned here and published through Buffer. */

export type PostStatus = 'idea' | 'ready' | 'scheduled' | 'posted' | 'failed';

export interface PlannedMedia {
  /** Site path (e.g. /social/chat-01.png) or absolute URL Buffer can download. */
  url: string;
  type: 'image' | 'video';
  /** A wide (16:9) video: posts to YouTube only, as a regular video instead of a Short. */
  wide?: boolean;
}

/** Result of sending this post to one Buffer channel. */
export interface ChannelResult {
  ok: boolean;
  postId?: string;
  error?: string;
  at: string;
  /** Checked with Buffer after the publish time: what really happened. */
  state?: 'sent' | 'error' | 'waiting';
  /** Link to the live post on the network, once sent. */
  link?: string;
  checkedAt?: string;
}

export interface PlannedPost {
  id: string;
  /** Short internal name shown in the planner. */
  title: string;
  /** Series label for filtering, e.g. "Notes" or "Group chat". */
  series: string;
  /** Which app the post promotes, and its format (see lib/social/strategy.ts). */
  app?: 'reference' | 'prep' | 'ai';
  format?: string;
  caption: string;
  media: PlannedMedia[];
  /** Buffer channel IDs to publish to. Empty means "use the default channels". */
  channels: string[];
  /** ISO time (UTC) to publish, or null while unplanned. */
  dueAt: string | null;
  status: PostStatus;
  buffer?: Record<string, ChannelResult>;
  /** Posted by hand (downloaded and uploaded in the app), not through Buffer. */
  postedManually?: string | null;
  /** When this was uploaded to TikTok by hand (posts whose accounts leave TikTok out). */
  tiktokPosted?: string;
  /** Sound mixed into the post (music and/or a voiceover). */
  audio?: PostAudio;
  /** The original media, kept when `media` is replaced by a rendered video with sound. */
  sourceMedia?: PlannedMedia[];
  createdAt: string;
  updatedAt: string;
}

export interface PostAudio {
  trackId?: string; trackUrl?: string; trackName?: string;
  voiceText?: string; voiceId?: string; voiceUrl?: string;
  musicVolume: number;   // 0–1
  voiceVolume: number;   // 0–1
  /** When the current `media` was rendered with this sound. */
  renderedAt?: string;
}

export interface PlannerSettings {
  /** Channels new posts go to when a post has none of its own. */
  defaultChannels: string[];
  /** Local posting time used by "Plan ahead" when there's no activity data yet, "HH:MM". */
  fallbackTime: string;
}

export interface BufferChannel {
  id: string;
  name: string;
  service: string;
  avatar?: string | null;
}

export const STATUSES: PostStatus[] = ['idea', 'ready', 'scheduled', 'posted', 'failed'];
