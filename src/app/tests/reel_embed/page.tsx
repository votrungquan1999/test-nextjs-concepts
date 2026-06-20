"use client";

import { useEffect, useRef, useState } from "react";

type Platform = "youtube" | "tiktok";

interface EmbedOptions {
	autoplay: boolean;
	loop: boolean;
	muted: boolean;
	controls: boolean;
	// TikTok Player V1 only
	progress_bar: boolean;
	music_info: boolean;
	description: boolean;
	rel: boolean;
	timestamp: boolean;
}

const DEFAULT_OPTIONS: EmbedOptions = {
	autoplay: false,
	loop: false,
	muted: true,
	controls: true,
	progress_bar: true,
	music_info: false,
	description: false,
	rel: false,
	timestamp: true,
};

const SAMPLE = {
	youtube: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
	tiktok: "https://www.tiktok.com/@themuthership/video/7378294254344342827",
};

const DEFAULT_DIMS: Record<Platform, { width: number; height: number }> = {
	youtube: { width: 560, height: 315 },
	tiktok: { width: 325, height: 575 },
};

const FEED_COUNT = 8;
// Stable slot ids so the feed key isn't the array index.
const FEED_SLOTS = Array.from({ length: FEED_COUNT }, (_, i) => `v${i}`);

/**
 * Extracts the platform video id from a pasted URL (or returns the raw input if it already looks like an id).
 */
function extractId(platform: Platform, input: string): string | null {
	const value = input.trim();
	if (!value) return null;

	if (platform === "youtube") {
		const patterns = [
			/[?&]v=([\w-]{11})/,
			/youtu\.be\/([\w-]{11})/,
			/\/shorts\/([\w-]{11})/,
			/\/embed\/([\w-]{11})/,
		];
		for (const re of patterns) {
			const m = value.match(re);
			if (m) return m[1];
		}
		return /^[\w-]{11}$/.test(value) ? value : null;
	}

	// tiktok
	const m = value.match(/\/(?:video|player\/v1)\/(\d+)/);
	if (m) return m[1];
	return /^\d+$/.test(value) ? value : null;
}

/**
 * Builds the embed iframe src for the given platform, video id, and options.
 */
function buildSrc(platform: Platform, id: string, o: EmbedOptions): string {
	const p = new URLSearchParams();

	if (platform === "youtube") {
		if (o.autoplay) p.set("autoplay", "1");
		if (o.muted) p.set("mute", "1");
		if (!o.controls) p.set("controls", "0");
		if (o.loop) {
			p.set("loop", "1");
			p.set("playlist", id); // YouTube requires playlist=<id> for a single-video loop
		}
		if (!o.rel) p.set("rel", "0");
		// enablejsapi lets us drive play/pause/mute via postMessage (scroll-into-view control)
		p.set("enablejsapi", "1");
		p.set("playsinline", "1");
		return `https://www.youtube.com/embed/${id}?${p.toString()}`;
	}

	// tiktok Player V1 — booleans map to 1/0 params
	p.set("autoplay", o.autoplay ? "1" : "0");
	p.set("loop", o.loop ? "1" : "0");
	p.set("muted", o.muted ? "1" : "0");
	p.set("controls", o.controls ? "1" : "0");
	p.set("progress_bar", o.progress_bar ? "1" : "0");
	p.set("music_info", o.music_info ? "1" : "0");
	p.set("description", o.description ? "1" : "0");
	p.set("rel", o.rel ? "1" : "0");
	p.set("timestamp", o.timestamp ? "1" : "0");
	return `https://www.tiktok.com/player/v1/${id}?${p.toString()}`;
}

/** Sends a YouTube IFrame API command to the player via postMessage (needs enablejsapi=1). */
function postYouTube(win: Window, func: string): void {
	win.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
}

/** Sends a TikTok Player V1 command to the player via postMessage. */
function postTikTok(win: Window, type: string): void {
	win.postMessage({ "x-tiktok-player": true, type }, "*");
}

const COMMON_TOGGLES: Array<{ key: keyof EmbedOptions; label: string }> = [
	{ key: "autoplay", label: "autoplay" },
	{ key: "loop", label: "loop" },
	{ key: "muted", label: "muted" },
	{ key: "controls", label: "controls" },
];

const TIKTOK_TOGGLES: Array<{ key: keyof EmbedOptions; label: string }> = [
	{ key: "progress_bar", label: "progress_bar" },
	{ key: "music_info", label: "music_info" },
	{ key: "description", label: "description" },
	{ key: "rel", label: "rel" },
	{ key: "timestamp", label: "timestamp" },
];

interface VideoItemProps {
	index: number;
	src: string;
	platform: Platform;
	width: number;
	height: number;
	scrollPlay: boolean;
	soundEnabled: boolean;
}

