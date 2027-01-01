/* What counts as a video link on the Apply form. The page and api/apply.js both
   use this file, so they always agree. It reads only the address: it cannot tell
   whether a Google Drive file is a video, or whether reviewers can open it. */
(function (root) {
  const FILE = /\.(?:mp4|m4v|mov|webm|mkv|avi|3gp|3g2|mpe?g|wmv|ogv)(?=\/|$)/i;

  /* Host (after www., m. and similar) and the addresses on it that open one video,
     or one shared file or post that can be a video. Everything else is turned away:
     profiles, channels, folders, documents, code, and posts that are mostly text. */
  const PLACES = [
    [/^youtu\.be$/, /^\/[\w-]{6,}/],
    [/^youtube(?:-nocookie)?\.com$/, /^\/(?:(?:shorts|live|embed|v|clip)\/[\w-]{6,}|watch\/?\?(?:.*&)?v=[\w-]{6,})/],
    [/^vimeo\.com$/, /^\/(?:\d{5,}|(?:channels|groups|showcase)\/[^/]+\/(?:videos?\/)?\d{5,})/],
    [/^player\.vimeo\.com$/, /^\/video\/\d+/],
    [/^tiktok\.com$/, /^\/(?:@[^/]+\/video\/\d+|v\/\d+|t\/\w+)/],
    [/^v[mt]\.tiktok\.com$/, /^\/\w{5,}/],
    [/^instagram\.com$/, /^\/(?:[^/]+\/)?(?:reels?|tv|p)\/[\w-]{6,}/],
    [/^(?:facebook|fb)\.com$/, /^\/(?:reel\/\d+|share\/[vr]\/\w+|(?:watch(?:\/live)?\/?|video\.php)\?(?:.*&)?v=\d+|[^/]+\/videos\/(?:[^/]+\/)?\d+)/],
    [/^fb\.watch$/, /^\/[\w-]{5,}/],
    [/^(?:x|twitter)\.com$/, /^\/[^/]+\/status\/\d+\/video\/\d/],
    [/^(?:drive|docs)\.google\.com$/, /^\/(?:a\/[^/]+\/)?(?:(?:file|videos)\/(?:u\/\d+\/)?d\/[\w-]{10,}|(?:open|uc)\?(?:.*&)?id=[\w-]{10,})/],
    [/^photos\.app\.goo\.gl$/, /^\/\w{5,}/],
    [/^photos\.google\.com$/, /^\/(?:u\/\d+\/)?share\/[\w-]+/],
    [/^1drv\.ms$/, /^\/[vu]\/\S+/],
    [/^onedrive\.live\.com$|\.sharepoint\.com$/, /^\/:[vu]:\/|\/stream\.aspx\?/i],
    [/^share\.icloud\.com$/, /^\/photos\/[\w-]+/],
    [/^icloud\.com$/, /^\/(?:photos\/[#\w-]|iclouddrive\/[\w-])/],
    [/^loom\.com$/, /^\/(?:share|embed)\/\w+/],
    [/^streamable\.com$/, /^\/(?:e\/)?\w{4,}$/],
    [/^dailymotion\.com$/, /^\/video\/\w+/],
    [/^dai\.ly$/, /^\/\w{5,}/],
    [/^canva\.com$/, /^\/design\/[\w-]+\/(?:[\w-]+\/)?watch/],
    [/^capcut\.com$/, /^\/(?:s|v|view|share|watch)\/[\w-]+/],
    [/^snapchat\.com$/, /^\/(?:@[^/]+\/)?spotlight\/[\w-]+/],
    [/^twitch\.tv$/, /^\/(?:videos\/\d+|[^/]+\/clip\/[\w-]+)/],
    [/^clips\.twitch\.tv$/, /^\/[\w-]{5,}/],
    [/^mega\.nz$/, /^\/file\/[\w-]+/]
  ];

  /* A pasted link sometimes carries "https://" twice. */
  function tidy(link) { return String(link).trim().replace(/^(?:https?:\/\/)+(?=https?:\/\/)/i, ""); }

  function isVideoLink(link) {
    let url;
    try { url = new URL(tidy(link)); } catch { return false; }
    const host = url.hostname.toLowerCase().replace(/^(?:www|m|mobile|web|mbasic)\./, "");
    if (!/^https?:$/.test(url.protocol) || !host.includes(".")) return false;
    if (FILE.test(url.pathname)) return true;
    const address = url.pathname + url.search + url.hash;
    return PLACES.some(([place, video]) => place.test(host) && video.test(address));
  }

  /* The message an applicant sees, or "" when one of the links is a video. */
  function videoProblem(links) {
    const given = links.filter((link) => link.trim());
    if (!given.length) return "Add a link to your video. You need one to apply.";
    if (given.some(isVideoLink)) return "";
    return "None of your links is a video link, and you need one to apply. Add a link that opens the video itself, for example on YouTube, Google Drive, TikTok or Instagram. Folders, profiles, channels, GitHub and LinkedIn don’t count as the video, but you can keep them as your other links.";
  }

  const api = { tidy, isVideoLink, videoProblem };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.hkVideoLink = api;
})(typeof window === "object" ? window : globalThis);
