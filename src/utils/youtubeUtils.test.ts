import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TEAM_VIDEO_DESCRIPTION,
  DEFAULT_TEAM_VIDEO_EYEBROW,
  DEFAULT_TEAM_VIDEO_ID,
  DEFAULT_TEAM_VIDEO_TITLE,
  DEFAULT_TEAM_VIDEO_URL,
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  getYouTubeWatchUrl,
  resolveTeamVideoConfig
} from './youtubeUtils.ts';

test('extractYouTubeVideoId supports raw IDs and all standard YouTube URL formats', () => {
  assert.equal(extractYouTubeVideoId('7xiVMuv-A2g'), '7xiVMuv-A2g');
  assert.equal(extractYouTubeVideoId('  7xiVMuv-A2g  '), '7xiVMuv-A2g');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=7xiVMuv-A2g'), '7xiVMuv-A2g');
  assert.equal(extractYouTubeVideoId('https://youtube.com/watch?si=abc&v=7xiVMuv-A2g&t=45'), '7xiVMuv-A2g');
  assert.equal(extractYouTubeVideoId('https://m.youtube.com/watch?v=7xiVMuv-A2g'), '7xiVMuv-A2g');
  assert.equal(extractYouTubeVideoId('https://youtu.be/7xiVMuv-A2g?si=xyz'), '7xiVMuv-A2g');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/embed/7xiVMuv-A2g?rel=0'), '7xiVMuv-A2g');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/7xiVMuv-A2g'), '7xiVMuv-A2g');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/live/7xiVMuv-A2g'), '7xiVMuv-A2g');
  assert.equal(extractYouTubeVideoId('https://www.youtube-nocookie.com/embed/7xiVMuv-A2g'), '7xiVMuv-A2g');
});

test('extractYouTubeVideoId blocks invalid, non-YouTube, spoofed, and unsafe URLs', () => {
  assert.equal(extractYouTubeVideoId(''), null);
  assert.equal(extractYouTubeVideoId('   '), null);
  assert.equal(extractYouTubeVideoId(null), null);
  assert.equal(extractYouTubeVideoId('javascript:alert(1)'), null);
  assert.equal(extractYouTubeVideoId('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(extractYouTubeVideoId('https://vimeo.com/123456789'), null);
  assert.equal(extractYouTubeVideoId('https://youtube.com.evil.com/watch?v=7xiVMuv-A2g'), null);
  assert.equal(extractYouTubeVideoId('https://notyoutube.com/watch?v=7xiVMuv-A2g'), null);
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/@gauharaxe'), null);
  assert.equal(extractYouTubeVideoId('short-id'), null);
});

test('getYouTubeEmbedUrl and getYouTubeWatchUrl generate canonical safe URLs', () => {
  assert.equal(
    getYouTubeEmbedUrl('https://youtu.be/7xiVMuv-A2g?t=12'),
    'https://www.youtube.com/embed/7xiVMuv-A2g'
  );
  assert.equal(
    getYouTubeWatchUrl('https://www.youtube.com/embed/7xiVMuv-A2g'),
    'https://www.youtube.com/watch?v=7xiVMuv-A2g'
  );
  assert.equal(getYouTubeEmbedUrl('https://evil.example/watch?v=7xiVMuv-A2g'), null);
  assert.equal(getYouTubeWatchUrl('javascript:alert(1)'), null);
});

test('resolveTeamVideoConfig provides defaults for legacy data and respects explicit overrides', () => {
  const defaulted = resolveTeamVideoConfig({});
  assert.equal(defaulted.enabled, true);
  assert.equal(defaulted.videoId, DEFAULT_TEAM_VIDEO_ID);
  assert.equal(defaulted.embedUrl, `https://www.youtube.com/embed/${DEFAULT_TEAM_VIDEO_ID}`);
  assert.equal(defaulted.watchUrl, DEFAULT_TEAM_VIDEO_URL);
  assert.equal(defaulted.eyebrow, DEFAULT_TEAM_VIDEO_EYEBROW);
  assert.equal(defaulted.title, DEFAULT_TEAM_VIDEO_TITLE);
  assert.equal(defaulted.description, DEFAULT_TEAM_VIDEO_DESCRIPTION);

  const disabled = resolveTeamVideoConfig({
    teamVideoEnabled: false,
    teamVideoUrl: 'https://youtu.be/dQw4w9WgXcQ',
    teamVideoEyebrow: 'Inside Axe Era',
    teamVideoTitle: 'Our Studio Reel',
    teamVideoDescription: 'Quick tour of how we ship.'
  });
  assert.equal(disabled.enabled, false);
  assert.equal(disabled.videoId, 'dQw4w9WgXcQ');
  assert.equal(disabled.eyebrow, 'Inside Axe Era');
  assert.equal(disabled.title, 'Our Studio Reel');
  assert.equal(disabled.description, 'Quick tour of how we ship.');

  const cleared = resolveTeamVideoConfig({
    teamVideoEnabled: true,
    teamVideoUrl: ''
  });
  assert.equal(cleared.enabled, true);
  assert.equal(cleared.videoId, null);
  assert.equal(cleared.embedUrl, null);
});