/**
 * One feed item. When scrollPlay is on, it plays while >=50% visible and pauses otherwise,
 * driving the player via postMessage. Remounted by the parent (keyed) when src/reload changes.
 */
function VideoItem({
	index,
	src,
	platform,
	width,
	height,
	scrollPlay,
	soundEnabled,
}: VideoItemProps) {
	const ref = useRef<HTMLIFrameElement>(null);

	useEffect(() => {
		if (!scrollPlay) return;
		const el = ref.current;
		if (!el) return;

		const observer = new IntersectionObserver(
			([entry]) => {
				const win = el.contentWindow;
				if (!win) return;
				const inView = entry.isIntersecting;
				if (platform === "youtube") {
					postYouTube(win, soundEnabled ? "unMute" : "mute");
					postYouTube(win, inView ? "playVideo" : "pauseVideo");
				} else {
					postTikTok(win, soundEnabled ? "unMute" : "mute");
					postTikTok(win, inView ? "play" : "pause");
				}
			},
			{ threshold: 0.5 },
		);
		observer.observe(el);
		return () => observer.disconnect();
	}, [scrollPlay, platform, soundEnabled]);

	return (
		<div className="flex flex-col items-center gap-1">
			<div className="text-xs font-mono text-gray-400">#{index + 1}</div>
			<iframe
				ref={ref}
				title={`embed-${index}`}
				src={src}
				className="rounded border border-gray-300 bg-black"
				style={{ width, height }}
				allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
				allowFullScreen
			/>
		</div>
	);
}

/**
 * One feed item rendered with TikTok's blockquote + embed.js method (the full social card).
 * embed.js (loaded by the parent) replaces this blockquote with a player iframe.
 * No JS control / chrome params apply to this method.
 */
function TikTokBlockquoteItem({
	index,
	videoId,
	cite,
}: {
	index: number;
	videoId: string;
	cite: string;
}) {
	return (
		<div className="flex flex-col items-center gap-1">
			<div className="text-xs font-mono text-gray-400">#{index + 1}</div>
			<blockquote
				className="tiktok-embed"
				cite={cite}
				data-video-id={videoId}
				style={{ maxWidth: 325, minWidth: 325 }}
			>
				<section />
			</blockquote>
		</div>
	);
}

/** YouTube thumbnail from the deterministic image URL (no API), falling back to hqdefault. */
function YouTubeThumb({ videoId }: { videoId: string }) {
	const max = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
	const hq = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
	const [src, setSrc] = useState(max);
	return (
		<img
			src={src}
			alt="youtube thumbnail"
			onError={() => {
				if (src !== hq) setSrc(hq);
			}}
			className="rounded border border-gray-300"
			style={{ width: 240 }}
		/>
	);
}

