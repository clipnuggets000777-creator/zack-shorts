# zack-shorts

3D cartoon "what if" short in the style of Zack D. Films, drawn entirely in code (three.js) and rendered in parallel on GitHub Actions.
Engine from [artemnovitckii/claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) (MIT, not affiliated with Zack D. Films).

## Render a video
1. Open the **Actions** tab, choose **Render**, click **Run workflow**.
2. Wait a few minutes. The video is under **Artifacts** on the finished run (file `short.mp4`).

`chunk_seconds` splits the video into parallel jobs (default 2 s, so about 15 jobs for 30 s).

## Files
- `src/shots.js` the edit: captions and one function per shot
- `script.json` the narration, `audio/vo.wav` the voiceover, `audio/vo.words.json` its word timings
- `scripts/plan.mjs` splits the video into chunks, `.github/workflows/render.yml` renders them and joins the result

The example is "Could ancient armour stop a bullet?" (29 s).