export default function ReelEmbedPage() {
	const [platform, setPlatform] = useState<Platform>("youtube");
	const [urls, setUrls] = useState(SAMPLE);
	const [options, setOptions] = useState<EmbedOptions>(DEFAULT_OPTIONS);
	const [dims, setDims] = useState(DEFAULT_DIMS);
	const [scrollPlay, setScrollPlay] = useState(false);
	const [soundEnabled, setSoundEnabled] = useState(false);
	const [reloadKey, setReloadKey] = useState(0);
	// TikTok has two embed methods: the Player V1 iframe (controllable) and the
	// blockquote + embed.js (the full social card, no JS control / params).
	const [tiktokMethod, setTiktokMethod] = useState<"player" | "blockquote">(
		"player",
	);

	const input = urls[platform];
	const id = extractId(platform, input);
	const src = id ? buildSrc(platform, id, options) : null;
	const isVertical = platform === "tiktok";
	const useBlockquote = isVertical && tiktokMethod === "blockquote";
	const size = dims[platform];

	// The feed loads from `appliedSrc`, debounced behind the live `src`, so rapid
	// toggling/typing coalesces into one reload (rapid TikTok reloads render black).
	const [appliedSrc, setAppliedSrc] = useState<string | null>(src);
	useEffect(() => {
		const timer = setTimeout(() => setAppliedSrc(src), 500);
		return () => clearTimeout(timer);
	}, [src]);

	// Blockquote method: (re)load TikTok's embed.js to hydrate <blockquote> into players.
	// Re-appending the script re-runs its scan over any unprocessed blockquotes.
	// biome-ignore lint/correctness/useExhaustiveDependencies: reloadKey is an intentional trigger — "Reload all" remounts the blockquotes, so embed.js must re-scan.
	useEffect(() => {
		if (!useBlockquote || !id) return;
		const script = document.createElement("script");
		script.src = "https://www.tiktok.com/embed.js";
		script.async = true;
		document.body.appendChild(script);
		return () => script.remove();
	}, [useBlockquote, id, reloadKey]);

	// Thumbnail extraction. YouTube is a deterministic URL (synchronous). TikTok comes
	// from oEmbed (token-free, CORS-enabled) — fetched here and re-fetched on URL change.
	const [tiktokThumb, setTiktokThumb] = useState<string | null>(null);
	const [thumbStatus, setThumbStatus] = useState<
		"idle" | "loading" | "ok" | "error"
	>("idle");
	useEffect(() => {
		if (platform !== "tiktok" || !input) {
			setThumbStatus("idle");
			setTiktokThumb(null);
			return;
		}
		let cancelled = false;
		setThumbStatus("loading");
		fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(input)}`)
			.then((r) =>
				r.ok ? r.json() : Promise.reject(new Error("oembed failed")),
			)
			.then((data: { thumbnail_url?: string }) => {
				if (cancelled) return;
				setTiktokThumb(data.thumbnail_url ?? null);
				setThumbStatus(data.thumbnail_url ? "ok" : "error");
			})
			.catch(() => {
				if (cancelled) return;
				setTiktokThumb(null);
				setThumbStatus("error");
			});
		return () => {
			cancelled = true;
		};
	}, [platform, input]);

	function toggle(key: keyof EmbedOptions) {
		setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
	}

	function setSize(dim: "width" | "height", value: number) {
		setDims((prev) => ({
			...prev,
			[platform]: { ...prev[platform], [dim]: value },
		}));
	}

	return (
		<div className="min-h-screen bg-gray-50">
			{/* ---- Settings (sticky on top) ---- */}
			<div className="sticky top-0 z-10 bg-white border-b border-gray-200 p-5 shadow-sm">
				<div className="flex flex-wrap items-start gap-x-8 gap-y-3">
					<div className="flex gap-2">
						{(["youtube", "tiktok"] as Platform[]).map((p) => (
							<button
								type="button"
								key={p}
								onClick={() => setPlatform(p)}
								className={`px-3 py-1.5 rounded text-sm font-medium ${
									platform === p
										? "bg-blue-600 text-white"
										: "bg-white border border-gray-300 text-gray-700"
								}`}
							>
								{p === "youtube" ? "YouTube" : "TikTok"}
							</button>
						))}
					</div>

					{isVertical && (
						<div className="flex flex-col">
							<span className="text-xs font-semibold text-gray-500 mb-1">
								tiktok method
							</span>
							<div className="flex gap-2">
								{(["player", "blockquote"] as const).map((m) => (
									<button
										type="button"
										key={m}
										onClick={() => setTiktokMethod(m)}
										className={`px-2 py-1 rounded text-xs font-medium ${
											tiktokMethod === m
												? "bg-blue-600 text-white"
												: "bg-white border border-gray-300 text-gray-700"
										}`}
									>
										{m === "player"
											? "Player V1 (iframe)"
											: "Blockquote (embed.js)"}
									</button>
								))}
							</div>
						</div>
					)}

					<div className="flex flex-col">
						<span className="text-xs font-semibold text-gray-500 mb-1">
							common
						</span>
						<div className="flex gap-3">
							{COMMON_TOGGLES.map(({ key, label }) => (
								<label
									key={key}
									className="flex items-center gap-1 text-sm font-mono"
								>
									<input
										type="checkbox"
										checked={options[key]}
										onChange={() => toggle(key)}
									/>
									{label}
								</label>
							))}
						</div>
					</div>

					{isVertical && (
						<div className="flex flex-col">
							<span className="text-xs font-semibold text-gray-500 mb-1">
								tiktok chrome
							</span>
							<div className="flex gap-3">
								{TIKTOK_TOGGLES.map(({ key, label }) => (
									<label
										key={key}
										className="flex items-center gap-1 text-sm font-mono"
									>
										<input
											type="checkbox"
											checked={options[key]}
											onChange={() => toggle(key)}
										/>
										{label}
									</label>
								))}
							</div>
						</div>
					)}

					<div className="flex flex-col gap-1">
						<label className="text-xs font-mono" htmlFor="width">
							width {size.width}px
							<input
								id="width"
								type="range"
								min={200}
								max={900}
								step={5}
								value={size.width}
								onChange={(e) => setSize("width", Number(e.target.value))}
								className="block w-40"
							/>
						</label>
						<label className="text-xs font-mono" htmlFor="height">
							height {size.height}px
							<input
								id="height"
								type="range"
								min={150}
								max={900}
								step={5}
								value={size.height}
								onChange={(e) => setSize("height", Number(e.target.value))}
								className="block w-40"
							/>
						</label>
					</div>

					<div className="flex flex-col gap-2">
						<label className="flex items-center gap-2 text-sm font-mono">
							<input
								type="checkbox"
								checked={scrollPlay}
								onChange={() => setScrollPlay((v) => !v)}
							/>
							play on scroll into view
						</label>
						<div className="flex gap-2">
							<button
								type="button"
								onClick={() => setSoundEnabled(true)}
								disabled={soundEnabled}
								className="px-2 py-1 text-xs rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-60"
							>
								{soundEnabled ? "🔊 sound on" : "🔊 Enable sound"}
							</button>
							<button
								type="button"
								onClick={() => setReloadKey((n) => n + 1)}
								className="px-2 py-1 text-xs rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
							>
								Reload all
							</button>
						</div>
					</div>

					<div className="flex-1 min-w-[260px]">
						<div className="text-xs font-semibold text-gray-500 mb-1">
							computed embed URL
						</div>
						<pre className="bg-gray-900 text-green-300 text-[11px] p-2 rounded overflow-x-auto whitespace-pre-wrap break-all max-h-20">
							{useBlockquote
								? "blockquote + embed.js — no URL params, no JS control (toggles / sliders / scroll-play don't apply)"
								: (src ?? "Could not parse a video id from the input")}
						</pre>
					</div>
				</div>

				<input
					value={input}
					onChange={(e) =>
						setUrls((prev) => ({ ...prev, [platform]: e.target.value }))
					}
					className="w-full border border-gray-300 rounded px-3 py-1.5 mt-3 font-mono text-xs"
					placeholder="Paste a video URL"
				/>
			</div>

			{/* ---- Extracted thumbnail ---- */}
			<div className="p-6 border-b border-gray-200">
				<div className="text-sm font-semibold mb-1">
					Extracted thumbnail (the “reel → image” source)
				</div>
				<p className="text-xs text-gray-400 mb-3">
					YouTube: deterministic image URL, no API. TikTok: from oEmbed
					thumbnail_url (token-free, CORS-enabled). In production: download →
					re-host.
				</p>
				{platform === "youtube" && id ? (
					<div className="flex items-start gap-4">
						<YouTubeThumb key={id} videoId={id} />
						<pre className="bg-gray-900 text-green-300 text-[11px] p-2 rounded overflow-x-auto whitespace-pre-wrap break-all flex-1">
							{`https://img.youtube.com/vi/${id}/maxresdefault.jpg`}
						</pre>
					</div>
				) : platform === "tiktok" ? (
					<div className="flex items-start gap-4">
						{tiktokThumb ? (
							<img
								src={tiktokThumb}
								alt="tiktok thumbnail"
								className="rounded border border-gray-300"
								style={{ width: 180 }}
							/>
						) : (
							<div className="w-[180px] h-[240px] rounded border border-dashed border-gray-300 flex items-center justify-center text-xs text-gray-400 text-center px-2">
								{thumbStatus === "loading"
									? "fetching oEmbed…"
									: "no thumbnail (oEmbed failed / CORS)"}
							</div>
						)}
						<pre className="bg-gray-900 text-green-300 text-[11px] p-2 rounded overflow-x-auto whitespace-pre-wrap break-all flex-1">
							{tiktokThumb
								? tiktokThumb
								: "GET https://www.tiktok.com/oembed?url=<videoUrl> → thumbnail_url"}
						</pre>
					</div>
				) : (
					<div className="text-sm text-gray-500">No valid video id.</div>
				)}
			</div>

			{/* ---- Feed ---- */}
			<div className="p-6">
				<p className="text-sm text-gray-500 mb-6">
					Feed of {FEED_COUNT} videos. Turn on{" "}
					<span className="font-mono">play on scroll into view</span> above,
					then scroll — each one plays as it enters the viewport and pauses when
					it leaves. Click <span className="font-mono">Enable sound</span> once
					(browser gesture) for audio.
				</p>
				<div className="flex flex-col items-center gap-12">
					{useBlockquote
						? id
							? FEED_SLOTS.map((slot, i) => (
									<TikTokBlockquoteItem
										key={`bq-${id}-${reloadKey}-${slot}`}
										index={i}
										videoId={id}
										cite={input}
									/>
								))
							: null
						: appliedSrc
							? FEED_SLOTS.map((slot, i) => (
									<VideoItem
										key={`${appliedSrc}-${reloadKey}-${slot}`}
										index={i}
										src={appliedSrc}
										platform={platform}
										width={size.width}
										height={size.height}
										scrollPlay={scrollPlay}
										soundEnabled={soundEnabled}
									/>
								))
							: null}
				</div>
			</div>
		</div>
	);
}
